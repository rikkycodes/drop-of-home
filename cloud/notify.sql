create table doh.push_config(singleton boolean primary key check(singleton), pair jsonb not null);
create table doh.push_devices(endpoint text primary key,actor bytea not null references doh.enrolment on delete cascade, muted_until timestamptz);
create table doh.push_runs(id bytea primary key references doh.invitations on delete cascade);
alter table doh.push_config enable row level security;
alter table doh.push_devices enable row level security;
alter table doh.push_runs enable row level security;
revoke all on doh.push_config,doh.push_devices,doh.push_runs from public, anon, authenticated;
create function public.doh_dispatch(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare a bytea:=sha256(convert_to(b->>'actor','UTF8')); ep text:=b->>'endpoint'; k bytea:=sha256(convert_to(b->>'code','UTF8')); result jsonb;
begin
 if b->>'op'='config' then
  insert into push_config values(true,b->'pair') on conflict do nothing;
  return (select pair from push_config);
 end if;
 if b->>'op'='remove' then delete from push_devices where endpoint=ep;return 'true';end if;
 if coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' then raise exception 'Invalid device';end if;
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
revoke all on function public.doh_dispatch(jsonb) from public,anon,authenticated;
grant execute on function public.doh_dispatch(jsonb) to service_role;
