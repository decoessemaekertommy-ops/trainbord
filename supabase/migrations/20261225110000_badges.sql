-- Badges: one row of numbers per finished training of the signed-in athlete (day, kilos moved, earlier records beaten).
-- The app works the badges out from it; nothing is stored, so a badge can never be wrong or handed out by a client.
-- Only your own numbers: a coach of one company must not learn totals that include another company's sessions.
create or replace function public.my_badge_sessions() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select a.id from public.athletes a where a.user_id = (select auth.uid())),
  done as (
    select w.id, w.athlete_id, coalesce(w.started_at, w.scheduled_at, w.ended_at, w.created_at) at
    from public.workouts w where w.athlete_id in (select id from me) and w.status = 'completed' and w.purpose is null),
  lifted as (
    select s.workout_id, sum(coalesce(s.load_kg, 0) * coalesce(s.reps, 0)) kg
    from public.workout_sets s join done d on d.id = s.workout_id
    where s.completed and s.kind <> 'warmup' group by 1),
  -- a first result is a start, not a record; the heaviest set is left out because the estimated 1RM already counts
  rec as (
    select r.workout_id, row_number() over (partition by r.athlete_id, lower(r.exercise_name), r.metric, r.distance_m order by r.achieved_at, r.created_at) n
    from public.personal_records r where r.athlete_id in (select id from me) and r.metric <> 'max_load')
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'day', (d.at at time zone 'Europe/Brussels')::date,
           'kg', round(coalesce(l.kg, 0)), 'prs', (select count(*) from rec where rec.workout_id = d.id and rec.n > 1)) order by d.at), '[]'::jsonb)
  from done d left join lifted l on l.workout_id = d.id
$$;
revoke all on function public.my_badge_sessions() from public, anon;
grant execute on function public.my_badge_sessions() to authenticated;

-- A run with the real time filled in counts for the running records (1, 5, 10 km, half and full marathon), next to runs from a watch.
-- Only runs in one go: 5 x 1 km with rests is not a 5 km.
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
  select w.athlete_id, 'Run', 'fastest_time', b.d, min(r.secs), w.id, coalesce(w.ended_at, w.started_at, now())
  from (
    select m.distance_m, m.moving_time_s::numeric secs from public.run_metrics m where m.workout_id = w.id
    union all
    select s.distance_m, s.duration_s::numeric from public.workout_sets s join public.workout_exercises we on we.id = s.workout_exercise_id
    where we.workout_id = w.id and w.kind = 'run' and s.completed and s.kind <> 'warmup'
      and coalesce((we.target->>'sets')::numeric, 1) <= 1
      and s.duration_s > s.distance_m * 0.12   -- faster than 2:00 per km is a typing mistake
  ) r
  cross join (values (1000.0), (5000.0), (10000.0), (21097.5), (42195.0)) b(d)
  where r.secs > 0 and abs(r.distance_m - b.d) <= b.d * 0.02
  group by b.d
  having min(r.secs) < coalesce((select min(p.value) from public.personal_records p
                                 where p.athlete_id = w.athlete_id and p.metric = 'fastest_time' and p.distance_m = b.d), 1e9);
end $$;
