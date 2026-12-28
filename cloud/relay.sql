-- Anonymous 2-hour call lists. Only numeric directory references and workflow states.
alter table doh.corrections drop constraint corrections_centre_check,
 add constraint corrections_centre_check check(centre between 0 and 126);
create table doh.boards(
 code bytea primary key, creator bytea not null, expires timestamptz not null default now()+interval '2 hours',
 revision int not null default 0, sample boolean not null);
create table doh.calls(
 board bytea references doh.boards on delete cascade, centre int not null,
 step text not null default 'ready', actor bytea, touched timestamptz not null default now(),
 primary key(board,centre));
alter table doh.boards enable row level security;
alter table doh.calls enable row level security;
revoke all on doh.boards,doh.calls from anon,authenticated,public;
select cron.schedule('doh-clean-call-lists','*/15 * * * *','delete from doh.boards where expires<=now()');
create function doh.relay(b jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,doh as $$
declare op text:=b->>'op'; keyhash bytea:=sha256(convert_to(b->>'key','UTF8')); who bytea:=sha256(convert_to(b->>'participant','UTF8'));
 room boards; item calls; dest int:=(b->>'centre')::int; demo boolean:=coalesce((b->>'sample')::boolean,false);
begin
 if coalesce(b->>'key','') !~ '^[0-9a-f]{64}$' or coalesce(b->>'participant','') !~ '^[0-9a-f]{64}$' then raise exception 'Invalid link';end if;
 if op='start' then
  perform pg_advisory_xact_lock(21983672);
  if (select count(*) from boards)>999 then raise exception 'Capacity reached';end if;
  if jsonb_typeof(b->'ids') is distinct from 'array' or jsonb_array_length(b->'ids') not between 1 and 8 then raise exception 'Select 1 to 8 contacts';end if;
  insert into boards(code,creator,sample) values(keyhash,who,demo);
  for dest in select value::int from jsonb_array_elements_text(b->'ids') loop
   if not (case when demo then dest between 900 and 902 else dest between 0 and 4 or dest between 117 and 126 end) then raise exception 'Unknown contact';end if;
   insert into calls(board,centre) values(keyhash,dest);
  end loop;
 end if;
 select * into room from boards where code=keyhash and expires>now() for update;
 if not found then raise exception 'List expired or closed';end if;
 if op='end' and room.creator=who then delete from boards where code=keyhash;return '{"ended":true}';end if;
 if op in ('claim','ready','retry','done','missed') then
  select * into item from calls where board=keyhash and centre=dest;
  if not found or (b->>'revision')::int is distinct from room.revision then raise exception 'List changed. Refresh and try again.';end if;
  if op='claim' then
   if item.step='done' or (item.step='claim' and item.touched>now()-interval '5 minutes') then raise exception 'Already taken';end if;
  elsif not (item.step='claim' and item.actor=who or op='ready' and item.step<>'claim') then raise exception 'Claim this call first';end if;
  update calls set step=op,actor=who,touched=now() where board=keyhash and centre=dest;
  update boards set revision=revision+1 where code=keyhash returning * into room;
 elsif op is null or op not in ('start','read') then raise exception 'Action unavailable';end if;
 return jsonb_build_object('owner',room.creator=who,'sample',room.sample,'expires',room.expires,'revision',room.revision,
 'rows',(select jsonb_agg(jsonb_build_object('id',centre,'mine',coalesce(actor=who,false),'step',case when step='claim' and touched<=now()-interval '5 minutes' then 'ready' else step end,'time',touched) order by centre) from calls where board=keyhash));
end $$;
create function public.doh_relay(b jsonb) returns jsonb language sql security invoker set search_path='' as $$select doh.relay(b)$$;
revoke all on function doh.relay(jsonb),public.doh_relay(jsonb) from public;
grant execute on function doh.relay(jsonb),public.doh_relay(jsonb) to anon,authenticated;
