-- Daily recovery check: how the athlete slept and feels today. One row per athlete per day.
-- The athlete writes their own; their coach can read it. The home screen turns it into advice for the day.
create table public.readiness (
  id            uuid primary key default gen_random_uuid(),
  athlete_id    uuid not null references public.athletes(id) on delete cascade,
  day           date not null,
  sleep_hours   numeric(3,1) check (sleep_hours is null or sleep_hours between 0 and 16),
  sleep_quality smallint check (sleep_quality between 1 and 5),
  energy        smallint check (energy between 1 and 5),
  soreness      smallint check (soreness between 1 and 5),
  stress        smallint check (stress between 1 and 5),
  note          text not null default '' check (char_length(note) <= 500),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (athlete_id, day)
);
create index on public.readiness (athlete_id, day desc);
alter table public.readiness enable row level security;

create policy rd_select on public.readiness for select to authenticated
  using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));
create policy rd_insert on public.readiness for insert to authenticated with check (private.is_self(athlete_id));
create policy rd_update on public.readiness for update to authenticated
  using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy rd_delete on public.readiness for delete to authenticated using (private.is_self(athlete_id));
grant select, insert, update, delete on public.readiness to authenticated;

create trigger touch before update on public.readiness for each row execute function private.touch_updated_at();
