create table doh.reviewers(uid uuid references auth.users on delete cascade,centre int check(centre between 0 and 126),valid_until timestamptz not null,primary key(uid,centre));
create table doh.audit(ticket uuid,step text,staff uuid not null,logged timestamptz default now(),primary key(ticket,step));
create table doh.flags(id bytea references doh.urgent on delete cascade,reason text check(reason in('payment','wrong','spam')),logged timestamptz default now(),primary key(id,reason));
alter table doh.reviewers enable row level security;
alter table doh.audit enable row level security;
alter table doh.flags enable row level security;
revoke all on doh.reviewers,doh.audit,doh.flags from public,anon,authenticated;
create function public.doh_flag(code text,reason text) returns void language sql security definer set search_path=pg_catalog,doh as $$
 insert into flags(id,reason) select id,$2 from urgent where id=sha256(convert_to($1,'UTF8')) and not closed and expires>now() on conflict do nothing
$$;
revoke all on function public.doh_flag(text,text) from public;
grant execute on function public.doh_flag(text,text) to anon,authenticated;
create function public.doh_check_visit(ticket uuid,step text,review_day date,units int)
returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare r urgent; offer offers; staff_id uuid:=auth.uid();
begin
 select u.* into r from urgent u join offers o using(id) join reviewers v on v.centre=u.centre
 where v.uid=staff_id and v.valid_until>now() and o.ref=ticket and not u.closed and u.expires>now() for update of o;
 if not found then raise exception 'Unavailable';end if;
 if step='supply' then perform confirm_supply(ticket,units);
 elsif step in ('reviewed','deferred','donated') then perform record_visit(ticket,step,review_day);
 elsif step is distinct from 'lookup' then raise exception 'Unknown action'; end if;
 if step<>'lookup' then insert into audit(ticket,step,staff) values(ticket,step,staff_id);end if;
 select * into strict offer from offers where ref=ticket;
 return jsonb_build_object('centre',r.centre,'group',r.bg,'component',r.component,'status',offer.status,'units',offer.confirmed_units);
end$$;
revoke all on function public.doh_check_visit(uuid,text,date,int) from public,anon;
grant execute on function public.doh_check_visit(uuid,text,date,int) to authenticated;
