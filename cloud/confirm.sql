-- Auth can persist app metadata after the initial insert.
create or replace function doh.signup() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.raw_app_meta_data->>'drop_role' in ('patient','donor') and new.email ~ '^[a-z0-9_]{3,32}@example\.com$' then
 insert into doh.people(id,alias,kind) values(new.id,split_part(new.email,'@',1),new.raw_app_meta_data->>'drop_role') on conflict(id) do nothing;
 end if;
 return new;
end $$;
drop trigger doh_account on auth.users;
create trigger doh_account after insert or update of raw_app_meta_data on auth.users for each row execute function doh.signup();
insert into doh.people(id,alias,kind)
 select id,split_part(email,'@',1),raw_app_meta_data->>'drop_role' from auth.users
 where raw_app_meta_data->>'drop_role' in ('patient','donor') and email ~ '^[a-z0-9_]{3,32}@example\.com$'
 on conflict(id) do nothing;
create index by_area on doh.orders(area);
