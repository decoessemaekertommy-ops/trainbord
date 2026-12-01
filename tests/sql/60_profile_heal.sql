-- An account whose own athlete profile went missing can still accept an invite (and gets the profile back).
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c6000000-0000-0000-0000-000000000001', 'c6@trainbord.test', '{"first_name":"Kim","role":"coach"}'),
 ('c6000000-0000-0000-0000-000000000002', 'a6@trainbord.test', '{"first_name":"Ruben","role":"athlete"}');
delete from athletes where user_id = 'c6000000-0000-0000-0000-000000000002';   -- the broken state seen in production

select pg_temp.act('c6000000-0000-0000-0000-000000000001');
select create_coached_athlete('Ruben', 'Claes', 'a6@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'a6@trainbord.test') as tok \gset
insert into workouts (athlete_id, coach_id, title, scheduled_at, planned_minutes) values (:'aid', auth.uid(), 'Before joining', now(), 45);

select pg_temp.act('c6000000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset
reset role;
select pg_temp.ok((select count(*) from athletes where user_id = 'c6000000-0000-0000-0000-000000000002') = 1, 'missing athlete profile is recreated on accept');
select pg_temp.ok((select a.user_id from coach_athletes l join athletes a on a.id = l.athlete_id where l.id = :'lid') = 'c6000000-0000-0000-0000-000000000002', 'the coach link now points at the account');
select pg_temp.ok((select count(*) from workouts w join athletes a on a.id = w.athlete_id where a.user_id = 'c6000000-0000-0000-0000-000000000002') = 1, 'sessions planned before joining moved along');
select pg_temp.ok((select first_name from athletes where user_id = 'c6000000-0000-0000-0000-000000000002') = 'Ruben', 'name taken from the profile');
