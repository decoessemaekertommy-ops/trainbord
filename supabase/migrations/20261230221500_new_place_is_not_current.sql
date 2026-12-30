-- A place that was just added is not where somebody trains now; that changes when they choose it.
alter table public.training_places alter column used_at set default '2000-01-01 00:00+00';
