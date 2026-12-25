-- How much time someone who trains on their own has for the workouts of a program they started themselves. Filled from "time per session" in their profile when a
-- program starts, and it follows when the profile changes. Null: the workouts as written (an hour). The program itself
-- never changes; a program from a coach stays as written (minutes null); the app fits a copy (packages/core/src/session-time.ts). Running programs keep what they had.
alter table public.plan_assignments add column if not exists minutes smallint;
alter table public.plan_assignments drop constraint if exists plan_assignments_minutes_check;
alter table public.plan_assignments add constraint plan_assignments_minutes_check check (minutes is null or minutes between 10 and 300);

create or replace function private.fill_program_days() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.days is null then
    select nullif(a.training_days, '{}')::smallint[] into new.days from public.athletes a where a.id = new.athlete_id;
  end if;
  if not exists (select 1 from public.athletes a where a.id = new.athlete_id and a.user_id = new.assigned_by) then
    new.minutes := null;
  elsif new.minutes is null then
    select a.session_minutes into new.minutes from public.athletes a where a.id = new.athlete_id;
  end if;
  return new;
end $$;
revoke all on function private.fill_program_days() from public, anon, authenticated;

create or replace function private.session_minutes_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.session_minutes is distinct from old.session_minutes then
    update public.plan_assignments set minutes = new.session_minutes where athlete_id = new.id and status = 'active' and assigned_by = new.user_id;
  end if;
  return new;
end $$;
revoke all on function private.session_minutes_changed() from public, anon, authenticated;
drop trigger if exists session_minutes_changed on public.athletes;
create trigger session_minutes_changed after update of session_minutes on public.athletes for each row execute function private.session_minutes_changed();
