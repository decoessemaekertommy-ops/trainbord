-- Training max (1RM) per athlete and exercise, entered by the athlete or their coach.
-- Programs with % of 1RM targets work their weights out from this; without it the best
-- estimated 1RM from logged sets (personal_records) is used.

create table public.training_maxes (
  id             uuid primary key default gen_random_uuid(),
  athlete_id     uuid not null references public.athletes(id) on delete cascade,
  exercise_name  text not null check (char_length(exercise_name) between 1 and 120),
  exercise_key   text generated always as (lower(btrim(exercise_name))) stored,
  kg             numeric(6,2) not null check (kg > 0 and kg <= 1000),
  updated_by     uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at     timestamptz not null default now(),
  unique (athlete_id, exercise_key)
);

alter table public.training_maxes enable row level security;
revoke all on public.training_maxes from anon;

create policy tm_select on public.training_maxes for select to authenticated using (private.can_see_athlete(athlete_id));
create policy tm_write on public.training_maxes for all to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id))
  with check (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

create trigger touch before update on public.training_maxes for each row execute function private.touch_updated_at();
