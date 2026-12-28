set local search_path=pg_catalog,doh,extensions;
alter table doh.people drop constraint people_area_check, add constraint people_place foreign key(area) references doh.places(id);
insert into doh.places select i,st_setsrid(st_makepoint(x,y),4326),st_setsrid(st_makepoint(x-.006,y+.009),4326)
from (values (6,77.2167,28.6315),(7,77.2066,28.5245),(8,77.046,28.592),(9,77.102,28.704),(10,77.243,28.568),(11,77.19,28.651),(12,72.836,19.06),(13,72.847,19.117),(14,72.843,19.018),(15,72.906,19.117),(16,72.816,18.911),(17,72.856,19.23),(18,77.64,12.978),(19,77.625,12.935),(20,77.75,12.969),(21,77.583,12.93),(22,77.597,13.036),(23,77.57,13.003),(24,80.234,13.041),(25,80.21,13.085),(26,80.257,13.006),(27,80.218,12.981),(28,80.268,13.033),(29,80.156,13.038)) as p(i,x,y);
create table doh.passes(rid bigint references doh.orders on delete cascade, uid uuid references doh.people on delete cascade, primary key(rid,uid));
alter table doh.passes enable row level security;
revoke all on doh.passes from public,anon,authenticated;
create or replace view doh.matches as
 select r.id rid,p.id uid,st_distance(a.centre,b.centre)/1000 km
 from doh.orders r join doh.people p on p.kind='donor' and p.available and p.blood=r.blood
 join doh.places a on a.id=r.area join doh.places b on b.id=p.area
 where not exists(select 1 from doh.passes d where d.rid=r.id and d.uid=p.id) and r.status='Pending' and r.expires>now() and st_dwithin(a.centre,b.centre,r.radius*1000);
create or replace view doh.stock as
 select slot,(array[13,6,18,4,24,7,9,3])[1+slot%8]+(slot*13)%11-3-coalesce(sum(units),0) as units
 from generate_series(0,239) slot left join doh.orders o on o.bank=slot/8 and o.blood=slot%8
 and ((status='Reserved' and expires>now()) or (status='Closed' and changed>now()-interval '24 hours')) group by slot;

create or replace function doh.change(op text,b jsonb) returns void language plpgsql security definer set search_path=pg_catalog,doh,extensions as $$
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
