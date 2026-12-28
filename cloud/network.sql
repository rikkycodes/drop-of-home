-- All records are fictional. Staff grants are operator-reviewed, never self-issued.
set local search_path=pg_catalog,doh,extensions;
alter table doh.orders add column component int not null default 0 check(component between 0 and 3),add column reviewed boolean default false not null;
alter table doh.people add column resume_at timestamptz;
create table doh.staff(uid uuid primary key references doh.people on delete cascade, bank int not null references doh.places, approved boolean not null default false);
create table doh.ledger(id bigint generated always as identity primary key,bank int not null references doh.places,component int not null check(component between 0 and 3),blood int not null check(blood between 0 and 7),delta int not null check(delta between 1 and 100),logged timestamptz not null default now(),actor uuid references doh.people on delete set null);
create table doh.history(id bigint generated always as identity primary key,oid bigint references doh.orders on delete cascade,label text not null,at_time timestamptz not null default now());
create index on doh.history(oid);
create table doh.drives(id bigint generated always as identity primary key,bank int not null references doh.places,starts timestamptz not null,capacity int not null check(capacity between 1 and 200),host int not null check(host between 0 and 3),cancelled boolean not null default false,unique(bank,starts));
create table doh.seats(did bigint references doh.drives on delete cascade,uid uuid references doh.people on delete cascade,primary key(did,uid));
do $$ declare t text;begin
 foreach t in array array['staff','ledger','history','drives','seats'] loop
 execute format('alter table doh.%I enable row level security',t);
 execute format('revoke all on doh.%I from public,anon,authenticated',t);
 end loop;end $$;
create function doh.record_step() returns trigger language plpgsql set search_path='' as $$
begin
 insert into doh.history(oid,label) values(new.id,case when new.status='Reserved' and new.reviewed then 'Approved' else new.status end);
 return new;
end $$;
create trigger steps after insert or update of status,reviewed on doh.orders for each row execute function doh.record_step();
create function doh.schedule() returns void language plpgsql security definer set search_path=pg_catalog,doh as $$
begin
 insert into doh.drives(bank,starts,capacity,host)
 select p.id,(d::date+make_time((array[9,11,14,10])[1+p.id%4],0,0)) at time zone 'Asia/Kolkata',20+p.id%5*10,p.id%3
 from doh.places p cross join generate_series(current_date+1,current_date+42,interval '1 day')d
 where (d::date-date '2025-01-01')%36=(p.id%6)*6+p.id/6%4 on conflict do nothing;
 update doh.people set available=true,resume_at=null where resume_at<=now();
 if found then update public.doh_refresh set revision=revision+1 where id=1;end if;
end $$;
select doh.schedule();
select cron.schedule('doh-camp-calendar','5 * * * *','select doh.schedule()');
create view doh.products as
select component,slot,case when component=0 then (array[13,6,18,4,24,7,9,3])[1+slot%8]+(slot*13)%11-3 else 1+((slot*7+component*13)%19) end
 +coalesce((select sum(delta) from doh.ledger l where l.bank=slot/8 and l.blood=slot%8 and l.component=z.component),0)
 -coalesce((select sum(units) from doh.orders o where o.component=z.component and o.bank=slot/8 and o.blood=slot%8 and ((status='Reserved' and expires>now()) or (status='Closed' and changed>now()-interval '24 hours'))),0) units
from generate_series(0,239) slot cross join generate_series(0,3)z(component);
create or replace view doh.stock as select slot,units from doh.products where component=0;
create function doh.community(op text,b jsonb) returns void language plpgsql security definer set search_path=pg_catalog,doh as $$
declare me doh.people; k int; d doh.drives; r doh.orders; target bigint:=(b->>'id')::bigint; when_at timestamptz;
begin
select * into me from doh.people where id=auth.uid() for update;
if not found then raise exception 'Sign in to a demo account first.';end if;
select bank into k from doh.staff where uid=me.id and approved;
if op='apply' then
 insert into doh.staff(uid,bank) values(me.id,(b->>'bank')::int) on conflict(uid) do nothing;
