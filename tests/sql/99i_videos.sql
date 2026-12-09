-- Technique videos: the athlete uploads, the coach gives feedback; nobody else sees them; each writes only their own part.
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
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
insert into workouts (athlete_id, coach_id, title, format, scheduled_at) values (:'noor', 'c1a55001-0000-0000-0000-000000000001', 'Video test', 'pt', now()) returning id as w \gset
select pg_temp.act('c1a55001-0000-0000-0000-000000000011');
insert into workout_videos (workout_id, athlete_id, path, exercise_name, note) values (:'w', :'noor', :'noor' || '/' || :'w' || '/a.mp4', 'Back squat', 'Set 3, knees?') returning id as v \gset
select pg_temp.ok((select count(*) from workout_videos) = 1, 'the athlete uploads a video to their session');
select pg_temp.fails(format($$insert into workout_videos (workout_id, athlete_id, path) values (%L, %L, 'elsewhere/x.mp4')$$, :'w', :'noor'), 'only in the session''s folder');
select pg_temp.fails(format($$update workout_videos set coach_comment = 'great' where id = %L$$, :'v'), 'the athlete cannot write the coach''s feedback');
select pg_temp.act('c1a55001-0000-0000-0000-000000000001');
update workout_videos set coach_comment = 'Knees out, chest up' where id = :'v';
select pg_temp.ok((select coach_comment <> '' and commented_at is not null from workout_videos where id = :'v'), 'the coach writes feedback');
select pg_temp.fails(format($$update workout_videos set note = 'changed' where id = %L$$, :'v'), 'the coach cannot change the athlete''s note');
select pg_temp.act('c1a55001-0000-0000-0000-000000000012');
select pg_temp.ok((select count(*) from workout_videos) = 0, 'another athlete does not see it');
select pg_temp.act('c1a55001-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from workout_videos) = 0, 'nor another coach');
reset role;
