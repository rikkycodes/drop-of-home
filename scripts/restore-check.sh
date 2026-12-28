#!/bin/bash
# Run inside the local Postgres container. Only a freshly created scratch database is removed.
set -euo pipefail
umask 077
src=${POSTGRES_DB:?}
export PGUSER=${POSTGRES_USER:-postgres}
tmp=$(mktemp -d)
dest="restore_check_${RANDOM}_$$"
trap 'rm -f "$tmp/snapshot"; rmdir "$tmp"' EXIT
pg_dump --no-owner --no-acl -Fc "$src" > "$tmp/snapshot"
createdb "$dest"
trap 'dropdb "$dest"; rm -f "$tmp/snapshot"; rmdir "$tmp"' EXIT
pg_restore --no-owner --no-acl --exit-on-error -d "$dest" "$tmp/snapshot"
psql -X -v ON_ERROR_STOP=1 -d "$dest" <<'SQL'
do $$
begin
 if (select count(*) from inventory)<>48 or exists(select from inventory where held<0 or units<0) then raise exception 'Invalid stock';end if;
 if exists(select from notices n left join accounts a on a.id=n.recipient where a.id is null) then raise exception 'Orphan notice';end if;
 perform count(*) from nearby_matches;
end$$;
SQL
echo "Scratch restore passed"
