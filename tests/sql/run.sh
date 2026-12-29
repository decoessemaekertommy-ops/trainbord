#!/usr/bin/env bash
# Runs the v2 migration against a throw-away database and executes the scenario tests.
# Usage: PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/sql/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=trainbord_test
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
P="psql -q -v ON_ERROR_STOP=1 -d $DB"
$P -f tests/sql/00_supabase_stub.sql
$P -c "create schema cron; create function cron.schedule(text, text, text) returns bigint language sql as 'select 1::bigint'"   # stand-in: pg_cron only exists on Supabase
# legacy migrations, then an account that existed before v2, then everything from v2 on
seeded=
for f in supabase/migrations/*.sql; do
  if [ -z "$seeded" ] && [[ "$f" > supabase/migrations/20261130 ]]; then
    $P -c "insert into auth.users (id, email) values ('f0000000-0000-0000-0000-000000000001', 'legacy@trainbord.test');
           insert into public.trainer_profiles (trainer_id, first_name) values ('f0000000-0000-0000-0000-000000000001', 'Tommy');"
    seeded=1
  fi
  [[ "$f" == *_cron.sql ]] && continue   # pg_cron / pg_net only exist on Supabase
  [[ "$f" == *_storage.sql ]] && continue   # so does Storage
  $P -f "$f"
done
$P -c "alter default privileges grant execute on functions to public"   # the helpers of the tests, made after the app closed this
$P -c "select count(*) as library_exercises from public.exercises where owner_id is null"
for t in tests/sql/[1-9]*.sql; do $P -o /dev/null -f "$t" 2>&1 | sed "s/^psql:[^ ]* NOTICE:  //"; done
