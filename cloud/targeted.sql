create or replace function doh.expire_orders() returns void language plpgsql security definer set search_path=pg_catalog,doh as $$
begin
 with due as (update doh.orders set status='Expired',changed=now() where status in ('Reserved','Pending') and expires<=now() returning owner,id)
 insert into doh.news(recipient,message) select owner,'Expired request #'||id from due;
 if found then update public.doh_refresh set revision=revision+1 where id=1;end if;
end $$;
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
 update public.doh_refresh set revision=revision+1 where id=1;
exception when unique_violation then raise exception 'You already have a request for this area and group.';
end $$;
