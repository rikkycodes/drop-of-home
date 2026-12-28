create table doh.enrolment(
 actor bytea primary key, bg smallint not null check(bg between 0 and 7),
 area smallint not null check(area between 0 and 29), active boolean not null,
 channel text not null check(channel in ('chat','call','sms')),
 consent_at timestamptz not null default now(), expires timestamptz not null default now()+interval '90 days'
);
alter table doh.enrolment enable row level security;
revoke all on doh.enrolment from public,anon,authenticated;
create function doh.enrol(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare a bytea:=sha256(convert_to(b->>'actor','UTF8')); op text:=b->>'op'; rec enrolment; hold date;
begin
 if coalesce(b->>'actor','') !~ '^[0-9a-f]{64}$' or length(b::text)>600 then raise exception 'Invalid session'; end if;
 select until_day into hold from cooldown where actor=a and until_day>(now() at time zone 'Asia/Kolkata')::date;
 if op='save' then
  if b->>'consent' is distinct from 'true' then raise exception 'Consent required'; end if;
  perform pg_advisory_xact_lock(257891);
  if (select count(*) from enrolment)>=5000 and not exists(select 1 from enrolment where actor=a) then raise exception 'Pilot full';end if;
  insert into enrolment(actor,bg,area,channel,active) values(a,(b->>'bg')::int,(b->>'area')::int,b->>'channel',hold is null and (b->>'active')::boolean)
  on conflict(actor) do update set bg=excluded.bg,area=excluded.area,channel=excluded.channel,active=excluded.active,consent_at=now(),expires=excluded.expires;
 elsif op='pause' then update enrolment set active=false where actor=a;
 elsif op='delete' then delete from enrolment where actor=a;
 elsif op is distinct from 'read' then raise exception 'Unknown operation';end if;
 select * into rec from enrolment where actor=a and expires>now();
 if not found then return jsonb_build_object('registered',false,'hold',hold);end if;
 return jsonb_build_object('registered',true,'bg',rec.bg,'area',rec.area,'channel',rec.channel,'active',rec.active and hold is null,'hold',hold,'expires',rec.expires);
end $$;
create function public.doh_enrol(b jsonb) returns jsonb language sql security invoker set search_path='' as $$select doh.enrol(b)$$;
revoke all on function doh.enrol(jsonb),public.doh_enrol(jsonb) from public;
grant execute on function doh.enrol(jsonb),public.doh_enrol(jsonb) to anon,authenticated;
create view doh.registration_summary with(security_invoker=true) as
select area/6 as city_index,count(*) as registered,
count(*) filter(where active and coalesce(until_day,(now() at time zone 'Asia/Kolkata')::date)<=(now() at time zone 'Asia/Kolkata')::date) as opted_in
from doh.enrolment left join doh.cooldown using(actor) where expires>now() group by area/6;
revoke all on doh.registration_summary from public,anon,authenticated;
select cron.schedule('doh-expire-enrolment','15 * * * *','delete from doh.enrolment where expires<=now()');
