begin;
do $$
declare p uuid:=gen_random_uuid();s uuid:=gen_random_uuid();i bigint; blocked boolean:=false;
begin
insert into auth.users(id,email,raw_app_meta_data) select u,'qa_'||substr(u::text,1,8)||'@example.com','{"drop_role":"patient"}'::jsonb from unnest(array[p,s])u;
perform set_config('request.jwt.claim.sub',p::text,true);
insert into doh.drives(bank,starts,capacity,host) values(0,now()+interval '3 days',1,3) returning id into i;
perform public.doh_community('join',jsonb_build_object('id',i));
perform set_config('request.jwt.claim.sub',s::text,true);
perform public.doh_community('wait',jsonb_build_object('id',i));
perform set_config('request.jwt.claim.sub',p::text,true);
perform public.doh_community('leave',jsonb_build_object('id',i));
if not exists(select from doh.seats where did=i and uid=s) then raise exception 'queue';end if;
begin
perform public.doh_action('split','{"area":0,"group":2,"component":2,"radius":25,"units":2,"parts":[{"bank":0,"units":1},{"bank":29,"units":1}]}');
exception when raise_exception then blocked:=true;end;
if not blocked or exists(select from doh.orders where owner=p) then raise exception 'partial commit';end if;
perform public.doh_action('split','{"area":0,"group":2,"component":2,"radius":25,"units":2,"parts":[{"bank":0,"units":1},{"bank":1,"units":1}]}');
if (select count(*) from doh.orders where owner=p)<>2 then raise exception 'split failed';end if;
perform public.doh_network(0,25);
end $$;
rollback;
