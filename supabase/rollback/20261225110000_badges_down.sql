-- Rolls back 20261225110000_badges: no badges, and running records only from a watch. No data is lost.
drop function if exists public.my_badge_sessions();
create or replace function private.refresh_prs(p_workout uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workouts;
begin
  delete from public.personal_records where workout_id = p_workout;
  select * into w from public.workouts where id = p_workout;
  if not found or w.status <> 'completed' then return; end if;

  insert into public.personal_records (athlete_id, exercise_id, exercise_name, metric, value, workout_id, workout_set_id, achieved_at)
  select w.athlete_id, t.exercise_id, t.exercise_name, t.metric, t.val, w.id, t.sid, coalesce(w.ended_at, w.started_at, now())
  from (
    select distinct on (lower(we.exercise_name), m.metric)
           we.exercise_id, we.exercise_name, s.id as sid, m.metric, m.val
    from public.workout_exercises we
    join public.workout_sets s on s.workout_exercise_id = we.id
    cross join lateral (values ('e1rm', s.e1rm_kg),
                               ('max_load', case when s.reps >= 1 then s.load_kg end),
                               ('max_reps', case when coalesce(s.load_kg, 0) = 0 then s.reps::numeric end)) m(metric, val)
    where we.workout_id = w.id and s.completed and s.kind <> 'warmup' and m.val > 0
    order by lower(we.exercise_name), m.metric, m.val desc, s.position
  ) t
  where t.val > coalesce((select max(p.value) from public.personal_records p
                          where p.athlete_id = w.athlete_id and lower(p.exercise_name) = lower(t.exercise_name)
                            and p.metric = t.metric), 0);

  insert into public.personal_records (athlete_id, exercise_name, metric, distance_m, value, workout_id, achieved_at)
  select w.athlete_id, 'Run', 'fastest_time', b.d, r.moving_time_s, w.id, coalesce(w.ended_at, w.started_at, now())
  from public.run_metrics r
  cross join (values (1000.0), (5000.0), (10000.0), (21097.5), (42195.0)) b(d)
  where r.workout_id = w.id and r.moving_time_s > 0 and abs(r.distance_m - b.d) <= b.d * 0.02
    and r.moving_time_s < coalesce((select min(p.value) from public.personal_records p
                                    where p.athlete_id = w.athlete_id and p.metric = 'fastest_time' and p.distance_m = b.d), 1e9);
end $$;
