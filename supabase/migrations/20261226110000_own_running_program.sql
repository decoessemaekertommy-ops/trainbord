-- A program made by the generator (weeks, workouts and exercises) saved in one go: all of it or nothing. Runs with the
-- rights of the caller, so the normal rules decide who may write what.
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
    insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes)
    values (me, new_plan, left(w ->> 'title', 120), (p ->> 'kind')::public.workout_kind, (w ->> 'week')::int, (w ->> 'day')::int, n, (w ->> 'minutes')::int, left(coalesce(w ->> 'notes', ''), 2000))
    returning id into new_w;
    insert into public.plan_items (plan_workout_id, position, exercise_name, sets, rest_s, duration_s, distance_m, pace_s_per_km, notes)
    select new_w, (i.ord - 1)::int, left(i.x ->> 'exercise_name', 120), (i.x ->> 'sets')::int, (i.x ->> 'rest_s')::int, (i.x ->> 'duration_s')::int,
           (i.x ->> 'distance_m')::numeric, (i.x ->> 'pace_s_per_km')::int, left(coalesce(i.x ->> 'notes', ''), 1000)
      from jsonb_array_elements(w -> 'items') with ordinality i(x, ord);
    n := n + 1;
  end loop;
  return new_plan;
end $$;
revoke all on function public.create_program(jsonb) from public, anon;
grant execute on function public.create_program(jsonb) to authenticated;

-- Someone who trains on their own may start a program they made themselves, besides the public ones.
alter policy pa_insert on public.plan_assignments with check (
  assigned_by = (select auth.uid()) and (
    (private.coaches_row(company_id, athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id
       and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null) or (p.company_id is not null and p.company_id = plan_assignments.company_id))))
    or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.archived_at is null
       and (p.is_public or p.owner_id = (select auth.uid()))))));
