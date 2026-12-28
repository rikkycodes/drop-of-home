-- Applied after network.sql. Existing orders and saved profiles remain intact.
create unique index active_centre on doh.orders(owner,area,blood,component,coalesce(bank,-1)) where status in ('Pending','Reserved','Accepted');
drop index doh.active_order;
create table doh.waiting(did bigint references doh.drives on delete cascade,uid uuid references doh.people on delete cascade,joined timestamptz default clock_timestamp(),primary key(did,uid));
alter table doh.waiting enable row level security;
revoke all on doh.waiting from public,anon,authenticated;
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
 elsif op='split' and me.kind='patient' then
 if jsonb_typeof(b->'parts') is distinct from 'array' or jsonb_array_length(b->'parts') not between 2 and 3
 or u is null or u not between 2 and 20 or exists(select from jsonb_to_recordset(b->'parts') p(bank int,units int) where p.bank is null or p.units is null or p.units<1)
 or (select sum(p.units) from jsonb_to_recordset(b->'parts') p(bank int,units int))<>u then raise exception 'Invalid allocation.';end if;
 if exists(select from doh.orders where owner=me.id and area=a and blood=g and component=comp and status in ('Reserved','Pending','Accepted')) then raise exception 'This component already has an open request.';end if;
 -- Acquire centre locks in a stable order. All holds roll back together on any failure.
 for k,u in select p.bank,p.units from jsonb_to_recordset(b->'parts') p(bank int,units int) order by p.bank loop
 perform doh.change('requests',jsonb_build_object('area',a,'group',g,'component',comp,'radius',rad,'bank',k,'units',u));
 end loop;
 return;
 elsif op='requests' and me.kind='patient' then
 if (select count(*) from doh.orders where owner=me.id and created>now()-interval '1 hour')>=15 then raise exception 'Hourly demo request limit reached.';end if;
 if (select count(*) from doh.orders where owner=me.id and status in ('Pending','Accepted','Reserved'))>=3 then raise exception 'Close or cancel an open request first.';end if;
 if exists(select from doh.orders where owner=me.id and area=a and blood=g and component=comp and status in ('Reserved','Pending','Accepted') and (bank is null or k is null or bank=k)) then raise exception 'Already requested here. Review your dashboard.';end if;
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
exception when unique_violation then raise exception 'Already requested here. Review your dashboard.';
end $$;
create or replace function doh.community(op text,b jsonb) returns void language plpgsql security definer set search_path=pg_catalog,doh as $$
declare me doh.people; k int; d doh.drives; r doh.orders; target bigint:=(b->>'id')::bigint; when_at timestamptz;
begin
select * into me from doh.people where id=auth.uid() for update;
if not found then raise exception 'Sign in to a demo account first.';end if;
select bank into k from doh.staff where uid=me.id and approved;
if op='apply' then
 insert into doh.staff(uid,bank) values(me.id,(b->>'bank')::int) on conflict(uid) do nothing;
elsif op='pause' and me.kind='donor' then
 update doh.people set available=false,resume_at=now()+make_interval(days=>greatest(1,least(90,(b->>'days')::int))) where id=me.id;
elsif op in ('join','leave','cancelDrive','wait','unwait') then
 select * into d from doh.drives where id=target and starts>now() and not cancelled for update;
 if not found then raise exception 'Camp no longer available.';end if;
 if op='wait' then
 if exists(select from seats where did=d.id and uid=me.id) or (select count(*) from seats where did=d.id)<d.capacity then raise exception 'Refresh and check places.';end if;
 insert into waiting(did,uid) values(d.id,me.id) on conflict do nothing;
 elsif op='unwait' then delete from waiting where did=d.id and uid=me.id;
 elsif op='join' then
  if (select count(*) from doh.seats where did=d.id)>=d.capacity then raise exception 'Camp full.';end if;
  insert into doh.seats values(d.id,me.id) on conflict do nothing;
 elsif op='leave' then delete from doh.seats where uid=me.id and did=d.id;
 if found then
 with first_up as (delete from waiting where did=d.id and uid=(select uid from waiting where did=d.id order by joined,uid limit 1) returning uid),
 moved as (insert into seats(did,uid) select d.id,uid from first_up returning uid)
 insert into news(recipient,message) select uid,'Place confirmed at demo camp #'||d.id from moved;
 end if;
 elsif k=d.bank then
 insert into news(recipient,message) select uid,'Demo camp cancelled #'||d.id from waiting where did=d.id;
 delete from waiting where did=d.id;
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
create or replace function doh.network(a int,rad int) returns jsonb language sql stable security definer set search_path=pg_catalog,doh as $$
with scope as (select auth.uid() uid),team as(select * from doh.staff where uid=auth.uid() and approved)
select doh.snapshot(a,rad)||jsonb_build_object(
'products',(select jsonb_agg(p.units order by component,slot) from doh.products p where component>0),
'checked',date_trunc('minute',now()),
'staff',(select jsonb_build_object('bank',bank,'approved',approved) from staff where uid=auth.uid()),
'resume',(select resume_at from people where id=auth.uid()),
'stats',(select jsonb_build_array(count(*),count(*) filter(where status='Closed')) from orders where created>now()-interval '7 days'),
'drives',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'bank',d.bank,'starts',d.starts,'capacity',capacity,'host',host,'taken',(select count(*) from seats where did=d.id),'waiting',exists(select from waiting where did=d.id and uid=auth.uid()),'joined',exists(select 1 from seats where did=d.id and uid=auth.uid())) order by starts) from drives d where not cancelled and starts>now() and (d.bank/6=a/6 or exists(select 1 from seats where did=d.id and uid=auth.uid()))),'[]'),
'ledger',coalesce((select jsonb_agg(l) from (select bank,component,blood,delta,logged from ledger where bank=(select bank from team) order by id desc limit 25)l),'[]'),
'queue',coalesce((select jsonb_agg(q) from (select id,units,blood,component,expires from orders where bank=(select bank from team) and not reviewed and owner<>auth.uid() and status='Reserved' and expires>now() order by expires limit 50)q),'[]'),
'traces',coalesce((select jsonb_object_agg(r.id,jsonb_build_object('component',r.component,'steps',coalesce((select jsonb_agg(jsonb_build_array(h.label,h.at_time) order by h.id) from history h where h.oid=r.id),'[]'))) from (select id,component from orders where owner=auth.uid() or donor=auth.uid() order by id desc limit 100)r),'{}')
)$$;
