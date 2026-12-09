-- How a session went, from the athlete: session RPE already exists (workouts.rpe); this adds how they felt (1-5)
-- and pain (where, 0-10). The coach sees it on the session and in "Needs attention". It is a signal to talk, not a diagnosis.
alter table public.workouts
  add column if not exists feeling smallint check (feeling between 1 and 5),
  add column if not exists pain_area text not null default '' check (char_length(pain_area) <= 60),
  add column if not exists pain_level smallint check (pain_level between 0 and 10);
-- pain without a place, or a place without pain, makes no sense
alter table public.workouts drop constraint if exists workouts_pain_check;
alter table public.workouts add constraint workouts_pain_check check ((coalesce(pain_level, 0) = 0) = (pain_area = ''));
