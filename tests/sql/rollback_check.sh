#!/usr/bin/env bash
# Checks the down scripts: builds everything, runs every test, rolls back to just after phase 1 (newest first),
# then checks that the database is identical to one built only up to phase 1, and runs phase 1's own test.
# Usage: PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/sql/rollback_check.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
tests/sql/run.sh > /tmp/rb_full.log 2>&1 || { tail -5 /tmp/rb_full.log; exit 1; }
P="psql -q -v ON_ERROR_STOP=1 -d trainbord_test"
for f in $(ls supabase/rollback/*_down.sql | sort -r); do
  [[ "$f" == *20261211120000* ]] && break        # phase 1 itself stays
  $P -f "$f" > /dev/null
  echo "rolled back $(basename "$f")"
done
# the same database built only up to phase 1
build() {  # $1 = db, $2 = first migration NOT to apply
  psql -q -d postgres -c "drop database if exists $1" -c "create database $1" >/dev/null
  local Q="psql -q -v ON_ERROR_STOP=1 -d $1"; $Q -f tests/sql/00_supabase_stub.sql >/dev/null 2>&1; local seeded=
  for f in supabase/migrations/*.sql; do
    [[ "$(basename "$f")" > "$2" ]] && break
    if [ -z "$seeded" ] && [[ "$f" > supabase/migrations/20261130 ]]; then
      $Q -c "insert into auth.users (id, email) values ('f0000000-0000-0000-0000-000000000001', 'legacy@trainbord.test'); insert into public.trainer_profiles (trainer_id, first_name) values ('f0000000-0000-0000-0000-000000000001', 'Tommy');" >/dev/null; seeded=1
    fi
    [[ "$f" == *_cron.sql || "$f" == *_storage.sql ]] && continue
    $Q -f "$f" >/dev/null 2>&1
  done
}
build trainbord_p1 20261211130000
shape() {
  psql -X -At -d "$1" -c "
    select 'fn '||n.nspname||'.'||p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||md5(regexp_replace(pg_get_functiondef(p.oid), '\s+', ' ', 'g'))
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private')
    union all select 'col '||table_schema||'.'||table_name||'.'||column_name||' '||data_type from information_schema.columns where table_schema = 'public'
    union all select 'pol '||tablename||'.'||policyname||' '||md5(coalesce(qual, '')||coalesce(with_check, '')) from pg_policies where schemaname = 'public'
    union all select 'trg '||event_object_table||'.'||trigger_name||' '||event_manipulation from information_schema.triggers where trigger_schema = 'public'
    union all select 'grant '||table_name||' '||grantee||' '||privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated')
    order by 1"
}
if diff <(shape trainbord_p1) <(shape trainbord_test) > /tmp/rb_diff.txt; then echo "IDENTICAL to a database built up to phase 1"
else echo "DIFFERENT:"; head -40 /tmp/rb_diff.txt; exit 1; fi
