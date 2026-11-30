-- What the invite flow and the athlete home screen read and write, under RLS.
\set ON_ERROR_STOP on
\set QUIET on

create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c4000000-0000-0000-0000-000000000001', 'c4@trainbord.test', '{"first_name":"Jana","role":"coach"}'),
 ('a4000000-0000-0000-0000-000000000001', 'a4@trainbord.test', '{"first_name":"Wout","role":"athlete"}');

select pg_temp.act('c4000000-0000-0000-0000-000000000001');
select create_coached_athlete('Wout', 'Peeters', 'a4@trainbord.test') as aid \gset
insert into workouts (athlete_id, coach_id, title, scheduled_at, planned_minutes) values (:'aid', auth.uid(), 'Intervals', now() + interval '2 days', 45);
-- the Invite button: a second link replaces the first
select create_coach_invite((select id from coach_athletes where coach_id = auth.uid()), 'a4@trainbord.test') as old_tok \gset
select create_coach_invite((select id from coach_athletes where coach_id = auth.uid()), 'a4@trainbord.test') as tok \gset

select set_config('my.old', :'old_tok', false) is not null as x \gset
select pg_temp.act('a4000000-0000-0000-0000-000000000001');
do $$ begin
  perform accept_coach_invite(current_setting('my.old'));
  raise exception 'FAIL: old link still worked';
exception when others then if sqlerrm like 'FAIL%' then raise; end if; raise notice 'ok  old link no longer works'; end $$;
select accept_coach_invite(:'tok') is not null as joined \gset
select pg_temp.ok((select is_coach from profiles where id = auth.uid()) is false, 'invited sign-up is an athlete account');

-- home screen reads
select pg_temp.ok((select count(*) from workouts w join athletes a on a.id = w.athlete_id
                   where a.user_id = auth.uid() and w.status = 'planned' and w.planned_minutes = 45) = 1, 'athlete sees the session the coach planned before the invite');
select pg_temp.ok((select first_name from profiles where id = 'c4000000-0000-0000-0000-000000000001') = 'Jana', 'athlete sees the coach''s name');

-- weekly check-in: send, then change answers (insert … on conflict do update, like the form)
insert into check_ins (coach_athlete_id, athlete_id, week_start, submitted_at, energy, wins)
select ca.id, ca.athlete_id, date_trunc('week', now())::date, now(), 2, 'first' from coach_athletes ca
on conflict (coach_athlete_id, week_start) do update set energy = excluded.energy, wins = excluded.wins, submitted_at = excluded.submitted_at;
insert into check_ins (coach_athlete_id, athlete_id, week_start, submitted_at, energy, wins, coach_response)
select ca.id, ca.athlete_id, date_trunc('week', now())::date, now(), 4, 'changed', 'self-review' from coach_athletes ca
on conflict (coach_athlete_id, week_start) do update set energy = excluded.energy, wins = excluded.wins, coach_response = excluded.coach_response;
select pg_temp.ok((select count(*) from check_ins) = 1 and (select energy from check_ins) = 4 and (select wins from check_ins) = 'changed',
                  'athlete can change this week''s check-in');
select pg_temp.ok((select coach_response from check_ins) = '', 'athlete cannot write the coach''s reply');

-- messages with the coach
insert into messages (coach_athlete_id, body) select id, 'Hi Jana' from coach_athletes;
select pg_temp.act('c4000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(*) from messages where body = 'Hi Jana') = 1, 'coach receives the athlete''s message');
