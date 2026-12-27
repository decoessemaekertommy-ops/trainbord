-- A triathlon program mixes swimming, cycling, running and strength: every workout can have a kind of its own; without one it
-- keeps the kind of the program, as before.
create or replace function public.create_program(p jsonb) returns uuid language plpgsql security invoker set search_path = '' as $$
declare me uuid := (select auth.uid()); new_plan uuid; new_w uuid; w jsonb; n int := 0;
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if jsonb_typeof(p -> 'workouts') is distinct from 'array' or jsonb_array_length(p -> 'workouts') not between 1 and 400 then
    raise exception 'bad_program' using errcode = '22023';
  end if;
  insert into public.plans (owner_id, title, description, goal, kind, level, duration_weeks, sessions_per_week, is_public)
  values (me, left(btrim(p ->> 'title'), 120), left(coalesce(p ->> 'description', ''), 2000), coalesce(p ->> 'goal', ''), (p ->> 'kind')::public.workout_kind,
          (p ->> 'level')::int, (p ->> 'weeks')::int, coalesce((p ->> 'per_week')::int, 0), false)
  returning id into new_plan;
  for w in select x from jsonb_array_elements(p -> 'workouts') x loop
    if jsonb_typeof(w -> 'items') is distinct from 'array' or jsonb_array_length(w -> 'items') > 40 then raise exception 'bad_program' using errcode = '22023'; end if;
    insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes, phase)
    values (me, new_plan, left(w ->> 'title', 120), coalesce(nullif(w ->> 'kind', ''), p ->> 'kind')::public.workout_kind, (w ->> 'week')::int, (w ->> 'day')::int, n, (w ->> 'minutes')::int, left(coalesce(w ->> 'notes', ''), 2000), (w ->> 'phase')::smallint)
    returning id into new_w;
    insert into public.plan_items (plan_workout_id, position, exercise_name, sets, rest_s, duration_s, distance_m, pace_s_per_km, notes, reps_min, reps_max, rpe, tempo, group_label)
    select new_w, (i.ord - 1)::int, left(i.x ->> 'exercise_name', 120), (i.x ->> 'sets')::int, (i.x ->> 'rest_s')::int, (i.x ->> 'duration_s')::int,
           (i.x ->> 'distance_m')::numeric, (i.x ->> 'pace_s_per_km')::int, left(coalesce(i.x ->> 'notes', ''), 1000),
           (i.x ->> 'reps_min')::int, (i.x ->> 'reps_max')::int, (i.x ->> 'rpe')::numeric, left(i.x ->> 'tempo', 20), left(i.x ->> 'group_label', 4)
      from jsonb_array_elements(w -> 'items') with ordinality i(x, ord);
    n := n + 1;
  end loop;
  return new_plan;
end $$;
revoke all on function public.create_program(jsonb) from public, anon;
grant execute on function public.create_program(jsonb) to authenticated;
