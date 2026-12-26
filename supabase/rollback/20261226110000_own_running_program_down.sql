drop function if exists public.create_program(jsonb);
alter policy pa_insert on public.plan_assignments with check (
  assigned_by = (select auth.uid()) and (
    (private.coaches_row(company_id, athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id
       and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null) or (p.company_id is not null and p.company_id = plan_assignments.company_id))))
    or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.is_public and p.archived_at is null))));
