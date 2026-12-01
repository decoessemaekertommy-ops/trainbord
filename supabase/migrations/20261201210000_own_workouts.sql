-- Workouts a coach builds by hand in the generator ("Build your own workout"), saved in their account.
create table public.own_workouts (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 80),
  kind        text not null default 'pt' check (kind in ('pt', 'duo', 'groep')),
  minutes     smallint check (minutes between 0 and 600),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.own_workouts (owner_id, updated_at desc);
alter table public.own_workouts enable row level security;
create policy ow_own on public.own_workouts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create or replace function private.touch_updated() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger own_workouts_touch before update on public.own_workouts for each row execute function private.touch_updated();
