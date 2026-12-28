-- Private, bounded correction queue. Only fixed listing IDs and reason codes.
create table doh.corrections(centre int check(centre between 0 and 118),reason int check(reason between 0 and 2), flagged timestamptz default now(),primary key(centre,reason));
alter table doh.corrections enable row level security;
revoke all on doh.corrections from public,anon,authenticated;
create function doh.report(b jsonb) returns void language sql security definer set search_path='' as $$
insert into doh.corrections(centre,reason) values((b->>'centre')::int,(b->>'reason')::int) on conflict do nothing
$$;
create function public.doh_report(b jsonb) returns void language sql security invoker set search_path='' as $$select doh.report(b)$$;
revoke all on function doh.report(jsonb),public.doh_report(jsonb) from public;
grant execute on function doh.report(jsonb),public.doh_report(jsonb) to anon,authenticated;
