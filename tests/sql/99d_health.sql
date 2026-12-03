-- Apple Health / Health Connect import (Noor with coach Jo, Mia with coach Kim, from 98_classes).
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok  % (%)', label, sqlerrm; return; end;
  raise exception 'FAIL: % (no error)', label;
end $$;

reset role;
select a.id as noor from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000011' \gset
-- yesterday 18:00 Brussels: a run planned by the coach, and a strength session
insert into workouts (id, athlete_id, coach_id, created_by, title, kind, format, status, scheduled_at, planned_minutes, source)
values ('c1a55005-0000-0000-0000-0000000000a1', :'noor', 'c1a55001-0000-0000-0000-000000000001', 'c1a55001-0000-0000-0000-000000000001',
        'Easy run', 'run', 'pt', 'planned', ((current_date - 1) + time '18:00') at time zone 'Europe/Brussels', 45, 'coach'),
       ('c1a55005-0000-0000-0000-0000000000a2', :'noor', 'c1a55001-0000-0000-0000-000000000001', 'c1a55001-0000-0000-0000-000000000001',
        'Legs', 'strength', 'pt', 'planned', ((current_date - 1) + time '07:00') at time zone 'Europe/Brussels', 60, 'coach');

select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select set_config('t.start', (((current_date - 1) + time '18:20') at time zone 'Europe/Brussels')::text, false);
select set_config('t.end',   (((current_date - 1) + time '19:02') at time zone 'Europe/Brussels')::text, false);
select set_config('t.walk',  (((current_date - 2) + time '12:00') at time zone 'Europe/Brussels')::text, false);

select pg_temp.ok((import_health('apple_health',
  jsonb_build_array(jsonb_build_object('day', current_date - 1, 'sleep_minutes', 452, 'resting_hr', 51, 'hrv_ms', 68, 'steps', 10231, 'active_kcal', 612)),
  jsonb_build_array(
    jsonb_build_object('id', 'W1', 'sport', 'running', 'source', 'Apple Watch', 'start', current_setting('t.start'), 'end', current_setting('t.end'),
                       'distance_m', 8210, 'kcal', 590, 'avg_hr', 148, 'max_hr', 171),
    jsonb_build_object('id', 'W2', 'sport', 'walking', 'start', current_setting('t.walk'), 'end', (current_setting('t.walk')::timestamptz + interval '40 minutes')::text,
                       'distance_m', 3400)),
  'Europe/Brussels')->>'matched')::int = 1, 'one workout ticks off a planned session');

select pg_temp.ok((select status from workouts where id = 'c1a55005-0000-0000-0000-0000000000a1') = 'completed', 'the planned run is done');
select pg_temp.ok((select status from workouts where id = 'c1a55005-0000-0000-0000-0000000000a2') = 'planned', 'the strength session is left alone (other kind)');
select pg_temp.ok((select title from workouts where external_id = 'W2') = 'Walk 3.4 km', 'an unplanned walk becomes own training');
select pg_temp.ok((select format from workouts where external_id = 'W2') = 'self', 'as the athlete''s own session');
select pg_temp.ok((select resting_hr from health_daily where day = current_date - 1) = 51, 'daily values are stored');

-- sending the same again changes nothing
select import_health('apple_health', '[]', jsonb_build_array(jsonb_build_object('id', 'W1', 'sport', 'running', 'start', current_setting('t.start'), 'end', current_setting('t.end'))));
select pg_temp.ok((select count(*) from health_workouts) = 2, 'a workout is imported once');
select pg_temp.ok((select count(*) from workouts where source = 'apple_health') = 1, 'no duplicate sessions');

-- a later day keeps earlier values that are not sent again
select import_health('apple_health', jsonb_build_array(jsonb_build_object('day', current_date - 1, 'steps', 11000)), '[]');
select pg_temp.ok((select (steps, resting_hr) = (11000, 51) from health_daily where day = current_date - 1), 'partial updates keep other values');

select pg_temp.fails($$select import_health('garmin', '[]', '[]')$$, 'unknown source refused');
select pg_temp.fails($$insert into health_daily (athlete_id, day, provider) values ('$$ || :'noor' || $$', current_date, 'apple_health')$$, 'no direct writes');
select pg_temp.fails($$select import_health('apple_health', (select jsonb_agg(jsonb_build_object('day', current_date)) from generate_series(1, 61)), '[]')$$, 'too much at once refused');

-- the coach sees it, another coach does not
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from health_daily) = 1 and (select count(*) from health_workouts) = 2, 'own coach reads the data');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from health_daily) = 0 and (select count(*) from health_workouts) = 0, 'another coach sees nothing');

-- disconnect
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
select clear_health_data();
select pg_temp.ok((select count(*) from health_daily) = 0 and (select count(*) from health_workouts) = 0, 'disconnect removes the health data');
select pg_temp.ok(not exists (select 1 from workouts where external_id = 'W2'), 'and the sessions it added');
select pg_temp.ok((select status from workouts where id = 'c1a55005-0000-0000-0000-0000000000a1') = 'completed', 'ticked-off sessions stay done');
reset role;
delete from workouts where id in ('c1a55005-0000-0000-0000-0000000000a1', 'c1a55005-0000-0000-0000-0000000000a2');
