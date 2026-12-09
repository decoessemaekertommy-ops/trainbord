-- Test results: sprint, jumps, agility, Hyrox simulations, run times. Filled in on the test exercise of a session
-- or by hand on the progress page; the athlete and their coach both may (the coach measures in a PT session).
-- The value is in the test's unit: seconds for times, centimetres for jumps, metres, reps.
create table public.test_results (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  test        text not null check (test ~ '^[a-z0-9_]{2,40}$'),
  value       numeric(9,2) not null check (value > 0 and value < 100000),
  measured_on date not null default current_date,
  workout_id  uuid references public.workouts(id) on delete set null,
  note        text not null default '' check (char_length(note) <= 300),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index on public.test_results (athlete_id, test, measured_on);
create index on public.test_results (workout_id) where workout_id is not null;
create index on public.test_results (created_by);
alter table public.test_results enable row level security;
create policy tr_select on public.test_results for select to authenticated using (private.can_see_athlete(athlete_id));
create policy tr_insert on public.test_results for insert to authenticated with check (private.can_see_athlete(athlete_id));
create policy tr_update on public.test_results for update to authenticated
  using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
create policy tr_delete on public.test_results for delete to authenticated using (private.can_see_athlete(athlete_id));
grant select, insert, update, delete on public.test_results to authenticated;
-- a result on a session belongs to that session's athlete
create or replace function private.test_result_workout() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.workout_id is not null and not exists (select 1 from public.workouts w where w.id = new.workout_id and w.athlete_id = new.athlete_id) then
    raise exception 'This session belongs to another athlete';
  end if;
  return new;
end $$;
create trigger test_result_workout before insert or update of workout_id, athlete_id on public.test_results for each row execute function private.test_result_workout();
