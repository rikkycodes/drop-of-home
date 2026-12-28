alter table doh.enrolment add column radius smallint check(radius in(5,10,25,50)),
 add column components smallint[] not null default '{}', add column recovery bytea unique,
 add column phone_user uuid unique references auth.users(id) on delete set null,
 add column review_after date,add column alias text check(length(alias)<=35);
create table doh.devices(device bytea primary key,actor bytea not null references doh.enrolment on delete cascade);
create table doh.invitations(id bytea primary key references doh.urgent on delete cascade, code text not null, area smallint not null check(area between 0 and 29));
create table doh.skipped(id bytea references doh.urgent on delete cascade,actor bytea references doh.enrolment on delete cascade,primary key(id,actor));
create table doh.visits(ticket uuid primary key,actor bytea references doh.enrolment on delete cascade,day date not null,next_review date not null);
create table doh.areas(i smallint primary key,lat float8,lon float8);
insert into doh.areas values (0, 22.5867, 88.417),(1, 22.578, 88.469),(2, 22.526, 88.365),(3, 22.554, 88.349),(4, 22.59, 88.313),(5, 22.642, 88.43),(6, 28.6315, 77.2167),(7, 28.5245, 77.2066),(8, 28.592, 77.046),(9, 28.704, 77.102),(10, 28.568, 77.243),(11, 28.651, 77.19),(12, 19.06, 72.836),(13, 19.117, 72.847),(14, 19.018, 72.843),(15, 19.117, 72.906),(16, 18.911, 72.816),(17, 19.23, 72.856),(18, 12.978, 77.64),(19, 12.935, 77.625),(20, 12.969, 77.75),(21, 12.93, 77.583),(22, 13.036, 77.597),(23, 13.003, 77.57),(24, 13.041, 80.234),(25, 13.085, 80.21),(26, 13.006, 80.257),(27, 12.981, 80.218),(28, 13.033, 80.268),(29, 13.038, 80.156);
do $$declare n text;begin foreach n in array array['devices','invitations','skipped','visits','areas'] loop
 execute format('alter table doh.%I enable row level security',n);
 execute format('revoke all on doh.%I from public, anon, authenticated',n);
end loop;end$$;
create function doh.device_owner(d bytea) returns bytea language sql stable set search_path='' as $$
 select coalesce((select actor from doh.devices where device=d),d)
$$;
revoke all on function doh.device_owner(bytea) from public,anon,authenticated;
create function doh.suggestions(a bytea) returns jsonb language sql stable set search_path=pg_catalog,doh as $$
 select coalesce(jsonb_agg(jsonb_build_object('key',code,'place',place,'component',component,'units',units,'expires',expires,'km',round(km::numeric,1),'status',status) order by km,expires),'[]') from (
 select i.code,i.area place,u.component,u.units,u.expires,m.km,o.status from enrolment e
 join areas x on x.i=e.area join urgent u on u.bg=e.bg and u.component=any(e.components)
 join invitations i on i.id=u.id join areas y on y.i=i.area
 cross join lateral(select 12742*asin(sqrt(power(sin(radians(y.lat-x.lat)/2),2)+cos(radians(x.lat))*cos(radians(y.lat))*power(sin(radians(y.lon-x.lon)/2),2))) km)m
 left join offers o on o.id=u.id and o.actor=a
 where e.actor=a and e.expires>now() and not u.closed and u.expires>now() and device_owner(u.creator)<>a
 and (o.status in ('pending','reviewed') or (o.status is null and e.active and m.km<=e.radius and
 coalesce(e.review_after,date '2000-01-01')<=(now() at time zone 'Asia/Kolkata')::date
 and not exists(select 1 from cooldown where actor=a and until_day>(now() at time zone 'Asia/Kolkata')::date)
 and not exists(select 1 from skipped where actor=a and id=u.id)))
 order by o.status nulls last,m.km,u.expires limit 30) z