elsif op='pause' and me.kind='donor' then
 update doh.people set available=false,resume_at=now()+make_interval(days=>greatest(1,least(90,(b->>'days')::int))) where id=me.id;
elsif op in ('join','leave','cancelDrive') then
 select * into d from doh.drives where id=target and starts>now() and not cancelled for update;
 if not found then raise exception 'Camp no longer available.';end if;
 if op='join' then
  if (select count(*) from doh.seats where did=d.id)>=d.capacity then raise exception 'Camp full.';end if;
  insert into doh.seats values(d.id,me.id) on conflict do nothing;
 elsif op='leave' then delete from doh.seats where uid=me.id and did=d.id;
 elsif k=d.bank then
 update doh.drives set cancelled=true where id=d.id;
 insert into doh.news(recipient,message) select uid,'Demo camp cancelled #'||d.id from doh.seats where did=d.id;
 else raise exception 'Staff access required.';end if;
elsif k is null then raise exception 'Approved staff access required.';
elsif op='publish' then
 when_at:=(b->>'starts')::timestamptz;
 if when_at<=now() or when_at>now()+interval '180 days' or (select count(*) from doh.drives where bank=k and host=3 and starts>now())>=15 then raise exception 'Check the date or camp limit.';end if;
 insert into doh.drives(bank,starts,capacity,host) values(k,when_at,(b->>'capacity')::int,3);
elsif op='add' then
 perform 1 from doh.places where id=k for update;
 if (select count(*) from doh.ledger where actor=me.id and logged>now()-interval '1 hour')>=50 then raise exception 'Demo adjustment limit reached.';end if;
 insert into doh.ledger(bank,component,blood,delta,actor) values(k,(b->>'component')::int,(b->>'group')::int,(b->>'units')::int,me.id);
elsif op in ('approve','decline') then
 select * into r from doh.orders where bank=k and id=target and status='Reserved' and expires>now() and not reviewed and owner<>me.id for update;
 if not found then raise exception 'Review unavailable.';end if;
 update doh.orders set reviewed=true,status=case when op='approve' then 'Reserved' else 'Cancelled' end,changed=now() where id=r.id;
 insert into doh.news(recipient,message) values(r.owner,case when op='approve' then 'Approved #' else 'Declined #' end||r.id);
else raise exception 'Invalid operation.';end if;
update public.doh_refresh set revision=revision+1 where id=1;
end $$;
create function public.doh_community(op text,b jsonb) returns void language sql security invoker set search_path='' as $$select doh.community(op,b)$$;
create function doh.network(a int,rad int) returns jsonb language sql stable security definer set search_path=pg_catalog,doh as $$
with scope as (select auth.uid() uid),team as(select * from doh.staff where uid=auth.uid() and approved)
select doh.snapshot(a,rad)||jsonb_build_object(
'products',(select jsonb_agg(p.units order by component,slot) from doh.products p where component>0),
'checked',date_trunc('minute',now()),
'staff',(select jsonb_build_object('bank',bank,'approved',approved) from staff where uid=auth.uid()),
'resume',(select resume_at from people where id=auth.uid()),
'stats',(select jsonb_build_array(count(*),count(*) filter(where status='Closed')) from orders where created>now()-interval '7 days'),
'drives',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'bank',d.bank,'starts',d.starts,'capacity',capacity,'host',host,'taken',(select count(*) from seats where did=d.id),'joined',exists(select 1 from seats where did=d.id and uid=auth.uid())) order by starts) from drives d where not cancelled and starts>now() and (d.bank/6=a/6 or exists(select 1 from seats where did=d.id and uid=auth.uid()))),'[]'),
'ledger',coalesce((select jsonb_agg(l) from (select bank,component,blood,delta,logged from ledger where bank=(select bank from team) order by id desc limit 25)l),'[]'),
'queue',coalesce((select jsonb_agg(q) from (select id,units,blood,component,expires from orders where bank=(select bank from team) and not reviewed and owner<>auth.uid() and status='Reserved' and expires>now() order by expires limit 50)q),'[]'),
'traces',coalesce((select jsonb_object_agg(r.id,jsonb_build_object('component',r.component,'steps',coalesce((select jsonb_agg(jsonb_build_array(h.label,h.at_time) order by h.id) from history h where h.oid=r.id),'[]'))) from (select id,component from orders where owner=auth.uid() or donor=auth.uid() order by id desc limit 100)r),'{}')
)$$;
create function public.doh_network(a int,rad int) returns jsonb language sql stable security invoker set search_path='' as $$select doh.network(a,rad)$$;
revoke all on function doh.schedule(),doh.record_step(),doh.community(text,jsonb),public.doh_community(text,jsonb),doh.network(int,int),public.doh_network(int,int) from public,anon,authenticated;
grant execute on function doh.network(int,int),public.doh_network(int,int) to anon,authenticated;
grant execute on function doh.community(text,jsonb),public.doh_community(text,jsonb) to authenticated;
create or replace function doh.change(op text,b jsonb) returns void language plpgsql security definer set search_path=pg_catalog,doh,extensions as $$
declare comp int:=coalesce((b->>'component')::int,0); me doh.people;r doh.orders; a int:=(b->>'area')::int; g int:=(b->>'group')::int;
 k int:=(b->>'bank')::int; u int:=(b->>'units')::int; rad int:=(b->>'radius')::int; msg text;
