-- Athletes (and coaches) can skip an exercise during a workout; it stays visible as skipped.
alter table public.workout_exercises add column skipped boolean not null default false;
