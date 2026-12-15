-- Undo 20261215100000_shared_workouts: saved workouts are again only the maker's own.
drop function if exists public.saved_workouts();
drop policy if exists ow_select on public.own_workouts;
drop policy if exists ow_insert on public.own_workouts;
drop policy if exists ow_update on public.own_workouts;
drop policy if exists ow_delete on public.own_workouts;
create policy ow_own on public.own_workouts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy pw_select on public.plan_workouts;
create policy pw_select on public.plan_workouts for select to authenticated using (
  owner_id = (select auth.uid()) or (plan_id is not null and private.plan_week_open(plan_id, week))
  or exists (select 1 from public.workouts w where w.plan_workout_id = plan_workouts.id and private.can_read_workout(w.id)));
drop trigger if exists check_plan_workout_company on public.plan_workouts;
drop trigger if exists check_own_workout_company on public.own_workouts;
drop function if exists private.check_owner_company();
alter table public.plan_workouts drop constraint if exists plan_workouts_share_standalone;
drop index if exists public.plan_workouts_company;
drop index if exists public.own_workouts_company;
alter table public.plan_workouts drop column if exists company_id;
alter table public.own_workouts drop column if exists company_id;
