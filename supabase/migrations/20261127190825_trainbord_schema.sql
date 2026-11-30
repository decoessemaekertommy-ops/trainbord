-- Trainbord: elke rij hoort bij één trainer (auth.users). RLS: een trainer ziet en wijzigt alleen eigen rijen.
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  workouts jsonb not null default '[]'::jsonb check (jsonb_typeof(workouts) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name text not null check (char_length(last_name) between 1 and 60),
  email text not null default '' check (email = '' or email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  phone text not null default '' check (phone = '' or phone ~ '^\+?[0-9 ()/.-]{6,20}$'),
  birth_date date check (birth_date is null or birth_date between '1900-01-01' and current_date),
  start_date date not null default current_date,
  goals text[] not null default '{}',
  photo text not null default '' check (photo = '' or (photo like 'data:image/%' and char_length(photo) < 200000)),
  status text not null default 'actief' check (status in ('actief','archief')),
  program_id uuid references public.programs(id) on delete set null,
  template_ids uuid[] not null default '{}',
  notes jsonb not null default '[]'::jsonb check (jsonb_typeof(notes) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.custom_exercises (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null default 'tot',
  unique (trainer_id, name)
);
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null check (status in ('planned','live','done')),
  name text not null default 'Training' check (char_length(name) <= 140),
  client_ids uuid[] not null check (cardinality(client_ids) between 1 and 2),
  program_id uuid,
  workout_index int,
  template_id uuid,
  planned_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  paused_ms bigint not null default 0,
  pause_at timestamptz,
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'planned' or planned_at is not null),
  check (status = 'planned' or started_at is not null)
);
-- Genormaliseerde resultaten: één rij per afgewerkte set per klant, automatisch bijgehouden uit afgewerkte sessies
create table public.set_logs (
  id bigint generated always as identity primary key,
  trainer_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  performed_at timestamptz not null,
  exercise_pos int not null,
  exercise_name text not null,
  set_no int not null,
  kg numeric(6,2) not null check (kg between 0 and 500),
  reps int not null check (reps between 1 and 100),
  rpe numeric(3,1) check (rpe is null or rpe between 1 and 10),
  unique (session_id, client_id, exercise_pos, set_no)
);
create table public.saved_workouts (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  mode text not null,
  minutes int,
  options jsonb not null default '{}'::jsonb,
  people jsonb not null default '[]'::jsonb,
  injall boolean not null default false,
  snapshot text not null check (char_length(snapshot) < 400000),
  saved_at timestamptz not null default now()
);
create index on public.clients (trainer_id);
create index on public.programs (trainer_id);
create index on public.templates (trainer_id);
create index on public.custom_exercises (trainer_id);
create index on public.sessions (trainer_id, started_at desc);
create index on public.sessions using gin (client_ids);
create index on public.set_logs (trainer_id, client_id, exercise_name, performed_at);
create index on public.set_logs (session_id);
create index on public.saved_workouts (trainer_id);
create index on public.clients (program_id);

-- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger t_clients_touch before update on public.clients for each row execute function public.touch_updated_at();
create trigger t_programs_touch before update on public.programs for each row execute function public.touch_updated_at();
create trigger t_templates_touch before update on public.templates for each row execute function public.touch_updated_at();
create trigger t_sessions_touch before update on public.sessions for each row execute function public.touch_updated_at();

-- klant-ids in een sessie moeten van dezelfde trainer zijn
create or replace function public.check_session_clients() returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.client_ids) c where not exists (select 1 from public.clients k where k.id = c and k.trainer_id = new.trainer_id)) then
    raise exception 'Onbekende klant in sessie';
  end if;
  return new;
end $$;
create trigger t_sessions_clients before insert or update of client_ids on public.sessions for each row execute function public.check_session_clients();

-- set_logs opnieuw opbouwen telkens een sessie (afgewerkt) wordt opgeslagen
create or replace function public.sync_set_logs() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from public.set_logs where session_id = new.id;
  if new.status = 'done' then
    insert into public.set_logs (trainer_id, session_id, client_id, performed_at, exercise_pos, exercise_name, set_no, kg, reps, rpe)
    select new.trainer_id, new.id, c.cid, coalesce(new.started_at, now()), e.pos - 1, left(e.ex->>'n', 120), s.no,
           least(500, greatest(0, coalesce(nullif(s.st->>'kg','')::numeric, 0))),
           (s.st->>'reps')::int,
           case when nullif(s.st->>'rpe','') is null then null else least(10, greatest(1, (s.st->>'rpe')::numeric)) end
    from jsonb_array_elements(new.exercises) with ordinality e(ex, pos)
    cross join unnest(new.client_ids) c(cid)
    cross join lateral jsonb_array_elements(coalesce(e.ex->'log'->(c.cid::text), '[]'::jsonb)) with ordinality s(st, no)
    where (s.st->>'ok')::boolean is true
      and (s.st->>'reps') ~ '^\d+$' and (s.st->>'reps')::int between 1 and 100
      and exists (select 1 from public.clients k where k.id = c.cid);
  end if;
  return new;
end $$;
create trigger t_sessions_logs after insert or update on public.sessions for each row execute function public.sync_set_logs();

-- RLS
alter table public.programs enable row level security;
alter table public.templates enable row level security;
alter table public.clients enable row level security;
alter table public.custom_exercises enable row level security;
alter table public.sessions enable row level security;
alter table public.set_logs enable row level security;
alter table public.saved_workouts enable row level security;
do $$ declare t text; begin
  foreach t in array array['programs','templates','clients','custom_exercises','sessions','saved_workouts'] loop
    execute format('create policy "eigen rijen lezen" on public.%I for select to authenticated using ((select auth.uid()) = trainer_id)', t);
    execute format('create policy "eigen rijen toevoegen" on public.%I for insert to authenticated with check ((select auth.uid()) = trainer_id)', t);
    execute format('create policy "eigen rijen wijzigen" on public.%I for update to authenticated using ((select auth.uid()) = trainer_id) with check ((select auth.uid()) = trainer_id)', t);
    execute format('create policy "eigen rijen verwijderen" on public.%I for delete to authenticated using ((select auth.uid()) = trainer_id)', t);
  end loop;
end $$;
create policy "eigen resultaten lezen" on public.set_logs for select to authenticated using ((select auth.uid()) = trainer_id);
revoke all on public.set_logs from anon;
grant select on public.set_logs to authenticated;
revoke insert, update, delete on public.set_logs from authenticated;

-- realtime voor andere toestellen
alter publication supabase_realtime add table public.clients, public.programs, public.templates, public.custom_exercises, public.sessions, public.saved_workouts;
