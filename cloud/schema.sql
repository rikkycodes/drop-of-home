create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron;
create schema doh;
revoke all on schema doh from public, anon, authenticated;
grant usage on schema doh to anon,authenticated;
set local search_path=pg_catalog,doh,extensions;
create table doh.people(
 id uuid primary key references auth.users on delete cascade,
 alias text unique not null check(alias ~ '^[a-z0-9_]{3,32}$'),
 kind text not null check(kind in ('patient','donor')),
 area int check(area between 0 and 5), blood int check(blood between 0 and 7),
 available boolean not null default false, updated timestamptz not null default now()
);
create table doh.places(id int primary key, centre geography(point,4326), bank geography(point,4326));
insert into doh.places select i,st_setsrid(st_makepoint(x,y),4326),st_setsrid(st_makepoint(x-.006,y+.009),4326)
 from (values (0,88.417,22.5867),(1,88.469,22.578),(2,88.365,22.526),(3,88.349,22.554),(4,88.313,22.59),(5,88.430,22.642)) as p(i,x,y);
create table doh.orders(
 id bigint generated always as identity primary key,owner uuid not null references doh.people on delete cascade,
 donor uuid references doh.people on delete set null, area int not null references doh.places,
 blood int not null check(blood between 0 and 7),radius int not null check(radius in (5,10,25,50)),
 bank int references doh.places,units int not null check(units between 1 and 20),
 status text not null check(status in ('Pending','Accepted','Reserved','Cancelled','Closed','Expired')),
 created timestamptz not null default now(),expires timestamptz default now()+interval '30 minutes',
 changed timestamptz not null default now()
);
create unique index active_order on doh.orders(owner,area,blood) where status in ('Pending','Reserved','Accepted');
create index by_owner on doh.orders(owner,created desc);
create index by_donor on doh.orders(donor);
create index by_bank on doh.orders(bank,blood,status);
create index by_expiry on doh.orders(expires) where status in ('Reserved','Pending');
create index available_donor on doh.people(blood,area) where available;
create table doh.news(id bigint generated always as identity primary key,recipient uuid not null references doh.people on delete cascade, message text not null,created timestamptz default now(),seen boolean not null default false);
create index personal_news on doh.news(recipient,id desc);
create table doh.registration_budget(bucket timestamptz primary key,n int not null);
do $$ declare t text;begin
 foreach t in array array['people','places','orders','news','registration_budget'] loop
 execute format('alter table doh.%I enable row level security',t);
 execute format('revoke all on doh.%I from public,anon,authenticated',t);
 end loop;end $$;
create table public.doh_refresh(id int primary key check(id=1), revision bigint not null);
insert into public.doh_refresh values(1,0);
alter table public.doh_refresh enable row level security;
revoke all on public.doh_refresh from public,anon,authenticated;
grant select on public.doh_refresh to anon,authenticated;
create policy read_signal on public.doh_refresh for select to anon, authenticated using(true);
alter publication supabase_realtime add table public.doh_refresh;
create function doh.signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data->>'drop_role' in ('patient','donor') then
 insert into doh.people(id,alias,kind) values(new.id,split_part(new.email,'@',1),new.raw_app_meta_data->>'drop_role');
 end if;
 return new;
end $$;
create trigger doh_account after insert on auth.users for each row execute function doh.signup();
create function public.doh_budget() returns boolean language plpgsql security definer set search_path='' as $$
declare used int;
begin
 insert into doh.registration_budget values(date_trunc('hour',now()),1)
 on conflict(bucket) do update set n=doh.registration_budget.n+1 returning n into used;
 return used<=60;
end $$;
revoke all on function public.doh_budget() from public,anon,authenticated;
grant execute on function public.doh_budget() to service_role;
create view doh.matches as
 select r.id rid,p.id uid,st_distance(a.centre,b.centre)/1000 km
 from doh.orders r join doh.people p on p.kind='donor' and p.available and p.blood=r.blood
 join doh.places a on a.id=r.area join doh.places b on b.id=p.area
 where r.status='Pending' and r.expires>now() and st_dwithin(a.centre,b.centre,r.radius*1000);
create view doh.stock as
 select slot,(array[13,6,18,4,24,7,9,3])[1+slot%8]+(slot*13)%11-3-coalesce(sum(units),0) as units
 from generate_series(0,47) slot left join doh.orders o on o.bank=slot/8 and o.blood=slot%8
 and ((status='Reserved' and expires>now()) or (status='Closed' and changed>now()-interval '24 hours')) group by slot;
