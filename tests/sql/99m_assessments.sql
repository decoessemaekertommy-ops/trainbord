-- Intake and reviews: the coach keeps them; the athlete and other coaches do not see them.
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
insert into auth.users (id, email, raw_user_meta_data) values
 ('cae00000-0000-0000-0000-000000000001', 'cae1@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('cae00000-0000-0000-0000-000000000002', 'cae2@trainbord.test', '{"first_name":"Mo","role":"athlete"}'),
 ('cae00000-0000-0000-0000-000000000003', 'cae3@trainbord.test', '{"first_name":"Kim","role":"coach"}');
select pg_temp.act('cae00000-0000-0000-0000-000000000001');
select create_coached_athlete('Mo', 'D', 'cae2@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'cae2@trainbord.test') as tok \gset
select pg_temp.act('cae00000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset
select athlete_id as aid from coach_athletes where id = :'lid' \gset

-- the coach plans an intake session and fills in the intake
select pg_temp.act('cae00000-0000-0000-0000-000000000001');
insert into workouts (id, athlete_id, coach_id, title, kind, format, purpose, scheduled_at, source)
  values ('cae0a000-0000-0000-0000-000000000001', :'aid', 'cae00000-0000-0000-0000-000000000001', 'Intake', 'other', 'pt', 'intake', now() + interval '1 day', 'coach');
insert into coach_assessments (athlete_id, kind, workout_id, answers, next_review)
  values (:'aid', 'intake', 'cae0a000-0000-0000-0000-000000000001', '{"goal":"Run 10 km","pain":"left knee"}', current_date + 28);
select pg_temp.ok((select answers->>'goal' from coach_assessments where athlete_id = :'aid') = 'Run 10 km', 'the coach keeps the intake');
select pg_temp.fails(format($$insert into coach_assessments (athlete_id, kind) values (%L, 'retro')$$, :'aid'), 'only intake or review');
select pg_temp.fails(format($$insert into workouts (athlete_id, coach_id, title, purpose, scheduled_at) values (%L, 'cae00000-0000-0000-0000-000000000001', 'x', 'party', now())$$, :'aid'), 'only intake, review or nutrition sessions');

-- a nutrition talk is a session and a form of its own
insert into workouts (athlete_id, coach_id, title, kind, format, purpose, scheduled_at, source)
  values (:'aid', 'cae00000-0000-0000-0000-000000000001', 'Nutrition talk', 'other', 'pt', 'nutrition', now() + interval '2 days', 'coach');
insert into coach_assessments (athlete_id, kind, answers) values (:'aid', 'nutrition', '{"change":"more breakfast"}');
select pg_temp.ok((select count(*) from coach_assessments where kind = 'nutrition') = 1, 'a nutrition talk is kept');

-- the athlete sees the session in the calendar, not the coach's notes
select pg_temp.act('cae00000-0000-0000-0000-000000000002');
select pg_temp.ok((select purpose from workouts where id = 'cae0a000-0000-0000-0000-000000000001') = 'intake', 'the athlete sees the intake session');
select pg_temp.ok((select count(*) from coach_assessments) = 0, 'the athlete does not read the intake notes');
select pg_temp.fails(format($$insert into coach_assessments (athlete_id, kind, coach_id) values (%L, 'review', 'cae00000-0000-0000-0000-000000000002')$$, :'aid'), 'the athlete cannot write one');

-- another coach neither
select pg_temp.act('cae00000-0000-0000-0000-000000000003');
select pg_temp.ok((select count(*) from coach_assessments) = 0, 'another coach does not see it');
select pg_temp.fails(format($$insert into coach_assessments (athlete_id, kind) values (%L, 'review')$$, :'aid'), 'another coach cannot write one');
reset role;
