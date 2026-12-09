-- How a session went: the athlete rates it and reports pain on their own session; the coach reads it, others do not.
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
-- coach 1 coaches Noor (98_classes.sql)
reset role;
select a.id as noor from athletes a where a.user_id = 'c1a55001-0000-0000-0000-000000000011' \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into workouts (athlete_id, coach_id, title, format, status, scheduled_at, started_at, ended_at)
  values (:'noor', 'c1a55001-0000-0000-0000-000000000001', 'Feedback test', 'pt', 'completed', now(), now() - interval '1 hour', now()) returning id as wid \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
update workouts set rpe = 8.5, feeling = 4, pain_area = 'Knee', pain_level = 5 where id = :'wid';
select pg_temp.ok((select pain_level = 5 and feeling = 4 from workouts where id = :'wid'), 'the athlete rates their session and reports pain');
select pg_temp.fails(format($$update workouts set pain_level = 4, pain_area = '' where id = %L$$, :'wid'), 'pain needs a place');
select pg_temp.fails(format($$update workouts set feeling = 6 where id = %L$$, :'wid'), 'feeling is 1 to 5');
select pg_temp.fails(format($$update workouts set pain_level = 11 where id = %L$$, :'wid'), 'pain is 0 to 10');
update workouts set pain_level = null, pain_area = '' where id = :'wid';
select pg_temp.ok((select pain_level is null from workouts where id = :'wid'), 'and can take the pain report back');
update workouts set pain_area = 'Knee', pain_level = 5 where id = :'wid';
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
select pg_temp.ok((select pain_area = 'Knee' from workouts where id = :'wid'), 'their coach reads it');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok(not exists (select 1 from workouts where id = :'wid'), 'another athlete does not see it');
update workouts set pain_level = 0, pain_area = '' where id = :'wid';
reset role;
select pg_temp.ok((select pain_level = 5 from workouts where id = :'wid'), 'nor can change it');
