-- Fix: "insert … returning" (what the app does to get the new id back) was refused for plans and workouts.
-- Their select policies looked the row up again by id, and a row inserted in the same statement is not yet
-- visible to that lookup. The select policies now check the row's own columns.

-- may the current user read a workout with this athlete and coach? (same rule as can_read_workout, without the lookup)
create or replace function private.can_read_workout_row(p_athlete uuid, p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_self(p_athlete)
      or exists (select 1 from public.coach_athletes ca
                 where ca.athlete_id = p_athlete and ca.coach_id = (select auth.uid())
                   and ca.status in ('invited', 'active', 'paused')
                   and (p_coach = (select auth.uid()) or (p_coach is null and ca.shares_independent_training)))
$$;
revoke all on function private.can_read_workout_row(uuid, uuid) from public, anon;
grant execute on function private.can_read_workout_row(uuid, uuid) to authenticated;

drop policy w_select on public.workouts;
create policy w_select on public.workouts for select to authenticated using (private.can_read_workout_row(athlete_id, coach_id));

drop policy plans_select on public.plans;
create policy plans_select on public.plans for select to authenticated using (
  owner_id = (select auth.uid()) or private.can_see_plan(id));
