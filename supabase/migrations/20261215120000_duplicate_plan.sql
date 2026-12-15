-- Duplicate a program: a coach copies a program they may read as a coach (their own, a colleague's shared with a
-- company they coach in, or one from the public catalogue) into a new program of their own, with every workout and
-- exercise. The copy is private (not shared, not public) until its new owner decides otherwise.
-- SECURITY INVOKER: the inserts run under the caller's own row rules, so the copy can only ever be the caller's.
-- A client who only sees a program because it was assigned to them cannot copy it.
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
    insert into public.plan_workouts (owner_id, plan_id, title, kind, week, day, position, est_minutes, notes)
    values (me, new_plan, w.title, w.kind, w.week, w.day, w.position, w.est_minutes, w.notes)
    returning id into new_w;
    insert into public.plan_items (plan_workout_id, position, exercise_id, exercise_name, group_label, sets, reps_min, reps_max,
                                   load_kg, load_pct_1rm, rpe, rest_s, duration_s, distance_m, pace_s_per_km, notes)
    select new_w, i.position, i.exercise_id, i.exercise_name, i.group_label, i.sets, i.reps_min, i.reps_max,
           i.load_kg, i.load_pct_1rm, i.rpe, i.rest_s, i.duration_s, i.distance_m, i.pace_s_per_km, i.notes
    from public.plan_items i where i.plan_workout_id = w.id;
  end loop;
  return new_plan;
end $$;
revoke all on function public.duplicate_plan(uuid, text) from public, anon;
grant execute on function public.duplicate_plan(uuid, text) to authenticated;
