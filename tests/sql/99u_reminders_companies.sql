-- Reminders with two companies: one person, sessions from both, each reminder once, to the person only.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('7ee00000-0000-0000-0000-0000000000a1', 'rma1@trainbord.test', '{"first_name":"Ali","role":"coach"}'),
 ('7ee00000-0000-0000-0000-0000000000b1', 'rmb1@trainbord.test', '{"first_name":"Ben","role":"coach"}'),
 ('7ee00000-0000-0000-0000-0000000000c1', 'rmc1@trainbord.test', '{"first_name":"Cato","role":"athlete"}');
select private.ensure_coach_company('7ee00000-0000-0000-0000-0000000000a1') as co_a \gset
select private.ensure_coach_company('7ee00000-0000-0000-0000-0000000000b1') as co_b \gset
select coach_code as code_a from company_members where company_id = :'co_a' \gset
select coach_code as code_b from company_members where company_id = :'co_b' \gset
select pg_temp.act('7ee00000-0000-0000-0000-0000000000c1');
select redeem_code(:'code_a') \gset
select redeem_code(:'code_b') \gset
select id as me from athletes where user_id = auth.uid() \gset
insert into push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/rm2', repeat('B', 87), repeat('a', 22));
insert into reminder_settings (checkin_dow, checkin_hour, workout_hour) values (7, 18, 8);
select pg_temp.act('7ee00000-0000-0000-0000-0000000000a1');
insert into workouts (athlete_id, coach_id, title, kind, scheduled_at) values (:'me', auth.uid(), 'Kracht bij A', 'strength', '2026-12-20 09:00+00');
select pg_temp.act('7ee00000-0000-0000-0000-0000000000b1');
insert into workouts (athlete_id, coach_id, title, kind, scheduled_at) values (:'me', auth.uid(), 'Loop bij B', 'run', '2026-12-20 16:00+00');
reset role;
select pg_temp.ok((select count(distinct company_id) from workouts where athlete_id = :'me') = 2, 'one session from each company');

-- Sunday 20 December, 08:10 in Brussels
select pg_temp.ok((select count(*) from due_reminders('2026-12-20 07:10+00') where kind = 'workout') = 1, 'one workout reminder for the day');
delete from reminder_log;
select body as b from due_reminders('2026-12-20 07:10+00') where kind = 'workout' \gset
select pg_temp.ok(:'b' like '%Kracht bij A%' and :'b' like '%Loop bij B%', 'naming the sessions of both companies');
select pg_temp.ok((select count(*) from due_reminders('2026-12-20 07:10+00') d join auth.users u on u.id = d.user_id where u.email like 'rm%1@%' and u.email <> 'rmc1@trainbord.test') = 0, 'no coach gets a reminder about the client');
-- Sunday 18:05: one check-in reminder, though there are two coaches
delete from reminder_log;
select pg_temp.ok((select count(*) from due_reminders('2026-12-20 17:05+00') where kind = 'checkin' and user_id = '7ee00000-0000-0000-0000-0000000000c1') = 1, 'one check-in reminder, not one per company');

-- B is deactivated: its session no longer reminds
select set_config('request.jwt.claim.sub', '', false) \gset
update companies set status = 'inactive' where id = :'co_b';
delete from reminder_log;
select body as b2 from due_reminders('2026-12-20 07:10+00') where kind = 'workout' \gset
select pg_temp.ok(:'b2' like 'Kracht bij A%' and :'b2' not like '%Loop bij B%', 'a deactivated company''s session does not remind');
update companies set status = 'active' where id = :'co_b';
delete from reminder_log;
