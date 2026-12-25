-- The weekdays a program is trained on. Filled from the days the client chose in their profile, whoever starts the
-- program; when those days change, the running programs follow. The dates themselves are worked out in the app (schedule.ts).
alter table public.plan_assignments add column if not exists days smallint[];
alter table public.plan_assignments drop constraint if exists plan_assignments_days_check;
alter table public.plan_assignments add constraint plan_assignments_days_check check (days is null or (days <@ array[1,2,3,4,5,6,7]::smallint[] and cardinality(days) between 1 and 7));

create or replace function private.fill_program_days() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.days is null then
    select nullif(a.training_days, '{}')::smallint[] into new.days from public.athletes a where a.id = new.athlete_id;
  end if;
  return new;
end $$;
revoke all on function private.fill_program_days() from public, anon, authenticated;
drop trigger if exists fill_program_days on public.plan_assignments;
create trigger fill_program_days before insert on public.plan_assignments for each row execute function private.fill_program_days();

create or replace function private.training_days_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.training_days is distinct from old.training_days and cardinality(new.training_days) > 0 then
    update public.plan_assignments set days = new.training_days::smallint[] where athlete_id = new.id and status = 'active';
  end if;
  return new;
end $$;
revoke all on function private.training_days_changed() from public, anon, authenticated;
drop trigger if exists training_days_changed on public.athletes;
create trigger training_days_changed after update of training_days on public.athletes for each row execute function private.training_days_changed();

update public.plan_assignments p set days = a.training_days::smallint[]
from public.athletes a where a.id = p.athlete_id and p.days is null and cardinality(a.training_days) > 0;
