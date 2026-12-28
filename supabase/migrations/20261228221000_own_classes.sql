-- A class somebody builds themselves is kept next to the workouts they build (own_workouts), as kind 'les'.
alter table public.own_workouts drop constraint own_workouts_kind_check, add constraint own_workouts_kind_check check (kind in ('pt', 'duo', 'groep', 'les'));
