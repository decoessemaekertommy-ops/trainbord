-- The Sunday look back, reports of something that is not right, and own videos with the exercises.
\set ON_ERROR_STOP on
\set QUIET on
create or replace function pg_temp.act(u uuid) returns void language plpgsql as $$
begin perform set_config('role', 'authenticated', false); perform set_config('request.jwt.claim.sub', u::text, false); end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'ok  %', label; end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin begin execute q; exception when others then raise notice 'ok  %', label; return; end; raise exception 'FAIL: % (it worked)', label; end $$;
create or replace function pg_temp.touched(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; end $$;
reset role;
insert into auth.users (id, email, raw_user_meta_data) values ('60a00000-0000-0000-0000-0000000000a1', 'wk1@trainbord.test', '{"first_name":"Ann"}'), ('60a00000-0000-0000-0000-0000000000a2', 'wk2@trainbord.test', '{"first_name":"Bo"}'), ('60a00000-0000-0000-0000-0000000000a9', 'wk9@trainbord.test', '{"first_name":"Boss"}');
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60a00000%' and not exists (select 1 from public.athletes a where a.user_id = p.id);
insert into public.platform_admins (user_id) values ('60a00000-0000-0000-0000-0000000000a9');
select id as ann from athletes where user_id = '60a00000-0000-0000-0000-0000000000a1' \gset
select id as bo from athletes where user_id = '60a00000-0000-0000-0000-0000000000a2' \gset
insert into public.exercises (slug, name, category, modality, tracking) select 'wk-test-move', 'Wk test move', category, modality, tracking from public.exercises limit 1;
select id as ex from public.exercises where slug = 'wk-test-move' \gset
\set u '11111111-1111-1111-1111-111111111111'
-- problems
select pg_temp.act('60a00000-0000-0000-0000-0000000000a1');
select report_problem('  The timer stops when I lock my phone  ', '/app/workout?id=secret', 'iPhone');
select pg_temp.fails('select report_problem(''x'', '''', '''')', 'an empty report is refused');
select pg_temp.fails('select * from problem_reports', 'nobody reads the table itself');
select pg_temp.fails('select * from admin_problem_reports()', 'only the admin sees the reports');
select pg_temp.fails('select * from admin_video_exercises('''')', 'only the admin sees the video list');
select pg_temp.fails(format('select admin_set_exercise_video(%L, null, null)', :'ex'), 'only the admin sets a video');
do $$ begin for i in 1..9 loop perform report_problem('again ' || i, '', ''); end loop; end $$;
select pg_temp.fails('select report_problem(''too much'', '''', '''')', 'at most ten in an hour');
select pg_temp.act('60a00000-0000-0000-0000-0000000000a9');
select pg_temp.ok((select page = '/app/workout' and who like 'Ann%' and email = 'wk1@trainbord.test' from admin_problem_reports() where message like 'The timer%'), 'the admin sees who, what and where, without the id');
select pg_temp.ok((select count(*) from notifications where kind = 'problem') = 10, 'and gets a notice');
select admin_problem_done((select id from admin_problem_reports() where message like 'The timer%'), true);
select pg_temp.ok((select done_at is not null from admin_problem_reports() where message like 'The timer%'), 'and can tick it off');
-- videos
select pg_temp.fails(format('select admin_set_exercise_video(%L, ''https://evil.test/x.mp4'', ''https://evil.test/x.jpg'')', :'ex'), 'only a file of our own');
select pg_temp.fails(format('select admin_set_exercise_video(%L, ''exercise-videos/%s/%s.mp4'', null)', :'ex', :'ex', :'u'), 'never without a picture');
select admin_set_exercise_video(:'ex', 'exercise-videos/' || :'ex' || '/' || :'u' || '.mp4', 'exercise-videos/' || :'ex' || '/' || :'u' || '.jpg');
select pg_temp.ok((select media->>'video' like '%.mp4' from admin_video_exercises('wk test')), 'the video is with the exercise');
select admin_set_exercise_video(:'ex', null, null);
select pg_temp.ok((select media = '{}'::jsonb from admin_video_exercises('wk test')), 'and off again');
-- the week
reset role;
insert into workouts (athlete_id, created_by, title, kind, status, scheduled_at, started_at) select :'ann', '60a00000-0000-0000-0000-0000000000a1', 'A', 'strength', 'completed', t, t from unnest(array['2026-12-29 18:00+01', '2026-12-31 18:00+01']::timestamptz[]) t;
select private.week_reviews('2027-01-03 18:00+01');
select pg_temp.ok((select body like '2 train%' and url = '/app/week' from notifications where user_id = '60a00000-0000-0000-0000-0000000000a1' and kind = 'my_week'), 'who trained gets a look back');
select pg_temp.ok(not exists (select 1 from notifications where user_id = '60a00000-0000-0000-0000-0000000000a2' and kind = 'my_week'), 'who never trained gets nothing');
update notifications set created_at = '2027-01-03 18:00+01' where kind = 'my_week';
select private.week_reviews('2027-01-03 18:30+01');
select pg_temp.ok((select count(*) from notifications where user_id = '60a00000-0000-0000-0000-0000000000a1' and kind = 'my_week') = 1, 'only once a week');
select pg_temp.act('60a00000-0000-0000-0000-0000000000a1');
select pg_temp.fails('select private.week_reviews()', 'nobody starts it by hand');
reset role;
