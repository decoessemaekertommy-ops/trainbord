-- Intake and follow-up reviews that the coach fills in about a client, and sessions planned for them.

-- a planned session can be an intake or a review instead of a training
alter table public.workouts add column purpose text check (purpose in ('intake', 'review'));

create table public.coach_assessments (
  id          uuid primary key default gen_random_uuid(),
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  coach_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('intake', 'review')),
  held_on     date not null default current_date,
  workout_id  uuid references public.workouts(id) on delete set null,
  answers     jsonb not null default '{}' check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 60000),
  next_review date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index coach_assessments_athlete on public.coach_assessments (athlete_id, held_on desc);
create index coach_assessments_coach on public.coach_assessments (coach_id, next_review);
create unique index coach_assessments_workout on public.coach_assessments (workout_id) where workout_id is not null;

alter table public.coach_assessments enable row level security;
-- the coach's working notes about a client: only that coach reads and writes them
create policy ca_all on public.coach_assessments for all to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id))
  with check (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id));
grant select, insert, update, delete on public.coach_assessments to authenticated;

create trigger coach_assessments_touch before update on public.coach_assessments for each row execute function public.touch_updated_at();
