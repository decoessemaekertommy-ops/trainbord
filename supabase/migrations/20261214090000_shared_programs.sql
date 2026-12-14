-- Sharing within a company (multi-company plan, "programma's en oefeningen die een coach maakt"):
--   a program stays the coach's own until they share it with a company they coach in (plans.company_id).
--   Colleagues there can read it and give it to clients of that company; only the owner edits it.
--   A coach's own exercises are readable by colleagues and by clients of the companies the coach works in,
--   so a shared program or a session a colleague planned always shows its exercises.

alter table public.plans add column company_id uuid references public.companies (id) on delete set null;
create index plans_company on public.plans (company_id) where company_id is not null;

/** Only a coach of that company may share a program with it; the owner decides. */
create or replace function private.check_plan_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.company_id is not null and new.company_id is distinct from old.company_id
     and (select auth.uid()) is not null and current_setting('trainbord.internal', true) is distinct from 'on'
     and not (new.owner_id = (select auth.uid()) and private.is_company_coach(new.company_id)) then
    raise exception 'not_your_company' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger check_plan_company before insert or update of company_id on public.plans for each row execute function private.check_plan_company();

create or replace function private.can_see_plan(p_plan uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan
                   and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)
                        or (p.company_id is not null and private.is_company_coach(p.company_id))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id))
$$;

create or replace function private.plan_week_open(p_plan uuid, p_week int) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan and (
           p.owner_id = (select auth.uid())
           or (p.company_id is not null and private.is_company_coach(p.company_id))
           or (p.is_public and p.archived_at is null and (coalesce(p_week, 1) <= 1 or private.has_premium()))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and (coalesce(p_week, 1) <= 1 or private.assignment_full(pa.id)))
$$;

drop policy pa_insert on public.plan_assignments;
create policy pa_insert on public.plan_assignments for insert to authenticated with check (
  assigned_by = (select auth.uid()) and (
    (private.coaches_row(company_id, athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id
       and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)
            or (p.company_id is not null and p.company_id = plan_assignments.company_id))))
    or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.is_public and p.archived_at is null))));

/** Exercises of a coach: readable by colleagues in an active company and by that company's clients. */
create or replace function private.sees_exercises_of(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.company_members m join public.companies c on c.id = m.company_id
     where m.user_id = p_owner and m.status = 'active' and c.status = 'active'
       and (private.is_company_coach(m.company_id)
            or exists (select 1 from public.company_clients cc join public.athletes a on a.id = cc.athlete_id
                        where cc.company_id = m.company_id and cc.status <> 'ended' and a.user_id = (select auth.uid()))))
$$;
revoke all on function private.sees_exercises_of(uuid) from public, anon;
grant execute on function private.sees_exercises_of(uuid) to authenticated;

drop policy ex_select on public.exercises;
create policy ex_select on public.exercises for select to authenticated using (
  owner_id is null or owner_id = (select auth.uid())
  or exists (select 1 from public.coach_athletes ca where ca.coach_id = exercises.owner_id and ca.status <> 'ended' and private.is_self(ca.athlete_id))
  or private.sees_exercises_of(owner_id));
