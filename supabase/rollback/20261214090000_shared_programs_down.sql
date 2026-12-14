-- Rollback of 20261214090000_shared_programs.sql: programs are only the owner's again, exercises only visible to
-- the coach's own clients. Clients already following a shared program keep it (their assignment stays).
begin;
drop policy if exists ex_select on public.exercises;
drop policy if exists pa_insert on public.plan_assignments;
create policy ex_select on public.exercises as PERMISSIVE for SELECT to authenticated using (((owner_id IS NULL) OR (owner_id = ( SELECT auth.uid() AS uid)) OR (EXISTS ( SELECT 1
   FROM coach_athletes ca
  WHERE ((ca.coach_id = exercises.owner_id) AND (ca.status <> 'ended'::coach_link_status) AND private.is_self(ca.athlete_id))))));
create policy pa_insert on public.plan_assignments as PERMISSIVE for INSERT to authenticated with check (((assigned_by = ( SELECT auth.uid() AS uid)) AND ((private.coaches_row(company_id, athlete_id) AND (EXISTS ( SELECT 1
   FROM plans p
  WHERE ((p.id = plan_assignments.plan_id) AND ((p.owner_id = ( SELECT auth.uid() AS uid)) OR (p.is_public AND (p.archived_at IS NULL))))))) OR (private.is_self(athlete_id) AND (EXISTS ( SELECT 1
   FROM plans p
  WHERE ((p.id = plan_assignments.plan_id) AND p.is_public AND (p.archived_at IS NULL))))))));
drop function if exists private.sees_exercises_of(uuid);
CREATE OR REPLACE FUNCTION private.can_see_plan(p_plan uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.plans p where p.id = p_plan
                   and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id))
$function$
;
CREATE OR REPLACE FUNCTION private.plan_week_open(p_plan uuid, p_week integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.plans p where p.id = p_plan and (
           p.owner_id = (select auth.uid())
           or (p.is_public and p.archived_at is null and (coalesce(p_week, 1) <= 1 or private.has_premium()))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and (coalesce(p_week, 1) <= 1 or private.assignment_full(pa.id)))
$function$
;
drop trigger if exists check_plan_company on public.plans;
drop function if exists private.check_plan_company();
drop index if exists public.plans_company;
alter table public.plans drop column if exists company_id;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261214090000'; end if; end $$;
commit;