begin
 select * into me from doh.people where id=auth.uid() for update;
 if not found then raise exception 'Sign in to a simulator account.';end if;
 if op='read' then update doh.news set seen=true where recipient=me.id and id<=(b->>'id')::bigint;return;
 elsif op='profile' and me.kind='donor' and a is not null and g is not null then
 update doh.people set resume_at=null,area=a,blood=g,available=(b->>'available')::boolean,updated=now() where id=me.id;
 msg:='Updated donor profile';
 elsif op='requests' and me.kind='patient' then
 if (select count(*) from doh.orders where owner=me.id and created>now()-interval '1 hour')>=15 then raise exception 'Hourly demo request limit reached.';end if;
 if (select count(*) from doh.orders where owner=me.id and status in ('Pending','Accepted','Reserved'))>=3 then raise exception 'Close or cancel an open request first.';end if;
 if comp not between 0 and 3 or (k is null and comp<>0) then raise exception 'Invalid component.';end if;
 if k is not null then
 perform 1 from doh.places where id=k for update;
 if not exists(select 1 from doh.places p,doh.places d where p.id=k and d.id=a and st_dwithin(p.bank,d.centre,rad*1000)) then raise exception 'Outside the chosen radius.';end if;
 if (select units from doh.products where component=comp and slot=k*8+g)<u then raise exception 'Stock changed. Search again.';end if;
 end if;
 insert into doh.orders(owner,area,blood,bank,units,radius,status,component) values(me.id,a,g,k,u,rad,case when k is null then 'Pending' else 'Reserved' end,comp) returning * into r;
 msg:='Opened request #'||r.id;
 if k is null then insert into doh.news(recipient,message) select uid,'New match · request #'||r.id from doh.matches where rid=r.id;end if;
 else
 select * into r from doh.orders where id=(b->>'id')::bigint for update;
 if not found or (r.expires<=now() and r.status in ('Pending','Reserved')) then raise exception 'Request unavailable.';end if;
 if op='ignore' and me.kind='donor' and exists(select 1 from doh.matches where uid=me.id and rid=r.id) then
 insert into doh.passes values(r.id,me.id);
 msg:='Ignored request #'||r.id;
 elsif op='reply' and me.kind='donor' and exists(select 1 from doh.matches where uid=me.id and rid=r.id) then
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
 update public.doh_refresh set revision=revision+1 where id=1;
exception when unique_violation then raise exception 'You already have a request for this area and group.';
end $$;
