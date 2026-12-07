-- Athletes without a coach: they pick a program from the public catalogue and start it themselves.
-- Week 1 is free. Later weeks need full access: a coach (who assigned it, or any active coach link) or premium.
-- Without it, later weeks are not readable at all: only their titles come back, through locked_preview, for the blurred view.
-- Payment does not exist yet: premium_until is set by an admin only.

alter table public.plans add column is_public boolean not null default false;
create index plans_public on public.plans (goal, level) where is_public and archived_at is null;
alter table public.profiles add column premium_until timestamptz;

-- the Trainbord library becomes the catalogue
update public.plans set is_public = true
 where owner_id = '956d1b48-5544-4e86-8602-9c85cc2de5b5' and archived_at is null and goal <> '';

-- ---------------------------------------------------------------------
-- Guards: users cannot publish plans, give themselves premium, or rewrite who assigned a program
-- ---------------------------------------------------------------------
create or replace function private.guard_plan_public() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and new.is_public
     and (tg_op = 'INSERT' or not old.is_public) then
    raise exception 'Only Trainbord can publish programs to the catalogue' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_public before insert or update of is_public on public.plans
  for each row execute function private.guard_plan_public();

create or replace function private.guard_premium() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and new.premium_until is distinct from old.premium_until then
    raise exception 'Premium cannot be changed here' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_premium before update of premium_until on public.profiles
  for each row execute function private.guard_premium();

create or replace function private.guard_assignment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and (new.plan_id <> old.plan_id or new.athlete_id <> old.athlete_id
     or new.assigned_by is distinct from old.assigned_by) then
    raise exception 'Start a new program instead of changing this one' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_assignment before update on public.plan_assignments
  for each row execute function private.guard_assignment();

-- ---------------------------------------------------------------------
-- Who sees which weeks
-- ---------------------------------------------------------------------
create or replace function private.has_premium() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and premium_until > now())
$$;

-- an assignment opens every week when a coach is involved or the athlete has premium
create or replace function private.assignment_full(p_assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.plan_assignments pa join public.athletes a on a.id = pa.athlete_id
    where pa.id = p_assignment and (
      pa.assigned_by is distinct from a.user_id                                   -- a coach assigned it
      or exists (select 1 from public.coach_athletes ca where ca.athlete_id = a.id and ca.status = 'active')
      or exists (select 1 from public.profiles pr where pr.id = a.user_id and pr.premium_until > now())
      or private.is_coach_of(a.id)))                                              -- the viewer is their coach
$$;

-- may the current user read the workouts of this week of this plan?
create or replace function private.plan_week_open(p_plan uuid, p_week int) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan and (
           p.owner_id = (select auth.uid())
           or (p.is_public and p.archived_at is null and (coalesce(p_week, 1) <= 1 or private.has_premium()))))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id)
                   and (coalesce(p_week, 1) <= 1 or private.assignment_full(pa.id)))
$$;

create or replace function private.can_see_plan(p_plan uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan
                   and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null)))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id))
$$;

revoke all on function private.has_premium(), private.assignment_full(uuid), private.plan_week_open(uuid, int) from public, anon;
grant execute on function private.has_premium(), private.assignment_full(uuid), private.plan_week_open(uuid, int) to authenticated;

-- plan workouts (and through them their items): locked weeks are not readable
drop policy pw_select on public.plan_workouts;
create policy pw_select on public.plan_workouts for select to authenticated using (
  owner_id = (select auth.uid()) or (plan_id is not null and private.plan_week_open(plan_id, week))
  or exists (select 1 from public.workouts w where w.plan_workout_id = plan_workouts.id and private.can_read_workout(w.id)));

-- athletes start a public program themselves
drop policy pa_insert on public.plan_assignments;
create policy pa_insert on public.plan_assignments for insert to authenticated with check (
  assigned_by = (select auth.uid()) and (
    (exists (select 1 from public.plans p where p.id = plan_id and p.owner_id = (select auth.uid())) and private.can_see_athlete(athlete_id))
    or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_id and p.is_public and p.archived_at is null))));

-- no session from a locked week (that would be an empty workout and a way around the lock)
create or replace function private.guard_locked_session() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and new.plan_workout_id is not null
     and (tg_op = 'INSERT' or new.plan_workout_id is distinct from old.plan_workout_id)
     and not exists (select 1 from public.plan_workouts pw where pw.id = new.plan_workout_id
                       and (pw.plan_id is null or pw.owner_id = (select auth.uid()) or private.plan_week_open(pw.plan_id, pw.week))) then
    raise exception 'This week of the program is locked' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_locked_session before insert or update of plan_workout_id on public.workouts
  for each row execute function private.guard_locked_session();

-- the titles of the locked workouts, for the blurred preview; never their content
create or replace function public.locked_preview(p_plan uuid)
returns table (week int, day int, "position" int, title text, kind public.workout_kind, est_minutes int)
language sql stable security definer set search_path = '' as $$
  select pw.week, pw.day, pw.position, pw.title, pw.kind, pw.est_minutes
    from public.plan_workouts pw
   where pw.plan_id = p_plan and private.can_see_plan(p_plan) and not private.plan_week_open(p_plan, pw.week)
   order by pw.week, pw.day nulls last, pw.position
$$;
revoke all on function public.locked_preview(uuid) from public, anon;
grant execute on function public.locked_preview(uuid) to authenticated;
