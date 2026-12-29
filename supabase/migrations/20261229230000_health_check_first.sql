-- NOT YET APPLIED to the live database (29 Dec 2026): follows as soon as the migration tool is free again.
-- Somebody without a coach starts a program only after the health check; after a yes, only with their doctor's OK.
-- The app asks for it on the spot; this makes sure it cannot be skipped. A coach does the check at the intake, so nothing changes there.
create or replace function private.health_check_first() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_by is not distinct from (select user_id from public.athletes where id = new.athlete_id)
     and not exists (select 1 from public.coach_athletes where athlete_id = new.athlete_id and status <> 'ended')
     and not exists (select 1 from public.health_screenings where athlete_id = new.athlete_id and (not any_yes or doctor_ok)) then
    raise exception 'do the health check first';
  end if;
  return new;
end $$;
revoke all on function private.health_check_first() from public, anon, authenticated;
create trigger health_check_first before insert on public.plan_assignments for each row execute function private.health_check_first();
