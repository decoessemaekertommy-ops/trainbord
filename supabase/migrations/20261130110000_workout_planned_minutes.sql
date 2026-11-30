-- Planned length of a session, set by the coach in the calendar (default one hour).
alter table public.workouts add column if not exists planned_minutes int not null default 60
  check (planned_minutes between 5 and 600);
