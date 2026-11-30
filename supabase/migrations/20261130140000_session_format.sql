-- How a session is given: personal training, duo, group or a jumpless class.
-- Duo and group sessions are one workout row per participant, linked by group_id.
alter table public.workouts add column format text not null default 'pt'
  check (format in ('pt', 'duo', 'group', 'jumpless'));
