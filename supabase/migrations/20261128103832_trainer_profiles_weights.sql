alter table public.trainer_profiles add column if not exists weights jsonb not null default '{}'::jsonb;
alter table public.trainer_profiles add constraint trainer_profiles_weights_size check (pg_column_size(weights) < 20000);
