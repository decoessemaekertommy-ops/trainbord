-- Boxing: a sport on the profile, a program goal, a session format and a group class format.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('b0c50000-0000-0000-0000-0000000000a1', 'box1@trainbord.test', '{"first_name":"Rocky","role":"athlete"}'),
 ('b0c50000-0000-0000-0000-0000000000c1', 'boxc@trainbord.test', '{"first_name":"Mick","role":"coach"}');
select pg_temp.act('b0c50000-0000-0000-0000-0000000000a1');
select private.my_athlete_id() as me \gset
update athletes set sports = array['boxing', 'running'] where id = :'me';
select pg_temp.ok((select sport from athletes where id = :'me') = 'boxing', 'boxing can be the main sport');
select pg_temp.fails(format($q$update athletes set sports = array['sparring'] where id = %L$q$, :'me'), 'still only known sports');
select pg_temp.act('b0c50000-0000-0000-0000-0000000000c1');
insert into plans (title, goal) values ('Boks test', 'boxing');
select pg_temp.ok((select count(*) from plans where title = 'Boks test' and goal = 'boxing') = 1, 'a program can have the goal boxing');
select create_coached_athlete('Rocky', 'B', null) as ath \gset
insert into workouts (athlete_id, coach_id, title, kind, format, scheduled_at) values (:'ath', 'b0c50000-0000-0000-0000-0000000000c1', 'Pads', 'conditioning', 'boxing', now() + interval '1 day');
select pg_temp.ok((select count(*) from workouts where athlete_id = :'ath' and format = 'boxing') = 1, 'a boxing session can be planned');
select pg_temp.ok(private.class_title('boxing', '') = 'Boxing', 'a boxing class without a title is called Boxing');
reset role;
