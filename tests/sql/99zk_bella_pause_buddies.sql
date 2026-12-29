-- Own Bella, a break, training buddies, video notices, Monday report.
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
insert into auth.users (id, email, raw_user_meta_data) values
 ('60500000-0000-0000-0000-0000000000a1', 'bp1@trainbord.test', '{"first_name":"Coa","role":"coach"}'),
 ('60500000-0000-0000-0000-0000000000a2', 'bp2@trainbord.test', '{"first_name":"Ann"}'),
 ('60500000-0000-0000-0000-0000000000a3', 'bp3@trainbord.test', '{"first_name":"Bob"}'),
 ('60500000-0000-0000-0000-0000000000a4', 'bp4@trainbord.test', '{"first_name":"Kid"}');
update public.profiles set birth_date = '1990-01-01' where id in ('60500000-0000-0000-0000-0000000000a2', '60500000-0000-0000-0000-0000000000a3');
update public.profiles set birth_date = '2011-01-01' where id = '60500000-0000-0000-0000-0000000000a4';
insert into public.athletes (user_id, created_by, first_name) select p.id, p.id, p.first_name from public.profiles p where p.id::text like '60500000%' and p.id::text not like '%a1'
  and not exists (select 1 from public.athletes a where a.user_id = p.id);
select id as ann from public.athletes where user_id = '60500000-0000-0000-0000-0000000000a2' \gset
select id as bob from public.athletes where user_id = '60500000-0000-0000-0000-0000000000a3' \gset
select private.ensure_coach_company('60500000-0000-0000-0000-0000000000a1') as co \gset
insert into public.coach_athletes (coach_id, athlete_id, company_id, status) values ('60500000-0000-0000-0000-0000000000a1', :'ann', :'co', 'active') returning id as lk \gset

-- Bella
select pg_temp.act('60500000-0000-0000-0000-0000000000a2');
select pg_temp.ok(pg_temp.touched($q$update profiles set bella = '{"name":"Rosa","main":"#AA3355","bell":"#F6F0E4","head":"cap","extra":"bow","eyes":"glasses","blush":true}' where id = '60500000-0000-0000-0000-0000000000a2'$q$) = 1, 'somebody makes their own Bella');
select pg_temp.fails($q$update profiles set bella = '{"main":"red;}</style>"}' where id = '60500000-0000-0000-0000-0000000000a2'$q$, 'a colour is only a colour');
select pg_temp.fails($q$update profiles set bella = '{"name":"<b>x"}' where id = '60500000-0000-0000-0000-0000000000a2'$q$, 'a name is only letters');
select pg_temp.fails($q$update profiles set bella = '{"other":"x"}' where id = '60500000-0000-0000-0000-0000000000a2'$q$, 'nothing else fits in it');
select pg_temp.ok(pg_temp.touched($q$update profiles set bella = '{}' where id = '60500000-0000-0000-0000-0000000000a3'$q$) = 0, 'nobody changes the Bella of somebody else');

