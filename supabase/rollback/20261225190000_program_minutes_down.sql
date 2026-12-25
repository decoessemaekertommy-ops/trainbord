drop trigger if exists session_minutes_changed on public.athletes;
drop function if exists private.session_minutes_changed();
create or replace function private.fill_program_days() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.days is null then
    select nullif(a.training_days, '{}')::smallint[] into new.days from public.athletes a where a.id = new.athlete_id;
  end if;
  return new;
end $$;
revoke all on function private.fill_program_days() from public, anon, authenticated;
alter table public.plan_assignments drop column if exists minutes;
