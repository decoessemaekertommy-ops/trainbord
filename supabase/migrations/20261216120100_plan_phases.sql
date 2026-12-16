-- The phase of every week of a program, also of weeks that are still locked, so the build-up (phase 1 → 2 → 3)
-- shows before someone starts. Only the week and its phase: no exercises. Same visibility as the program itself.
create or replace function public.plan_phases(p_plan uuid)
returns table(week integer, phase smallint) language sql stable security definer set search_path = '' as $$
  select pw.week, max(pw.phase)::smallint
    from public.plan_workouts pw
   where pw.plan_id = p_plan and pw.week is not null and pw.phase is not null and private.can_see_plan(p_plan)
   group by pw.week order by pw.week
$$;
revoke all on function public.plan_phases(uuid) from public, anon;
grant execute on function public.plan_phases(uuid) to authenticated;
