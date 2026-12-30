-- The test with the first people: every week of every program is open for who has an account, up to and including
-- 28 February 2027. After that week 1 is free again by itself, as before. Nobody gets Premium in their profile.
create or replace function private.open_for_all() returns boolean
language sql stable set search_path to '' as $$
  select (select auth.uid()) is not null and now() < timestamptz '2027-03-01 00:00:00 Europe/Brussels'
$$;
revoke all on function private.open_for_all() from public, anon;
grant execute on function private.open_for_all() to authenticated, service_role;

create or replace function private.has_premium() returns boolean
language sql stable security definer set search_path to '' as $$
  select private.open_for_all()
      or exists (select 1 from public.profiles where id = (select auth.uid()) and premium_until > now())
$$;

create or replace function private.assignment_full(p_assignment uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select private.open_for_all() or exists (
    select 1 from public.plan_assignments pa join public.athletes a on a.id = pa.athlete_id
    where pa.id = p_assignment and (
      pa.assigned_by is distinct from a.user_id
      or exists (select 1 from public.coach_athletes ca where ca.athlete_id = a.id and ca.status = 'active')
      or exists (select 1 from public.profiles pr where pr.id = a.user_id and pr.premium_until > now())
      or private.is_coach_of(a.id)))
$$;