-- a break
insert into plans (owner_id, title, kind) values ('60500000-0000-0000-0000-0000000000a2', 'Own plan', 'strength') returning id as pl \gset
insert into plan_workouts (plan_id, title, week, day, kind) values (:'pl', 'Day A', 2, 1, 'strength') returning id as pw \gset
insert into plan_assignments (plan_id, athlete_id, start_date, assigned_by) values (:'pl', :'ann', current_date - 7, '60500000-0000-0000-0000-0000000000a2') returning id as asg \gset
insert into workouts (athlete_id, title, kind, format, status, scheduled_at, assignment_id, plan_workout_id, created_by) values (:'ann', 'Day A', 'strength', 'self', 'planned', now() + interval '1 day', :'asg', :'pw', '60500000-0000-0000-0000-0000000000a2') returning id as wk \gset
insert into workout_exercises (workout_id, position, exercise_name, target) values (:'wk', 1, 'Back squat', '{"sets":4,"reps_min":5}');
select scheduled_at as was from workouts where id = :'wk' \gset
select pg_temp.fails('select start_pause(current_date - 1)', 'a break does not end in the past');
select pg_temp.ok((start_pause(current_date + 10) ->> 'weeks')::int = 2, 'ten days off is two weeks later');
select pg_temp.ok((select start_date from plan_assignments where id = :'asg') = current_date + 7, 'the program moved');
select pg_temp.ok((select (scheduled_at at time zone 'Europe/Brussels') - (:'was'::timestamptz at time zone 'Europe/Brussels') from workouts where id = :'wk') = interval '14 days', 'and so did the planned session, at the same hour');
select pg_temp.fails('select start_pause(current_date + 5)', 'one break at a time');
select pg_temp.fails($q$insert into athlete_pauses (athlete_id, back_on, weeks) select id, current_date + 3, 1 from athletes limit 1$q$, 'only through the function');
select apply_next_adjust(:'wk');
select pg_temp.ok((select target ->> 'sets' from workout_exercises where workout_id = :'wk') = '3' and (select coalesce(coach_feedback, '') from workouts where id = :'wk') = '', 'the first training back is lighter, without a word from the coach');
select pg_temp.act('60500000-0000-0000-0000-0000000000a1');
select pg_temp.ok((select count(*) from athlete_pauses) = 1 and exists (select 1 from notifications where kind = 'client_pause'), 'the coach knows');
select pg_temp.act('60500000-0000-0000-0000-0000000000a3');
select pg_temp.ok((select count(*) from athlete_pauses) = 0, 'a stranger does not');
select pg_temp.ok(end_pause() = 0, 'nothing to end');
select pg_temp.act('60500000-0000-0000-0000-0000000000a2');
select pg_temp.ok(end_pause() = 2, 'a break can be taken back');
select pg_temp.ok((select start_date from plan_assignments where id = :'asg') = current_date - 7 and (select count(*) from athlete_pauses) = 0, 'taken back the same day: all as it was');

-- buddies
select create_buddy_invite() as tok \gset
select pg_temp.fails(format('select accept_buddy_invite(%L)', :'tok'), 'not your own link');
select pg_temp.fails('select * from buddy_invites', 'the invites cannot be read');
select pg_temp.act('60500000-0000-0000-0000-0000000000a4');
select pg_temp.fails(format('select accept_buddy_invite(%L)', :'tok'), 'not under 18');
select pg_temp.fails('select create_buddy_invite()', 'nor inviting');
select pg_temp.act('60500000-0000-0000-0000-0000000000a3');
select pg_temp.ok(buddy_invite_info(:'tok') ->> 'name' = 'Ann', 'you see who invites you');
select accept_buddy_invite(:'tok');
select pg_temp.fails(format('select accept_buddy_invite(%L)', :'tok'), 'a link works once');
select pg_temp.ok(jsonb_array_length(my_buddies()) = 1 and my_buddies() -> 0 ->> 'name' = 'Ann' and my_buddies() -> 0 -> 'bella' ->> 'name' = 'Rosa' and my_buddies() -> 0 -> 'days' = '[]', 'they see each other');
select my_buddies() -> 0 ->> 'id' as bid \gset
select pg_temp.ok((select count(*) from athletes where first_name = 'Ann') = 0 and (select count(*) from workouts) = 0, 'but nothing of the trainings themselves');
select clap_buddy(:'bid'); select clap_buddy(:'bid');
select pg_temp.act('60500000-0000-0000-0000-0000000000a2');
select pg_temp.ok((select count(*) from notifications where kind = 'buddy_clap') = 1, 'one cheer a day');
select pg_temp.act('60500000-0000-0000-0000-0000000000a4');
select pg_temp.fails(format('select clap_buddy(%L)', :'bid'), 'a stranger does not cheer');
select remove_buddy(:'bid');
select pg_temp.act('60500000-0000-0000-0000-0000000000a2');
select pg_temp.ok(jsonb_array_length(my_buddies()) = 1, 'nor ends it');
select remove_buddy(:'bid');
select pg_temp.ok(jsonb_array_length(my_buddies()) = 0, 'each of them can end it');

-- video notices
insert into workout_videos (workout_id, athlete_id, path, exercise_name) values (:'wk', :'ann', :'ann' || '/' || :'wk' || '/x.mp4', 'Back squat') returning id as vid \gset
select pg_temp.act('60500000-0000-0000-0000-0000000000a1');
reset role;
select private.monday_reports(); select private.monday_reports();
select pg_temp.ok((select count(*) from public.notifications where user_id = '60500000-0000-0000-0000-0000000000a1' and kind = 'week_report') = 1, 'one Monday report');
select pg_temp.ok((select count(*) from public.notifications where user_id = '60500000-0000-0000-0000-0000000000a1' and kind = 'video') = 1, 'the coach hears about the video');
