-- Training phases (the OPT model of the course: 1 stabilisation, 2 strength endurance, 3 hypertrophy, 4 maximal
-- strength, 5 power) and the tempo of an exercise (eccentric/pause/concentric in seconds, X = explosive, e.g. 4/2/1).
-- The phase is set per program workout, so a 12-week program can go 1 → 2 → 3 in blocks of four weeks.
alter table public.plan_workouts add column phase smallint check (phase between 1 and 5);
alter table public.plan_items add column tempo text
  check (tempo ~ '^([0-9]{1,2}|X)/([0-9]{1,2}|X)/([0-9]{1,2}|X)(/([0-9]{1,2}|X))?$');
-- a copy of a program keeps both
create or replace function public.duplicate_plan(p_plan uuid, p_title text default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  src public.plans%rowtype;
  new_plan uuid;
  w record;
  new_w uuid;
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  select * into src from public.plans p where p.id = p_plan;
  if not found or not (src.owner_id = me or (src.is_public and src.archived_at is null)
                       or (src.company_id is not null and private.is_company_coach(src.company_id))) then
    raise exception 'plan_not_found' using errcode = 'P0002';
  end if;

  insert into public.plans (owner_id, title, description, goal, kind, level, duration_weeks, sessions_per_week, is_public, company_id)
  values (me, left(coalesce(nullif(btrim(p_title), ''), src.title || ' (copy)'), 200), src.description, src.goal, src.kind,
          src.level, src.duration_weeks, src.sessions_per_week, false, null)
  returning id into new_plan;

  for w in select * from public.plan_workouts pw where pw.plan_id = p_plan order by pw.week nulls first, pw.day nulls first, pw.position loop
    insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes, phase)
    values (me, new_plan, w.title, w.kind, w.week, w.day, w.position, w.est_minutes, w.notes, w.phase)
    returning id into new_w;
    insert into public.plan_items (plan_workout_id, position, exercise_id, exercise_name, group_label, sets, reps_min, reps_max,
                                   load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, notes, tempo)
    select new_w, i.position, i.exercise_id, i.exercise_name, i.group_label, i.sets, i.reps_min, i.reps_max,
           i.load_kg, i.load_pct_1rm, i.rpe, i.rest_s, i.duration_s, i.distance_m, i.pace_s_per_km, i.notes, i.tempo
    from public.plan_items i where i.plan_workout_id = w.id;
  end loop;
  return new_plan;
end $$;
revoke all on function public.duplicate_plan(uuid, text) from public, anon;
grant execute on function public.duplicate_plan(uuid, text) to authenticated;
