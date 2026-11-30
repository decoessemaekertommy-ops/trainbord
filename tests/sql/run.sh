#!/usr/bin/env bash
# Runs the v2 migration against a throw-away database and executes the scenario tests.
# Usage: PGHOST=/tmp PGPORT=5499 PGUSER=postgres tests/sql/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=trainbord_test
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
P="psql -q -v ON_ERROR_STOP=1 -d $DB"
$P -f tests/sql/00_supabase_stub.sql
# 1) legacy migrations, 2) an account that existed before v2, 3) v2
for f in supabase/migrations/*.sql; do
  case "$f" in *_v2_*) continue;; esac
  $P -f "$f"
done
$P -c "insert into auth.users (id, email) values ('f0000000-0000-0000-0000-000000000001', 'legacy@trainbord.test');
       insert into public.trainer_profiles (trainer_id, first_name) values ('f0000000-0000-0000-0000-000000000001', 'Tommy');"
for f in supabase/migrations/*_v2_*.sql; do $P -f "$f"; done
$P -o /dev/null -f tests/sql/10_v2_scenarios.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //'
