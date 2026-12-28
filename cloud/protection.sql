create table doh.action_buckets(subject bytea, action text, bucket bigint, hits int not null,primary key(subject,action,bucket));
create table doh.retired(device bytea primary key, until_time timestamptz not null);
alter table doh.action_buckets enable row level security;
alter table doh.retired enable row level security;
revoke all on doh.action_buckets,doh.retired from public,anon,authenticated;
create index if not exists offers_actor_status_idx on doh.offers(actor,status);
create index if not exists urgent_match_idx on doh.urgent(bg,component,expires) where not closed;
create index if not exists push_actor_idx on doh.push_devices(actor);
create index if not exists devices_actor_idx on doh.devices(actor);
create function doh.guard_device(b jsonb) returns bytea language plpgsql set search_path=pg_catalog,doh as $$
declare d bytea:=sha256(convert_to(b->>'actor','UTF8')); a bytea; n int; lane text; cap int;
begin
 if coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' or length(b::text)>3000 then raise exception 'Invalid session';end if;
 if exists(select from retired where device=d and until_time>now()) then raise exception 'Session ended'; end if;
 a:=device_owner(d);
 lane:=case when b->>'op'='read' then 'read' when b->>'op'='create' then 'publish'
 when b->>'op' in ('backup','restore','revoke') then 'recovery' else 'write' end;
 cap:=case lane when 'read' then 90 when 'publish' then 4 when 'recovery' then 6 else 30 end;
 insert into action_buckets values(a,lane,floor(extract(epoch from now())/60)::bigint,1)
 on conflict(subject,action,bucket) do update set hits=action_buckets.hits+1 returning hits into n;
 if n>cap then raise exception 'Please wait a minute';end if;
 return a;
end$$;
revoke all on function doh.guard_device(jsonb) from public,anon,authenticated;
create or replace function public.doh_enrol(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare d bytea:=sha256(convert_to(b->>'actor','UTF8')); a bytea:=guard_device(b); res jsonb;
begin
 if b->>'op'='revoke' then
  update enrolment set recovery=null where actor=a and expires>now();
  if not found then raise exception 'No active profile';end if;
  insert into retired select device,now()+interval '91 days' from devices where actor=a and device<>d
   on conflict(device) do update set until_time=excluded.until_time;
  if a<>d then insert into retired values(a,now()+interval '91 days') on conflict(device) do update set until_time=excluded.until_time;end if;
  delete from devices where actor=a and device<>d;
  delete from push_devices where actor=a;
  return enrol(b||'{"op":"read"}');
 end if;
 res:=enrol(b);
 return res;
end$$;
create or replace function public.doh_urgent(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare a bytea:=guard_device(b);
begin
 if b->>'op'='create' then
  perform pg_advisory_xact_lock(hashtext(encode(a,'hex')));
  if b->>'discover'='true' and b->>'centre' is null then raise exception 'Choose a centre';end if;
  if exists(select from urgent u where device_owner(u.creator)=a and not closed and expires>now() and
   u.id<>sha256(convert_to(b->>'key','UTF8')) and u.city=(b->>'city')::int and u.bg=(b->>'group')::int and
   u.component=(b->>'component')::int and u.centre is not distinct from (b->>'centre')::int and u.units=(b->>'units')::int)
   then raise exception 'Duplicate active request';end if;
 end if;
 return respond(b);
end$$;
revoke all on function doh.respond(jsonb),doh.enrol(jsonb) from public,anon,authenticated;
alter function public.doh_check_visit(uuid,text,date,int) set schema doh;
revoke all on function doh.doh_check_visit(uuid,text,date,int) from public,anon,authenticated;
create function public.doh_check_visit(ticket uuid,step text,review_day date,units int) returns jsonb
language plpgsql security definer set search_path=pg_catalog,doh as $$
begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select 1 from auth.sessions s
 where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and s.created_at>now()-interval '15 minutes'
 and (s.not_after is null or s.not_after>now())) then raise exception 'Unavailable'; end if;
 return doh.doh_check_visit(ticket,step,review_day,units);
end$$;
revoke all on function public.doh_check_visit(uuid,text,date,int) from public,anon;
grant execute on function public.doh_check_visit(uuid,text,date,int) to authenticated;
select cron.schedule('doh-security-cleanup','23 * * * *',$cron$
 delete from doh.action_buckets where bucket<extract(epoch from now())/60-65;
 delete from doh.retired where until_time<=now();
 delete from doh.audit where logged<now()-interval '90 days';
$cron$);

create or replace function public.doh_dispatch(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare a bytea:=sha256(convert_to(b->>'actor','UTF8')); ep text:=b->>'endpoint'; k bytea:=sha256(convert_to(b->>'code','UTF8')); result jsonb;
begin
 if b->>'op'='config' then
  insert into push_config values(true,b->'pair') on conflict do nothing;
  return (select pair from push_config);
 end if;
 if b->>'op'='remove' then delete from push_devices where endpoint=ep;return 'true';end if;
 if coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' then raise exception 'Invalid device';end if;
 if exists(select from retired where device=a and until_time>now()) then raise exception 'Session ended';end if;
 if b->>'op'='subscribe' then
  a:=device_owner(a);
  perform pg_advisory_xact_lock(hashtext(encode(a,'hex')));
  if not exists(select from enrolment where actor=a and expires>now()) or length(ep)>2000 or
   (select count(*) from push_devices where actor=a and endpoint<>ep)>=4 then raise exception 'Unavailable';end if;
  insert into push_devices values(ep,a,null) on conflict(endpoint) do update set actor=a where push_devices.actor=a;
  return to_jsonb(found);
 elsif b->>'op'='unsubscribe' then
  delete from push_devices where actor=device_owner(a) and endpoint=ep;return 'true';
 elsif b->>'op'='send' then
  insert into push_runs select u.id from urgent u join invitations i using(id) where u.id=k and u.creator=a and not u.closed and u.expires>now() on conflict do nothing;
  if not found then return '[]';end if;
  with targets as (select p.endpoint from push_devices p join enrolment e using(actor)
   where e.active and e.expires>now() and (p.muted_until is null or p.muted_until<=now())
   and suggestions(p.actor) @> jsonb_build_array(jsonb_build_object('key',b->>'code','status',null))
   order by p.muted_until nulls first limit 30 for update of p skip locked),
  sent as (update push_devices p set muted_until=now()+interval '15 minutes' from targets t where t.endpoint=p.endpoint returning p.endpoint)
  select coalesce(jsonb_agg(endpoint),'[]') into result from sent;
  return result;
 end if;
 raise exception 'Invalid operation';
end$$;