create function doh.snapshot(a int,rad int) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,doh,extensions as $$
declare me doh.people;result jsonb;
begin
 select * into me from doh.people where id=auth.uid();
 select jsonb_build_object('stock',(select jsonb_agg(units order by slot) from doh.stock),
 'nearby',coalesce((select jsonb_agg(jsonb_build_object('bank',p.id,'lat',st_y(p.bank::geometry),'lon',st_x(p.bank::geometry),'km',st_distance(p.bank,b.centre)/1000) order by st_distance(p.bank,b.centre))
 from doh.places p join doh.places b on b.id=a where st_dwithin(p.bank,b.centre,rad*1000)),'[]'),
 'user',case when me.id is not null then jsonb_build_object('username',me.alias,'role',me.kind) end,
 'profile',case when me.area is not null then jsonb_build_object('area',me.area,'group',me.blood,'available',me.available) end,
 'notices',coalesce((select jsonb_agg(n order by id desc) from (select id,message,created,seen from doh.news where recipient=me.id order by id desc limit 40)n),'[]'),
 'requests',coalesce((select jsonb_agg(q order by id desc) from (select r.id,r.area,r.blood as "group",r.units,r.status,r.created,r.bank,r.radius,r.expires,m.km,
 case when r.owner=me.id and r.status='Pending' then (select count(*) from doh.matches mm where mm.rid=r.id) end candidates
 from doh.orders r left join doh.matches m on m.rid=r.id and m.uid=me.id where r.owner=me.id or r.donor=me.id or m.uid is not null order by r.id desc limit 100)q),'[]')) into result;
 return result;
end $$;
create function public.doh_state(a int,rad int) returns jsonb language sql security invoker set search_path='' as $$select doh.snapshot(a,rad)$$;
create function doh.expire_orders() returns void language plpgsql security definer set search_path=pg_catalog,doh as $$
begin
 with due as (update doh.orders set status='Expired',changed=now() where status in ('Reserved','Pending') and expires<=now() returning owner,id)
 insert into doh.news(recipient,message) select owner,'Expired request #'||id from due;
 if found then update public.doh_refresh set revision=revision+1;end if;
end $$;
select cron.schedule('drop-expiry','* * * * *','select doh.expire_orders()');
create function doh.change(op text,b jsonb) returns void language plpgsql security definer set search_path=pg_catalog,doh,extensions as $$
declare me doh.people;r doh.orders; a int:=(b->>'area')::int; g int:=(b->>'group')::int;
 k int:=(b->>'bank')::int; u int:=(b->>'units')::int; rad int:=(b->>'radius')::int; msg text;
begin
 select * into me from doh.people where id=auth.uid() for update;
 if not found then raise exception 'Sign in to a simulator account.';end if;
 if op='read' then update doh.news set seen=true where recipient=me.id and id<=(b->>'id')::bigint;return;
 elsif op='profile' and me.kind='donor' and a is not null and g is not null then
 update doh.people set area=a,blood=g,available=(b->>'available')::boolean,updated=now() where id=me.id;
 msg:='Updated donor profile';
 elsif op='requests' and me.kind='patient' then
 if (select count(*) from doh.orders where owner=me.id and created>now()-interval '1 hour')>=15 then raise exception 'Hourly demo request limit reached.';end if;
 if (select count(*) from doh.orders where owner=me.id and status in ('Pending','Accepted','Reserved'))>=3 then raise exception 'Close or cancel an open request first.';end if;
 if k is not null then
 perform 1 from doh.places where id=k for update;
 if not exists(select 1 from doh.places p,doh.places d where p.id=k and d.id=a and st_dwithin(p.bank,d.centre,rad*1000)) then raise exception 'Outside the chosen radius.';end if;
 if (select units from doh.stock where slot=k*8+g)<u then raise exception 'Stock changed. Search again.';end if;
 end if;
 insert into doh.orders(owner,area,blood,bank,units,radius,status) values(me.id,a,g,k,u,rad,case when k is null then 'Pending' else 'Reserved' end) returning * into r;
 msg:='Opened request #'||r.id;
 if k is null then insert into doh.news(recipient,message) select uid,'New match · request #'||r.id from doh.matches where rid=r.id;end if;
 else
 select * into r from doh.orders where id=(b->>'id')::bigint for update;
 if not found or (r.expires<=now() and r.status in ('Pending','Reserved')) then raise exception 'Request unavailable.';end if;
 if op='reply' and me.kind='donor' and exists(select 1 from doh.matches where uid=me.id and rid=r.id) then
 update doh.orders set donor=me.id,status='Accepted',changed=now(),expires=null where id=r.id;
 msg:='Accepted request #'||r.id;
 insert into doh.news(recipient,message) values(r.owner,msg);
 elsif r.owner=me.id and ((op='cancel' and r.status in ('Pending','Reserved','Accepted')) or (op='close' and r.status in ('Accepted','Reserved'))) then
 update doh.orders set status=case when op='close' then 'Closed' else 'Cancelled' end,changed=now(),expires=null where id=r.id returning * into r;
 msg:=r.status||' request #'||r.id;
 if r.donor is not null then insert into doh.news(recipient,message) values(r.donor,msg);end if;
 else raise exception 'Action unavailable for this account.';end if;
 end if;
 insert into doh.news(recipient,message) values(me.id,msg);
 update public.doh_refresh set revision=revision+1;
exception when unique_violation then raise exception 'You already have a request for this area and group.';
end $$;
create function public.doh_action(op text,b jsonb) returns void language sql security invoker set search_path='' as $$select doh.change(op,b)$$;
revoke all on all functions in schema doh from public,anon,authenticated;
revoke all on function public.doh_state(int,int),public.doh_action(text,jsonb) from public,anon,authenticated;
grant execute on function doh.snapshot(int,int), public.doh_state(int,int) to anon,authenticated;
grant execute on function doh.change(text,jsonb), public.doh_action(text,jsonb) to authenticated;
