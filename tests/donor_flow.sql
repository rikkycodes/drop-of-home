-- Disposable smoke test for a development Supabase project with cities.sql applied.
begin;
do $$
declare pat uuid:=gen_random_uuid();d1 uuid:=gen_random_uuid();d2 uuid:=gen_random_uuid();testorder bigint;
begin
insert into auth.users(id,email,raw_app_meta_data)
select u, 'test_'||substr(u::text,1,8)||'@example.com',jsonb_build_object('drop_role',case when u=pat then 'patient' else 'donor' end) from unnest(array[pat,d1,d2])u;
update doh.people set area=18,blood=2,available=true where id in(d1,d2);
perform set_config('request.jwt.claim.sub',pat::text,true);
perform public.doh_action('requests','{"area":18,"group":2,"radius":5,"units":1}');
select id into strict testorder from doh.orders where owner=pat;
perform set_config('request.jwt.claim.sub',d1::text,true);
perform public.doh_action('ignore',jsonb_build_object('id',testorder));
if exists(select 1 from doh.matches where uid=d1 and doh.matches.rid=testorder) then raise exception 'pass failed'; end if;
perform set_config('request.jwt.claim.sub',d2::text,true);
perform public.doh_action('reply',jsonb_build_object('id',testorder));
if not exists(select 1 from doh.orders where id=testorder and donor=d2 and status='Accepted') then raise exception 'reply failed';end if;
end $$;
select 'ignore and accept passed' as check_status;
rollback;
