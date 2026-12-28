-- One opaque URL per request. The sender's browser secret is never in the URL.
create table doh.urgent(
 id bytea primary key, creator bytea not null, city int not null check(city between 0 and 4),
 centre int, bg int not null check(bg between 0 and 7), units int not null check(units between 1 and 20),
 component int not null check(component between 0 and 3),
 expires timestamptz not null, closed boolean not null default false);
create table doh.offers(
 id bytea references doh.urgent on delete cascade, actor bytea not null,
 ref uuid unique not null default gen_random_uuid(), status text not null default 'pending'
 check(status in ('pending','withdrawn','reviewed','donated','deferred')),primary key(id,actor));
create table doh.cooldown(actor bytea primary key, until_day date not null);
alter table doh.urgent enable row level security;
alter table doh.offers enable row level security;
alter table doh.cooldown enable row level security;
revoke all on doh.urgent,doh.offers,doh.cooldown from public,anon,authenticated;
create function doh.respond(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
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
 end if;
 select * into r from urgent where id=k for update;
 if not found or r.closed or r.expires<=now() then return '{"ended":true}'::jsonb;end if;
 if op='close' and r.creator=a then update urgent set closed=true where id=k;return '{"ended":true}'::jsonb;
 elsif op='offer' and r.creator<>a then
  if b->>'screen' is distinct from 'confirmed' or exists(select 1 from cooldown where actor=a and until_day>today)
   or (select count(*) from offers where id=k)>=100 then raise exception 'Cannot offer';end if;
  insert into offers(id,actor) values(k,a) on conflict(id,actor) do update set status='pending' where offers.status='withdrawn';
 elsif op='withdraw' then update offers set status='withdrawn' where id=k and actor=a and status in ('pending','reviewed');
 elsif op is null or op not in ('read','create') then raise exception 'Action unavailable';end if;
 select * into mine from offers where id=k and actor=a;
 return jsonb_build_object('city',r.city,'centre',r.centre,'group',r.bg,'units',r.units,'component',r.component,
 'expires',r.expires,'owner',r.creator=a,'mine',mine.status,'ref',mine.ref,'hold',(select until_day from cooldown where actor=a and until_day>today),
 'pending',(select count(*) from offers where id=k and status='pending'),
 'reviewed',(select count(*) from offers where id=k and status='reviewed'),
 'donated',(select count(*) from offers where id=k and status='donated'));
end $$;
create function public.doh_urgent(b jsonb) returns jsonb language sql security invoker set search_path='' as $$select doh.respond(b)$$;
revoke all on function doh.respond(jsonb), public.doh_urgent(jsonb) from public;
grant execute on function doh.respond(jsonb),public.doh_urgent(jsonb) to anon,authenticated;

-- Restricted to the database operator after independent centre confirmation.
create function doh.record_visit(ticket uuid, outcome text, next_review date default null)
returns void language plpgsql security invoker set search_path=pg_catalog,doh as $$
declare o offers; today date:=(now() at time zone 'Asia/Kolkata')::date;
begin
 select * into strict o from offers where ref=ticket for update;
 if not exists(select 1 from urgent where id=o.id and not closed and expires>now()) or
 not ((o.status='pending' and outcome in ('reviewed','deferred')) or (o.status='reviewed' and outcome in ('donated','deferred'))) then raise exception 'Invalid review';end if;
 perform pg_advisory_xact_lock(hashtext(encode(o.actor,'hex')));
 if outcome<>'deferred' and exists(select 1 from cooldown where actor=o.actor and until_day>today) then raise exception 'Wait for centre review';end if;
 if outcome in ('donated','deferred') then
  if next_review is null or next_review<=today then raise exception 'Centre review date required';end if;
  insert into cooldown values(o.actor,next_review) on conflict(actor) do update set until_day=greatest(excluded.until_day,cooldown.until_day);
 end if;
 update offers set status=outcome where ref=ticket;
end $$;
revoke all on function doh.record_visit(uuid,text,date) from public,anon,authenticated;
select cron.schedule('doh-clear-urgent','*/15 * * * *',$job$delete from doh.urgent where closed or expires<=now();delete from doh.cooldown where until_day<=(now() at time zone 'Asia/Kolkata')::date;$job$);
