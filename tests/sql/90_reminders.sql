-- Reminders: the right reminder at the right local hour, once; users only see their own subscriptions.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c9000000-0000-0000-0000-000000000001', 'c9@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('c9000000-0000-0000-0000-000000000002', 'a9@trainbord.test', '{"first_name":"Lena","role":"athlete"}');
select pg_temp.act('c9000000-0000-0000-0000-000000000001');
select create_coached_athlete('Lena', 'B', 'a9@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'a9@trainbord.test') as tok \gset
select pg_temp.act('c9000000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset
select id as me from athletes where user_id = auth.uid() \gset

-- the athlete turns reminders on: Sunday 18:00 check-in, 08:00 workouts, Brussels time
insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/abc', repeat('B', 87), repeat('a', 22));
insert into reminder_settings (checkin_dow, checkin_hour, workout_hour) values (7, 18, 8);
do $$ begin
  update reminder_settings set tz = 'Mars/Olympus' where true;
  raise exception 'FAIL: bad time zone accepted';
exception when check_violation then raise notice 'ok  unknown time zones are refused'; end $$;
insert into workouts (athlete_id, title, kind, scheduled_at) values (:'me', 'Kracht A', 'strength', '2026-12-06 17:00+00');
insert into check_ins (coach_athlete_id, athlete_id, week_start, submitted_at) values (:'lid', :'me', '2026-11-30', now());

do $$ begin
  perform due_reminders();
  raise exception 'FAIL: user ran due_reminders';
exception when insufficient_privilege then raise notice 'ok  only the server can run due_reminders'; end $$;
select pg_temp.ok((select count(*) from reminder_log) = 0, 'users cannot read the reminder log');

-- another user sees none of it
select pg_temp.act('c9000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from push_subscriptions) = 0, 'other users do not see the subscription');

reset role;
-- Sunday 18:05 in Brussels (17:05 UTC): check-in already sent this week -> nothing
select pg_temp.ok((select count(*) from due_reminders('2026-12-06 17:05+00')) = 0, 'no check-in reminder after submitting');
delete from check_ins where athlete_id = :'me';
select pg_temp.ok((select kind from due_reminders('2026-12-06 17:05+00')) = 'checkin', 'check-in reminder on Sunday 18:00 local');
select pg_temp.ok((select count(*) from due_reminders('2026-12-06 17:40+00')) = 0, 'sent only once');
select pg_temp.ok((select count(*) from due_reminders('2026-12-05 17:05+00')) = 0, 'not on Saturday');
-- 08:10 local on the workout day
select body as b, url as u from due_reminders('2026-12-06 07:10+00') where kind = 'workout' \gset
select pg_temp.ok(:'b' = 'Kracht A at 18:00' and :'u' like '/app/workout?id=%', 'workout reminder with title and local time');
select pg_temp.ok((select count(*) from due_reminders('2026-12-07 07:10+00')) = 0, 'no workout, no reminder');
-- no subscription, no reminders
delete from push_subscriptions; delete from reminder_log;
select pg_temp.ok((select count(*) from due_reminders('2026-12-06 07:10+00')) = 0, 'nothing without a push subscription');