$$;
revoke all on function doh.suggestions(bytea) from public,anon,authenticated;
create or replace function doh.enrol(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare a bytea:=sha256(convert_to(b->>'actor','UTF8')); op text:=b->>'op'; rec enrolment; hold date; device_id bytea:=a; token bytea; x jsonb;
begin
 if coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' or length(b::text)>1200 then raise exception 'Invalid session'; end if;
 a:=device_owner(a);
 if op='restore' then
  if coalesce(b->>'secret','') !~ '^[a-f0-9]{64}$' or exists(select 1 from enrolment where actor=a) then raise exception 'Invalid recovery';end if;
  update enrolment set recovery=null where recovery=sha256(convert_to(b->>'secret','UTF8')) and expires>now() returning actor into a;
  if not found then raise exception 'Invalid recovery';end if;
  insert into devices values(device_id,a);op:='read';
 end if;
 if op='backup' then
  token:=extensions.gen_random_bytes(32);
  update enrolment set recovery=sha256(convert_to(encode(token,'hex'),'UTF8')) where actor=a and expires>now();
  if not found then raise exception 'No profile';end if;
  return jsonb_build_object('secret',encode(token,'hex'));
 elsif op='skip' then
  insert into skipped select id,a from invitations where id=sha256(convert_to(b->>'key','UTF8')) on conflict do nothing;
  op:='read';
 elsif op='linkPhone' then
  if not exists(select 1 from auth.users where id=auth.uid() and phone_confirmed_at is not null and phone is not null and phone<>'') then raise exception 'Verified phone required';end if;
  update enrolment set phone_user=auth.uid() where actor=a and expires>now();op:='read';
 end if;
 select until_day into hold from cooldown where actor=a and until_day>(now() at time zone 'Asia/Kolkata')::date;
 if op='save' then
  if b->>'consent' is distinct from 'true' then raise exception 'Consent required'; end if;
  perform pg_advisory_xact_lock(257891);
  if (select count(*) from enrolment)>=5000 and not exists(select 1 from enrolment where actor=a) then raise exception 'Pilot full';end if;
  insert into enrolment(actor,bg,area,channel,active) values(a,(b->>'bg')::int,(b->>'area')::int,b->>'channel',hold is null and (b->>'active')::boolean)
  on conflict(actor) do update set bg=excluded.bg,area=excluded.area,channel=excluded.channel,active=excluded.active,consent_at=now(),expires=excluded.expires;
  if b ? 'radius' then
   if jsonb_typeof(b->'components') is distinct from 'array' or jsonb_array_length(b->'components') not between 1 and 4 or not (b->'components' <@ '[0,1,2,3]'::jsonb) then raise exception 'Select components';end if;
   update enrolment set radius=(b->>'radius')::int,components=array(select jsonb_array_elements_text(b->'components')::smallint),
   alias=nullif(trim(b->>'alias'),''),review_after=(b->>'after')::date where actor=a;
  end if;
 elsif op='pause' then update enrolment set active=false where actor=a;
 elsif op='delete' then delete from enrolment where actor=a;
 elsif op is distinct from 'read' then raise exception 'Unknown operation';end if;
 select * into rec from enrolment where actor=a and expires>now();
 if not found then return jsonb_build_object('registered',false,'hold',hold);end if;
 hold:=greatest(hold,case when rec.review_after>(now() at time zone 'Asia/Kolkata')::date then rec.review_after end);
 return jsonb_build_object('registered',true,'matches',suggestions(a),'radius',rec.radius,'components',rec.components,'alias',rec.alias,'phoneVerified',exists(select 1 from auth.users where id=rec.phone_user and phone_confirmed_at is not null and phone<>''),
 'history',coalesce((select jsonb_agg(jsonb_build_object('day',v.day,'next',v.next_review) order by day desc) from visits v where v.actor=a),'[]'::jsonb),'bg',rec.bg,'area',rec.area,'channel',rec.channel,'active',rec.active and hold is null,'hold',hold,'expires',rec.expires);
end $$;

create or replace function doh.respond(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare
 k bytea:=sha256(convert_to(b->>'key','UTF8')); a bytea:=sha256(convert_to(b->>'actor','UTF8'));
 op text:=b->>'op'; r urgent; h int; d int; c int; mine offers; today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 if length(b::text)>1500 or coalesce(b->>'key','') !~ '^[0-9a-f]{64}$' or coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' or a=k then raise exception 'Invalid link'; end if;
 if op='create' then
  h:=(b->>'hours')::int; d:=(b->>'centre')::int; c:=(b->>'city')::int;
  if h is null or h not in (2,6,12,24) or (d is not null and not (d=c or c=(array[0,0,0,1,1,2,3,3,4,4])[d-116] and d between 117 and 126)) then raise exception 'Check details';end if;
  perform pg_advisory_xact_lock(257889);
  if (select count(*) from urgent)>2000 or (select count(*) from urgent where creator=a and not closed and expires>now())>=3 then raise exception 'Too many active requests';end if;
  insert into urgent values(k,a,c,d,(b->>'group')::int,(b->>'units')::int,(b->>'component')::int,now()+make_interval(hours=>h),false);
  if b->>'discover'='true' then
    if (b->>'area')::int/6 is distinct from c then raise exception 'Check request area'; end if;
    insert into invitations values(k,b->>'key',(b->>'area')::int);
  end if;
 end if;
 select * into r from urgent where id=k for update;
 if not found or r.closed or r.expires<=now() then return '{"ended":true}'::jsonb;end if;
 if op='offer' and device_owner(a)=device_owner(r.creator) then raise exception 'Own request'; end if;
 if r.creator<>a and device_owner(a)<>r.creator then a:=device_owner(a);end if;
 if op='close' and r.creator=a then update urgent set closed=true where id=k;return '{"ended":true}'::jsonb;
 elsif op='offer' and r.creator<>a then
  if exists(select 1 from enrolment where actor=a and review_after>today) or b->>'screen' is distinct from 'confirmed' or exists(select 1 from cooldown where actor=a and until_day>today)
   or (select count(*) from offers where id=k)>=100 then raise exception 'Cannot offer';end if;
  insert into offers(id,actor) values(k,a) on conflict(id,actor) do update set status='pending' where offers.status='withdrawn';
 elsif op='withdraw' then update offers set status='withdrawn' where id=k and actor=a and status in ('pending','reviewed');
 elsif op is null or op not in ('read','create') then raise exception 'Action unavailable';end if;
 select * into mine from offers where id=k and actor=a;
 return jsonb_build_object('city',r.city,'centre',r.centre,'group',r.bg,'units',r.units,'component',r.component,
 'expires',r.expires,'owner',r.creator=a,'area',(select area from invitations where id=k),'mine',mine.status,'ref',mine.ref,'hold',(select until_day from cooldown where actor=a and until_day>today),
 'pending',(select count(*) from offers where id=k and status='pending'),
 'reviewed',(select count(*) from offers where id=k and status='reviewed'),
 'donated',(select count(*) from offers where id=k and status='donated'));
end $$;

create function doh.log_visit() returns trigger language plpgsql security definer set search_path=pg_catalog,doh as $$
begin
 if new.status='donated' and old.status='reviewed' then
  insert into visits select new.ref,new.actor,(now() at time zone 'Asia/Kolkata')::date,c.until_day from cooldown c join enrolment e using(actor)
   where c.actor=new.actor and e.expires>now() on conflict do nothing;
 end if;
 return new;
end$$;
revoke all on function doh.log_visit() from public,anon,authenticated;
create trigger record_history after update of status on doh.offers for each row execute function doh.log_visit();
alter table doh.offers add column confirmed_units int check(confirmed_units between 1 and 20);
create function doh.confirm_supply(ticket uuid,confirmed_units int) returns void language plpgsql security invoker set search_path=pg_catalog,doh as $$
declare k bytea;
begin
 select id into strict k from offers where ref=ticket and status='donated';
 if confirmed_units is null or confirmed_units not between 1 and 20 then raise exception 'Invalid supply';end if;
 perform 1 from urgent where id=k and not closed and expires>now() for update;
 if not found then raise exception 'Request closed';end if;
 update offers set confirmed_units=$2 where ref=ticket and offers.confirmed_units is null;
 if not found then raise exception 'Already credited';end if;
 update urgent set closed=true where id=k and (select sum(o.confirmed_units) from offers o where o.id=k)>=units;
end$$;
revoke all on function doh.confirm_supply(uuid,int) from public,anon,authenticated;
