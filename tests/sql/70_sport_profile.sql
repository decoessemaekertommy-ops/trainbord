-- Sport profile: the athlete fills it in; their coach reads it but cannot change it; bad values are refused.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('c7000000-0000-0000-0000-000000000001', 'c7@trainbord.test', '{"first_name":"Jo","role":"coach"}'),
 ('c7000000-0000-0000-0000-000000000002', 'a7@trainbord.test', '{"first_name":"Mila","role":"athlete"}');
select pg_temp.act('c7000000-0000-0000-0000-000000000001');
select create_coached_athlete('Mila', 'V', 'a7@trainbord.test') as aid \gset
select l.id as lid from coach_athletes l where l.athlete_id = :'aid' \gset
select create_coach_invite(:'lid', 'a7@trainbord.test') as tok \gset
select pg_temp.act('c7000000-0000-0000-0000-000000000002');
select accept_coach_invite(:'tok') is not null as x \gset

-- athlete fills in the sport profile
update athletes set sport = 'running', level = 'intermediate', goal = 'Halve marathon onder 1u45', training_days = '{2,4,7}',
  session_minutes = 60, equipment = '{track,home}', limitations = 'Gevoelige achillespees' where user_id = auth.uid();
select pg_temp.ok((select sport from athletes where user_id = auth.uid()) = 'running', 'athlete saves own sport profile');

-- the coach reads it but cannot change it
select pg_temp.act('c7000000-0000-0000-0000-000000000001');
select pg_temp.ok((select goal from athletes a join coach_athletes l on l.athlete_id = a.id where l.id = :'lid') = 'Halve marathon onder 1u45', 'coach reads the sport profile');
update athletes set sport = 'cycling' where id = (select athlete_id from coach_athletes where id = :'lid');
reset role;
select pg_temp.ok((select sport from athletes where user_id = 'c7000000-0000-0000-0000-000000000002') = 'running', 'coach cannot change a joined athlete''s profile');

-- invalid values are refused
do $$ begin
  update athletes set training_days = '{0,8}' where user_id = 'c7000000-0000-0000-0000-000000000002';
  raise exception 'FAIL: day 8 accepted';
exception when check_violation then raise notice 'ok  only days 1 to 7'; end $$;
do $$ begin
  update athletes set sport = 'chess' where user_id = 'c7000000-0000-0000-0000-000000000002';
  raise exception 'FAIL: unknown sport accepted';
exception when check_violation then raise notice 'ok  only known sports'; end $$;
