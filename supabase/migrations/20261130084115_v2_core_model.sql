-- =====================================================================
-- Trainbord v2 — core data model
-- One platform. Every athlete. Every coach.
--
-- Principles
--  * Every person who trains is an ATHLETE (public.athletes). An athlete
--    either has an account (user_id) or is a placeholder created by a
--    coach for a client without an account. Placeholders are merged into
--    the real account when the client accepts an invite.
--  * Coaching is a many-to-many relationship (public.coach_athletes).
--    Athletes can train without a coach and can have several coaches.
--  * All training data hangs on athletes.id, never on the coach.
--  * Strength, running and hybrid live in one model: a workout has
--    exercises, exercises have sets (reps/load/time/distance), runs add
--    run_metrics.
--  * The legacy tables (clients, sessions, programs, templates, …) stay
--    untouched so the current app keeps working until cut-over.
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.unit_system       as enum ('metric', 'imperial');
create type public.workout_kind      as enum ('strength', 'run', 'hybrid', 'conditioning', 'mobility', 'other');
create type public.workout_status    as enum ('planned', 'in_progress', 'completed', 'skipped');
create type public.coach_link_status as enum ('invited', 'active', 'paused', 'ended');
create type public.set_kind          as enum ('warmup', 'working', 'drop', 'failure', 'amrap');
create type public.tracking_type     as enum ('weight_reps', 'reps', 'time', 'distance', 'distance_time', 'weight_time', 'weight_distance');

create or replace function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  first_name   text not null default '' check (char_length(first_name) <= 60),
  last_name    text not null default '' check (char_length(last_name) <= 60),
  avatar_path  text check (avatar_path is null or char_length(avatar_path) <= 300),
  locale       text not null default 'en' check (locale in ('en', 'nl', 'fr', 'de', 'es')),
  units        public.unit_system not null default 'metric',
  timezone     text not null default 'Europe/Brussels' check (char_length(timezone) <= 64),
  is_coach     boolean not null default false,
  onboarded_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.coach_profiles (
  user_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  business     text not null default '' check (char_length(business) <= 100),
  bio          text not null default '' check (char_length(bio) <= 2000),
  phone        text not null default '' check (char_length(phone) <= 30),
  vat          text not null default '' check (char_length(vat) <= 20),
  city         text not null default '' check (char_length(city) <= 60),
  country      text not null default '' check (char_length(country) <= 2),
  specialties  text[] not null default '{}',
  equipment    jsonb not null default '{}'::jsonb check (pg_column_size(equipment) < 20000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.athletes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users(id) on delete cascade,
  created_by  uuid references auth.users(id) on delete set null,
  first_name  text not null check (char_length(first_name) between 1 and 60),
  last_name   text not null default '' check (char_length(last_name) <= 60),
  email       text not null default '' check (email = '' or email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  phone       text not null default '' check (char_length(phone) <= 30),
  birth_date  date check (birth_date is null or birth_date between '1900-01-01' and current_date),
  sex         text not null default '' check (sex in ('', 'male', 'female', 'other')),
  height_cm   numeric(5,1) check (height_cm is null or height_cm between 50 and 260),
  photo_path  text check (photo_path is null or char_length(photo_path) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.athletes (created_by) where user_id is null;

create table public.coach_athletes (
  id           uuid primary key default gen_random_uuid(),
  coach_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  athlete_id   uuid not null references public.athletes(id) on delete cascade,
  status       public.coach_link_status not null default 'active',
  goals        text[] not null default '{}',
  tags         text[] not null default '{}',
  -- set by the ATHLETE: may this coach also see training the athlete logs on their own?
  shares_independent_training boolean not null default true,
  started_on   date not null default current_date,
  ended_at     timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (coach_id, athlete_id)
);
create index on public.coach_athletes (athlete_id);

-- private notes: only the coach sees them
create table public.coach_notes (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 4000),
  pinned      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.coach_notes (coach_id, athlete_id);

create table public.coach_invites (
  id              uuid primary key default gen_random_uuid(),
  coach_athlete_id uuid not null references public.coach_athletes(id) on delete cascade,
  coach_id        uuid not null references auth.users(id) on delete cascade,
  token_hash      text not null unique,
  email           text not null default '',
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '14 days',
  used_at         timestamptz,
  used_by         uuid references auth.users(id) on delete set null
);
create index on public.coach_invites (coach_athlete_id);

-- ---------------------------------------------------------------------
-- Exercise library (owner_id null = global Trainbord library)
-- ---------------------------------------------------------------------
create table public.exercises (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid references auth.users(id) on delete cascade,
  slug              text check (slug is null or slug ~ '^[a-z0-9-]{1,120}$'),
  name              text not null check (char_length(name) between 1 and 120),
  names             jsonb not null default '{}'::jsonb check (jsonb_typeof(names) = 'object'),
  category          text not null default 'other' check (char_length(category) <= 40),
  modality          text not null default 'strength' check (modality in ('strength', 'cardio', 'mobility', 'plyometric', 'conditioning')),
  tracking          public.tracking_type not null default 'weight_reps',
  equipment         text[] not null default '{}',
  primary_muscles   text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  is_unilateral     boolean not null default false,
  instructions      jsonb not null default '{}'::jsonb check (pg_column_size(instructions) < 40000),
  media             jsonb not null default '{}'::jsonb check (pg_column_size(media) < 10000),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create unique index exercises_global_slug on public.exercises (slug) where owner_id is null;
create unique index exercises_owner_name on public.exercises (owner_id, lower(name)) where owner_id is not null;
create index exercises_lower_name on public.exercises (lower(name));

-- ---------------------------------------------------------------------
-- Plans (programs) and workout templates
-- ---------------------------------------------------------------------
create table public.plans (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 120),
  description     text not null default '' check (char_length(description) <= 2000),
  kind            public.workout_kind not null default 'strength',
  duration_weeks  int check (duration_weeks is null or duration_weeks between 1 and 104),
  archived_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.plans (owner_id);

-- a workout template; plan_id null = standalone template
create table public.plan_workouts (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id      uuid references public.plans(id) on delete cascade,
  week         int check (week is null or week between 1 and 104),
  day          int check (day is null or day between 1 and 7),
  position     int not null default 0,
  title        text not null check (char_length(title) between 1 and 120),
  kind         public.workout_kind not null default 'strength',
  notes        text not null default '' check (char_length(notes) <= 2000),
  est_minutes  int check (est_minutes is null or est_minutes between 1 and 600),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.plan_workouts (plan_id, week, day, position);
create index on public.plan_workouts (owner_id);

create table public.plan_items (
  id               uuid primary key default gen_random_uuid(),
  plan_workout_id  uuid not null references public.plan_workouts(id) on delete cascade,
  position         int not null default 0,
  exercise_id      uuid references public.exercises(id) on delete set null,
  exercise_name    text not null check (char_length(exercise_name) between 1 and 120),
  group_label      text check (group_label is null or char_length(group_label) <= 8),
  sets             int check (sets is null or sets between 1 and 30),
  reps_min         int check (reps_min is null or reps_min between 0 and 1000),
  reps_max         int check (reps_max is null or reps_max between 0 and 1000),
  load_kg          numeric(6,2) check (load_kg is null or load_kg between 0 and 1000),
  load_pct_1rm     numeric(5,2) check (load_pct_1rm is null or load_pct_1rm between 0 and 120),
  rpe              numeric(3,1) check (rpe is null or rpe between 1 and 10),
  rest_s           int check (rest_s is null or rest_s between 0 and 3600),
  duration_s       int check (duration_s is null or duration_s between 0 and 86400),
  distance_m       numeric(9,1) check (distance_m is null or distance_m between 0 and 1000000),
  pace_s_per_km    int check (pace_s_per_km is null or pace_s_per_km between 60 and 3600),
  notes            text not null default '' check (char_length(notes) <= 1000),
  check (reps_min is null or reps_max is null or reps_max >= reps_min)
);
create index on public.plan_items (plan_workout_id, position);

create table public.plan_assignments (
  id           uuid primary key default gen_random_uuid(),
  plan_id      uuid not null references public.plans(id) on delete cascade,
  athlete_id   uuid not null references public.athletes(id) on delete cascade,
  assigned_by  uuid default auth.uid() references auth.users(id) on delete set null,
  start_date   date not null default current_date,
  status       text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.plan_assignments (athlete_id, status);
create index on public.plan_assignments (plan_id);

-- ---------------------------------------------------------------------
-- Performed / scheduled training
-- ---------------------------------------------------------------------
create table public.workouts (
  id               uuid primary key default gen_random_uuid(),
  athlete_id       uuid not null references public.athletes(id) on delete cascade,
  coach_id         uuid references auth.users(id) on delete set null,     -- null = independent training
  created_by       uuid default auth.uid() references auth.users(id) on delete set null,
  plan_workout_id  uuid references public.plan_workouts(id) on delete set null,
  assignment_id    uuid references public.plan_assignments(id) on delete set null,
  group_id         uuid,                                                   -- duo / group session
  kind             public.workout_kind not null default 'strength',
  title            text not null default 'Workout' check (char_length(title) between 1 and 140),
  status           public.workout_status not null default 'planned',
  scheduled_at     timestamptz,
  started_at       timestamptz,
  ended_at         timestamptz,
  paused_s         int not null default 0 check (paused_s >= 0),
  rpe              numeric(3,1) check (rpe is null or rpe between 1 and 10),
  notes            text not null default '' check (char_length(notes) <= 4000),
  coach_feedback   text not null default '' check (char_length(coach_feedback) <= 4000),
  source           text not null default 'manual' check (source in ('manual', 'coach', 'generator', 'strava', 'garmin', 'apple_health', 'health_connect', 'import', 'legacy')),
  external_id      text check (external_id is null or char_length(external_id) <= 200),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ended_at is null or started_at is null or ended_at >= started_at),
  check (status not in ('in_progress', 'completed') or started_at is not null)
);
create index on public.workouts (athlete_id, coalesce(started_at, scheduled_at) desc);
create index on public.workouts (coach_id, scheduled_at) where coach_id is not null;
create index on public.workouts (group_id) where group_id is not null;
create unique index workouts_external on public.workouts (athlete_id, source, external_id) where external_id is not null;

create table public.workout_exercises (
  id             uuid primary key default gen_random_uuid(),
  workout_id     uuid not null references public.workouts(id) on delete cascade,
  position       int not null default 0,
  exercise_id    uuid references public.exercises(id) on delete set null,
  exercise_name  text not null check (char_length(exercise_name) between 1 and 120),
  group_label    text check (group_label is null or char_length(group_label) <= 8),
  target         jsonb not null default '{}'::jsonb check (jsonb_typeof(target) = 'object' and pg_column_size(target) < 4000),
  notes          text not null default '' check (char_length(notes) <= 1000)
);
create index on public.workout_exercises (workout_id, position);
create index on public.workout_exercises (exercise_id);

create table public.workout_sets (
  id                   uuid primary key default gen_random_uuid(),
  workout_exercise_id  uuid not null references public.workout_exercises(id) on delete cascade,
  workout_id           uuid not null references public.workouts(id) on delete cascade,
  position             int not null default 0,
  kind                 public.set_kind not null default 'working',
  reps                 int check (reps is null or reps between 0 and 1000),
  load_kg              numeric(6,2) check (load_kg is null or load_kg between 0 and 1000),
  rpe                  numeric(3,1) check (rpe is null or rpe between 1 and 10),
  rir                  int check (rir is null or rir between 0 and 10),
  duration_s           int check (duration_s is null or duration_s between 0 and 86400),
  distance_m           numeric(9,1) check (distance_m is null or distance_m between 0 and 1000000),
  completed            boolean not null default false,
  completed_at         timestamptz,
  -- estimated 1RM (Epley, same formula as the legacy app), only for 1–15 reps
  e1rm_kg              numeric(7,2) generated always as (
                         case when load_kg > 0 and reps between 1 and 15 and kind <> 'warmup'
                              then case when reps = 1 then load_kg else round(load_kg * (1 + reps / 30.0), 2) end
                         end) stored
);
create index on public.workout_sets (workout_exercise_id, position);
create index on public.workout_sets (workout_id);

create table public.run_metrics (
  workout_id        uuid primary key references public.workouts(id) on delete cascade,
  distance_m        numeric(9,1) not null check (distance_m between 0 and 1000000),
  moving_time_s     int not null check (moving_time_s between 0 and 604800),
  elapsed_time_s    int check (elapsed_time_s is null or elapsed_time_s between 0 and 604800),
  avg_pace_s_per_km numeric(7,1) generated always as (
                      case when distance_m >= 10 then round(moving_time_s / (distance_m / 1000.0), 1) end) stored,
  avg_hr            smallint check (avg_hr is null or avg_hr between 25 and 250),
  max_hr            smallint check (max_hr is null or max_hr between 25 and 250),
  elevation_gain_m  numeric(7,1) check (elevation_gain_m is null or elevation_gain_m between 0 and 20000),
  avg_cadence       smallint check (avg_cadence is null or avg_cadence between 0 and 300),
  calories          int check (calories is null or calories between 0 and 30000),
  splits            jsonb not null default '[]'::jsonb check (jsonb_typeof(splits) = 'array' and pg_column_size(splits) < 60000),
  route_polyline    text check (route_polyline is null or char_length(route_polyline) <= 200000),
  device            text not null default '' check (char_length(device) <= 80)
);

create table public.personal_records (
  id              uuid primary key default gen_random_uuid(),
  athlete_id      uuid not null references public.athletes(id) on delete cascade,
  exercise_id     uuid references public.exercises(id) on delete set null,
  exercise_name   text not null,
  metric          text not null check (metric in ('e1rm', 'max_load', 'max_reps', 'fastest_time')),
  distance_m      numeric(9,1),            -- for fastest_time: 1000, 5000, 10000, 21097.5, 42195
  value           numeric(10,2) not null,  -- kg, reps or seconds
  workout_id      uuid not null references public.workouts(id) on delete cascade,
  workout_set_id  uuid references public.workout_sets(id) on delete cascade,
  achieved_at     timestamptz not null,
  created_at      timestamptz not null default now()
);
create index on public.personal_records (athlete_id, lower(exercise_name), metric, value desc);
create index on public.personal_records (workout_id);

create table public.body_metrics (
  id             uuid primary key default gen_random_uuid(),
  athlete_id     uuid not null references public.athletes(id) on delete cascade,
  measured_on    date not null default current_date,
  weight_kg      numeric(5,2) check (weight_kg is null or weight_kg between 20 and 400),
  body_fat_pct   numeric(4,1) check (body_fat_pct is null or body_fat_pct between 2 and 75),
  resting_hr     smallint check (resting_hr is null or resting_hr between 25 and 200),
  hrv_ms         smallint check (hrv_ms is null or hrv_ms between 1 and 500),
  sleep_h        numeric(3,1) check (sleep_h is null or sleep_h between 0 and 24),
  extra          jsonb not null default '{}'::jsonb check (jsonb_typeof(extra) = 'object' and pg_column_size(extra) < 4000),
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index on public.body_metrics (athlete_id, measured_on desc);

-- ---------------------------------------------------------------------
-- Coaching: weekly check-ins and messages
-- ---------------------------------------------------------------------
create table public.check_ins (
  id                  uuid primary key default gen_random_uuid(),
  coach_athlete_id    uuid not null references public.coach_athletes(id) on delete cascade,
  athlete_id          uuid not null references public.athletes(id) on delete cascade,
  week_start          date not null check (extract(isodow from week_start) = 1),
  submitted_at        timestamptz,
  sleep_quality       smallint check (sleep_quality between 1 and 5),
  energy              smallint check (energy between 1 and 5),
  stress              smallint check (stress between 1 and 5),
  soreness            smallint check (soreness between 1 and 5),
  motivation          smallint check (motivation between 1 and 5),
  nutrition_adherence smallint check (nutrition_adherence between 1 and 5),
  training_adherence  smallint check (training_adherence between 1 and 5),
  bodyweight_kg       numeric(5,2) check (bodyweight_kg is null or bodyweight_kg between 20 and 400),
  wins                text not null default '' check (char_length(wins) <= 2000),
  struggles           text not null default '' check (char_length(struggles) <= 2000),
  questions           text not null default '' check (char_length(questions) <= 2000),
  answers             jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 10000),
  coach_response      text not null default '' check (char_length(coach_response) <= 4000),
  reviewed_at         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (coach_athlete_id, week_start)
);
create index on public.check_ins (athlete_id, week_start desc);

create table public.messages (
  id                uuid primary key default gen_random_uuid(),
  coach_athlete_id  uuid not null references public.coach_athletes(id) on delete cascade,
  sender_id         uuid default auth.uid() references auth.users(id) on delete set null,
  body              text not null check (char_length(body) between 1 and 4000),
  attachments       jsonb not null default '[]'::jsonb check (jsonb_typeof(attachments) = 'array' and pg_column_size(attachments) < 4000),
  created_at        timestamptz not null default now(),
  read_at           timestamptz
);
create index on public.messages (coach_athlete_id, created_at desc);

-- ---------------------------------------------------------------------
-- Access helpers (private schema: not reachable through the API)
-- ---------------------------------------------------------------------
create or replace function private.my_athlete_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.athletes where user_id = (select auth.uid())
$$;

create or replace function private.is_self(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.athletes a where a.id = p_athlete and a.user_id = (select auth.uid()))
$$;

-- coach with a live (invited/active/paused) relationship
create or replace function private.is_coach_of(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca
                 where ca.athlete_id = p_athlete and ca.coach_id = (select auth.uid())
                   and ca.status in ('invited', 'active', 'paused'))
$$;

create or replace function private.can_see_athlete(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_self(p_athlete) or private.is_coach_of(p_athlete)
$$;

-- may the current user read this workout?
create or replace function private.can_read_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workouts w
    where w.id = p_workout and (
      private.is_self(w.athlete_id)
      or exists (select 1 from public.coach_athletes ca
                 where ca.athlete_id = w.athlete_id and ca.coach_id = (select auth.uid())
                   and ca.status in ('invited', 'active', 'paused')
                   and (w.coach_id = (select auth.uid()) or (w.coach_id is null and ca.shares_independent_training)))))
$$;

-- may the current user change this workout? athlete always, coach only for workouts they run
create or replace function private.can_write_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workouts w
    where w.id = p_workout and (
      private.is_self(w.athlete_id)
      or (w.coach_id = (select auth.uid()) and private.is_coach_of(w.athlete_id))))
$$;

create or replace function private.can_see_plan(p_plan uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.id = p_plan and p.owner_id = (select auth.uid()))
      or exists (select 1 from public.plan_assignments pa
                 where pa.plan_id = p_plan and pa.status = 'active' and private.can_see_athlete(pa.athlete_id))
$$;

create or replace function private.in_link(p_link uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca
                 where ca.id = p_link and ca.status <> 'ended'
                   and (ca.coach_id = (select auth.uid()) or private.is_self(ca.athlete_id)))
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- ---------------------------------------------------------------------
-- Triggers: integrity and bookkeeping
-- ---------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['profiles','coach_profiles','athletes','coach_athletes','coach_notes','exercises',
                           'plans','plan_workouts','plan_assignments','workouts','check_ins'] loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;

-- new account → profile + own athlete record
create or replace function private.on_auth_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare fn text := left(coalesce(nullif(trim(new.raw_user_meta_data->>'first_name'), ''),
                                 nullif(trim(new.raw_user_meta_data->>'name'), ''),
                                 nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Athlete'), 60);
        ln text := left(coalesce(trim(new.raw_user_meta_data->>'last_name'), ''), 60);
begin
  insert into public.profiles (id, first_name, last_name, is_coach)
  values (new.id, fn, ln, coalesce((new.raw_user_meta_data->>'role') = 'coach', false))
  on conflict (id) do nothing;
  insert into public.athletes (user_id, created_by, first_name, last_name, email)
  values (new.id, new.id, fn, ln,
          case when coalesce(new.email, '') ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then new.email else '' end)
  on conflict (user_id) do nothing;
  return new;
end $$;
create trigger trainbord_on_auth_user_created after insert on auth.users
  for each row execute function private.on_auth_user_created();

-- account deleted → also remove the placeholder clients that coach created (no account of their own)
create or replace function private.on_auth_user_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.athletes where created_by = old.id and user_id is null;
  return old;
end $$;
create trigger trainbord_on_auth_user_deleted before delete on auth.users
  for each row execute function private.on_auth_user_deleted();

-- coach_athletes: only the athlete decides about sharing; coaches cannot hijack links
create or replace function private.guard_coach_athlete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;              -- service role / migrations
  if current_setting('trainbord.internal', true) = 'on' then return new; end if;  -- trusted API functions
  new.coach_id := old.coach_id;
  new.athlete_id := old.athlete_id;
  if (select auth.uid()) = old.coach_id then
    new.shares_independent_training := old.shares_independent_training;
    -- only accept_coach_invite activates an invite; an athlete with an account who ended the link cannot be re-activated by the coach
    if new.status = 'active' and old.status = 'invited' then new.status := old.status; end if;
    if old.status = 'ended' and exists (select 1 from public.athletes a where a.id = old.athlete_id and a.user_id is not null) then
      new.status := old.status;
    end if;
  else
    -- the athlete: may only change sharing, or end / pause the coaching
    new.goals := old.goals; new.tags := old.tags; new.started_on := old.started_on;
    if new.status not in ('ended', 'paused') and new.status <> old.status then new.status := old.status; end if;
  end if;
  if new.status = 'ended' and old.status <> 'ended' then new.ended_at := now(); end if;
  return new;
end $$;
create trigger guard before update on public.coach_athletes
  for each row execute function private.guard_coach_athlete();

-- messages: after sending only read_at may change, and only by the recipient
create or replace function private.guard_message() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.body := old.body; new.attachments := old.attachments; new.sender_id := old.sender_id;
  new.coach_athlete_id := old.coach_athlete_id; new.created_at := old.created_at;
  if old.sender_id = (select auth.uid()) then new.read_at := old.read_at; end if;
  return new;
end $$;
create trigger guard before update on public.messages
  for each row execute function private.guard_message();

-- check-ins: the athlete answers, the coach responds
create or replace function private.guard_check_in() returns trigger
language plpgsql security definer set search_path = '' as $$
declare coach uuid;
begin
  if (select auth.uid()) is null then return new; end if;
  select ca.coach_id into coach from public.coach_athletes ca where ca.id = old.coach_athlete_id;
  new.coach_athlete_id := old.coach_athlete_id; new.athlete_id := old.athlete_id; new.week_start := old.week_start;
  if (select auth.uid()) = coach then
    new.sleep_quality := old.sleep_quality; new.energy := old.energy; new.stress := old.stress; new.soreness := old.soreness;
    new.motivation := old.motivation; new.nutrition_adherence := old.nutrition_adherence;
    new.training_adherence := old.training_adherence; new.bodyweight_kg := old.bodyweight_kg; new.wins := old.wins;
    new.struggles := old.struggles; new.questions := old.questions; new.answers := old.answers; new.submitted_at := old.submitted_at;
    if new.coach_response is distinct from old.coach_response and new.reviewed_at is null then new.reviewed_at := now(); end if;
  else
    new.coach_response := old.coach_response; new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end $$;
create trigger guard before update on public.check_ins
  for each row execute function private.guard_check_in();

-- workouts: coach_id must be a coach of the athlete
create or replace function private.check_workout() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.coach_id is not null and not exists (
       select 1 from public.coach_athletes ca
       where ca.coach_id = new.coach_id and ca.athlete_id = new.athlete_id and ca.status <> 'ended') then
    raise exception 'coach_id is not a coach of this athlete';
  end if;
  return new;
end $$;
create trigger check_coach before insert or update of coach_id, athlete_id on public.workouts
  for each row execute function private.check_workout();

-- workout_sets.workout_id always follows its exercise
create or replace function private.set_workout_id() returns trigger
language plpgsql set search_path = '' as $$
begin
  select we.workout_id into new.workout_id from public.workout_exercises we where we.id = new.workout_exercise_id;
  if new.completed and new.completed_at is null then new.completed_at := now(); end if;
  return new;
end $$;
create trigger set_workout before insert or update of workout_exercise_id, completed on public.workout_sets
  for each row execute function private.set_workout_id();

-- personal records, recomputed every time a workout is completed (or re-saved while completed)
create or replace function private.refresh_prs(p_workout uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workouts;
begin
  delete from public.personal_records where workout_id = p_workout;
  select * into w from public.workouts where id = p_workout;
  if not found or w.status <> 'completed' then return; end if;

  insert into public.personal_records (athlete_id, exercise_id, exercise_name, metric, value, workout_id, workout_set_id, achieved_at)
  select w.athlete_id, t.exercise_id, t.exercise_name, t.metric, t.val, w.id, t.sid, coalesce(w.ended_at, w.started_at, now())
  from (
    select distinct on (lower(we.exercise_name), m.metric)
           we.exercise_id, we.exercise_name, s.id as sid, m.metric, m.val
    from public.workout_exercises we
    join public.workout_sets s on s.workout_exercise_id = we.id
    cross join lateral (values ('e1rm', s.e1rm_kg),
                               ('max_load', case when s.reps >= 1 then s.load_kg end),
                               ('max_reps', case when coalesce(s.load_kg, 0) = 0 then s.reps::numeric end)) m(metric, val)
    where we.workout_id = w.id and s.completed and s.kind <> 'warmup' and m.val > 0
    order by lower(we.exercise_name), m.metric, m.val desc, s.position
  ) t
  where t.val > coalesce((select max(p.value) from public.personal_records p
                          where p.athlete_id = w.athlete_id and lower(p.exercise_name) = lower(t.exercise_name)
                            and p.metric = t.metric), 0);

  insert into public.personal_records (athlete_id, exercise_name, metric, distance_m, value, workout_id, achieved_at)
  select w.athlete_id, 'Run', 'fastest_time', b.d, r.moving_time_s, w.id, coalesce(w.ended_at, w.started_at, now())
  from public.run_metrics r
  cross join (values (1000.0), (5000.0), (10000.0), (21097.5), (42195.0)) b(d)
  where r.workout_id = w.id and r.moving_time_s > 0 and abs(r.distance_m - b.d) <= b.d * 0.02
    and r.moving_time_s < coalesce((select min(p.value) from public.personal_records p
                                    where p.athlete_id = w.athlete_id and p.metric = 'fastest_time' and p.distance_m = b.d), 1e9);
end $$;

create or replace function private.on_workout_saved() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'completed' or (tg_op = 'UPDATE' and old.status = 'completed') then
    perform private.refresh_prs(new.id);
  end if;
  return null;
end $$;
create trigger prs after insert or update of status, ended_at on public.workouts
  for each row execute function private.on_workout_saved();

revoke all on all functions in schema private from public, anon;
grant execute on function private.my_athlete_id(), private.is_self(uuid), private.is_coach_of(uuid),
  private.can_see_athlete(uuid), private.can_read_workout(uuid), private.can_write_workout(uuid),
  private.can_see_plan(uuid), private.in_link(uuid) to authenticated;
-- refresh_prs is internal only (called from the trigger)
revoke execute on function private.refresh_prs(uuid) from authenticated;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.coach_profiles    enable row level security;
alter table public.athletes          enable row level security;
alter table public.coach_athletes    enable row level security;
alter table public.coach_notes       enable row level security;
alter table public.coach_invites     enable row level security;
alter table public.exercises         enable row level security;
alter table public.plans             enable row level security;
alter table public.plan_workouts     enable row level security;
alter table public.plan_items        enable row level security;
alter table public.plan_assignments  enable row level security;
alter table public.workouts          enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sets      enable row level security;
alter table public.run_metrics       enable row level security;
alter table public.personal_records  enable row level security;
alter table public.body_metrics      enable row level security;
alter table public.check_ins         enable row level security;
alter table public.messages          enable row level security;

-- profiles: own row; coaches and their athletes see each other's name
create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or exists (select 1 from public.coach_athletes ca join public.athletes a on a.id = ca.athlete_id
             where ca.status <> 'ended'
               and ((ca.coach_id = (select auth.uid()) and a.user_id = profiles.id)
                 or (ca.coach_id = profiles.id and a.user_id = (select auth.uid())))));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy coach_profiles_select on public.coach_profiles for select to authenticated using (
  user_id = (select auth.uid())
  or exists (select 1 from public.coach_athletes ca where ca.coach_id = coach_profiles.user_id
             and ca.status <> 'ended' and private.is_self(ca.athlete_id)));
create policy coach_profiles_insert on public.coach_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy coach_profiles_update on public.coach_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy coach_profiles_delete on public.coach_profiles for delete to authenticated using (user_id = (select auth.uid()));

-- athletes
create policy athletes_select on public.athletes for select to authenticated using (private.can_see_athlete(id));
create policy athletes_insert on public.athletes for insert to authenticated with check (
  user_id is null and created_by = (select auth.uid()));
create policy athletes_update on public.athletes for update to authenticated
  using (user_id = (select auth.uid()) or (user_id is null and private.is_coach_of(id)))
  with check (user_id = (select auth.uid()) or (user_id is null and private.is_coach_of(id)));
create policy athletes_delete on public.athletes for delete to authenticated using (
  user_id is null and created_by = (select auth.uid()));

-- coach_athletes: a coach can only link placeholders they created; real users join through an invite
create policy ca_select on public.coach_athletes for select to authenticated using (
  coach_id = (select auth.uid()) or private.is_self(athlete_id));
create policy ca_insert on public.coach_athletes for insert to authenticated with check (
  coach_id = (select auth.uid())
  and exists (select 1 from public.athletes a where a.id = athlete_id and a.user_id is null and a.created_by = (select auth.uid())));
create policy ca_update on public.coach_athletes for update to authenticated
  using (coach_id = (select auth.uid()) or private.is_self(athlete_id))
  with check (coach_id = (select auth.uid()) or private.is_self(athlete_id));
create policy ca_delete on public.coach_athletes for delete to authenticated using (coach_id = (select auth.uid()));

-- coach_notes: coach only
create policy cn_all on public.coach_notes for all to authenticated
  using (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id))
  with check (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id));

-- coach_invites: coach can see and revoke; creation and acceptance go through functions
create policy ci_select on public.coach_invites for select to authenticated using (coach_id = (select auth.uid()));
create policy ci_delete on public.coach_invites for delete to authenticated using (coach_id = (select auth.uid()));

-- exercises: global library for everyone; custom ones for the owner and the owner's athletes
create policy ex_select on public.exercises for select to authenticated using (
  owner_id is null or owner_id = (select auth.uid())
  or exists (select 1 from public.coach_athletes ca where ca.coach_id = exercises.owner_id
             and ca.status <> 'ended' and private.is_self(ca.athlete_id)));
create policy ex_insert on public.exercises for insert to authenticated with check (owner_id = (select auth.uid()));
create policy ex_update on public.exercises for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy ex_delete on public.exercises for delete to authenticated using (owner_id = (select auth.uid()));

-- plans and templates: owner edits; assigned athletes (and their coaches) read
create policy plans_select on public.plans for select to authenticated using (private.can_see_plan(id));
create policy plans_write  on public.plans for insert to authenticated with check (owner_id = (select auth.uid()));
create policy plans_update on public.plans for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy plans_delete on public.plans for delete to authenticated using (owner_id = (select auth.uid()));

create policy pw_select on public.plan_workouts for select to authenticated using (
  owner_id = (select auth.uid()) or (plan_id is not null and private.can_see_plan(plan_id))
  or exists (select 1 from public.workouts w where w.plan_workout_id = plan_workouts.id and private.can_read_workout(w.id)));
create policy pw_insert on public.plan_workouts for insert to authenticated with check (
  owner_id = (select auth.uid())
  and (plan_id is null or exists (select 1 from public.plans p where p.id = plan_id and p.owner_id = (select auth.uid()))));
create policy pw_update on public.plan_workouts for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy pw_delete on public.plan_workouts for delete to authenticated using (owner_id = (select auth.uid()));

create policy pi_select on public.plan_items for select to authenticated using (
  exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id));   -- inherits pw_select
create policy pi_write on public.plan_items for all to authenticated
  using (exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.plan_workouts pw where pw.id = plan_workout_id and pw.owner_id = (select auth.uid())));

-- assignments: athletes assign plans to themselves; coaches assign their own plans to their athletes
create policy pa_select on public.plan_assignments for select to authenticated using (private.can_see_athlete(athlete_id));
create policy pa_insert on public.plan_assignments for insert to authenticated with check (
  assigned_by = (select auth.uid())
  and exists (select 1 from public.plans p where p.id = plan_id and p.owner_id = (select auth.uid()))
  and private.can_see_athlete(athlete_id));
create policy pa_update on public.plan_assignments for update to authenticated
  using (private.is_self(athlete_id) or (assigned_by = (select auth.uid()) and private.is_coach_of(athlete_id)))
  with check (private.is_self(athlete_id) or (assigned_by = (select auth.uid()) and private.is_coach_of(athlete_id)));
create policy pa_delete on public.plan_assignments for delete to authenticated using (
  private.is_self(athlete_id) or (assigned_by = (select auth.uid()) and private.is_coach_of(athlete_id)));

-- workouts
create policy w_select on public.workouts for select to authenticated using (private.can_read_workout(id));
create policy w_insert on public.workouts for insert to authenticated with check (
  private.is_self(athlete_id)              -- coach_id, if set, is validated by the check_coach trigger
  or (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id)));
create policy w_update on public.workouts for update to authenticated
  using (private.is_self(athlete_id) or (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id)))
  with check (private.is_self(athlete_id) or (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id)));
create policy w_delete on public.workouts for delete to authenticated using (
  private.is_self(athlete_id) or (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id)));

create policy we_select on public.workout_exercises for select to authenticated using (private.can_read_workout(workout_id));
create policy we_write on public.workout_exercises for all to authenticated
  using (private.can_write_workout(workout_id)) with check (private.can_write_workout(workout_id));

create policy ws_select on public.workout_sets for select to authenticated using (private.can_read_workout(workout_id));
create policy ws_write on public.workout_sets for all to authenticated
  using (private.can_write_workout(workout_id))
  with check (exists (select 1 from public.workout_exercises we where we.id = workout_exercise_id and private.can_write_workout(we.workout_id)));

create policy rm_select on public.run_metrics for select to authenticated using (private.can_read_workout(workout_id));
create policy rm_write on public.run_metrics for all to authenticated
  using (private.can_write_workout(workout_id)) with check (private.can_write_workout(workout_id));

-- personal records: read only (written by trigger)
create policy pr_select on public.personal_records for select to authenticated using (private.can_see_athlete(athlete_id));

-- body metrics: athlete and coaches
create policy bm_select on public.body_metrics for select to authenticated using (private.can_see_athlete(athlete_id));
create policy bm_write on public.body_metrics for all to authenticated
  using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));

-- check-ins: athlete fills in the questions, coach writes the response
create policy chk_select on public.check_ins for select to authenticated using (private.in_link(coach_athlete_id));
create policy chk_insert on public.check_ins for insert to authenticated with check (
  private.in_link(coach_athlete_id)
  and exists (select 1 from public.coach_athletes ca where ca.id = coach_athlete_id and ca.athlete_id = check_ins.athlete_id));
create policy chk_update on public.check_ins for update to authenticated
  using (private.in_link(coach_athlete_id)) with check (private.in_link(coach_athlete_id));

-- messages: both sides of an active link
create policy msg_select on public.messages for select to authenticated using (private.in_link(coach_athlete_id));
create policy msg_insert on public.messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and private.in_link(coach_athlete_id));
create policy msg_update on public.messages for update to authenticated   -- mark as read
  using (private.in_link(coach_athlete_id)) with check (private.in_link(coach_athlete_id));

-- no anonymous access to any v2 table
do $$ declare t text; begin
  foreach t in array array['profiles','coach_profiles','athletes','coach_athletes','coach_notes','coach_invites','exercises',
                           'plans','plan_workouts','plan_items','plan_assignments','workouts','workout_exercises',
                           'workout_sets','run_metrics','personal_records','body_metrics','check_ins','messages'] loop
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
revoke insert, update, delete on public.personal_records from authenticated;
revoke insert, update on public.coach_invites from authenticated;
revoke insert, delete on public.profiles from authenticated;

-- ---------------------------------------------------------------------
-- API functions
-- ---------------------------------------------------------------------

-- coach: create a client without an account (placeholder athlete + link) in one step
create or replace function public.create_coached_athlete(
  p_first_name text, p_last_name text default '', p_email text default '', p_goals text[] default '{}'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); aid uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  insert into public.athletes (created_by, first_name, last_name, email)
  values (u, trim(p_first_name), coalesce(trim(p_last_name), ''), coalesce(lower(trim(p_email)), ''))
  returning id into aid;
  insert into public.coach_athletes (coach_id, athlete_id, status, goals) values (u, aid, 'active', coalesce(p_goals, '{}'));
  update public.profiles set is_coach = true where id = u and not is_coach;
  return aid;
end $$;

-- coach: invite link for a client; returns the raw token once, only its hash is stored
create or replace function public.create_coach_invite(p_link uuid, p_email text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if u is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from public.coach_athletes where id = p_link and coach_id = u and status <> 'ended') then
    raise exception 'unknown client';
  end if;
  delete from public.coach_invites where coach_athlete_id = p_link and used_at is null;
  insert into public.coach_invites (coach_athlete_id, coach_id, token_hash, email)
  values (p_link, u, encode(extensions.digest(t, 'sha256'), 'hex'), coalesce(lower(trim(p_email)), ''));
  return t;
end $$;

-- athlete: accept an invite. A coach-created placeholder is merged into the athlete's own record.
create or replace function public.accept_coach_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); i public.coach_invites; l public.coach_athletes; me uuid; ph public.athletes;
begin
  if u is null then raise exception 'not signed in'; end if;
  select * into i from public.coach_invites where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') for update;
  if not found then raise exception 'This invite does not exist (anymore).'; end if;
  if i.used_at is not null and i.used_by is distinct from u then raise exception 'This invite has already been used.'; end if;
  if i.expires_at < now() then raise exception 'This invite has expired. Ask your coach for a new one.'; end if;
  if i.coach_id = u then raise exception 'You cannot accept your own invite.'; end if;

  select * into l from public.coach_athletes where id = i.coach_athlete_id for update;
  select id into me from public.athletes where user_id = u;
  if me is null then raise exception 'athlete profile missing'; end if;
  select * into ph from public.athletes where id = l.athlete_id;

  perform set_config('trainbord.internal', 'on', true);   -- this transaction only
  if l.athlete_id <> me then
    if ph.user_id is not null then raise exception 'This invite belongs to another account.'; end if;
    if exists (select 1 from public.coach_athletes where coach_id = l.coach_id and athlete_id = me and id <> l.id) then
      raise exception 'You are already connected to this coach.';
    end if;
    -- move the link first (workouts are validated against it), then everything recorded for the placeholder
    update public.coach_athletes   set athlete_id = me where id = l.id;
    update public.workouts         set athlete_id = me where athlete_id = ph.id;
    update public.plan_assignments set athlete_id = me where athlete_id = ph.id;
    update public.body_metrics     set athlete_id = me where athlete_id = ph.id;
    update public.personal_records set athlete_id = me where athlete_id = ph.id;
    update public.check_ins        set athlete_id = me where athlete_id = ph.id;
    update public.coach_notes      set athlete_id = me where athlete_id = ph.id;
    update public.athletes a set birth_date = coalesce(a.birth_date, ph.birth_date),
                                 sex        = case when a.sex = '' then ph.sex else a.sex end,
                                 height_cm  = coalesce(a.height_cm, ph.height_cm),
                                 phone      = case when a.phone = '' then ph.phone else a.phone end
      where a.id = me;
    delete from public.athletes where id = ph.id;
  end if;

  update public.coach_athletes set status = 'active', ended_at = null where id = l.id;
  update public.coach_invites set used_at = now(), used_by = u where id = i.id;
  perform set_config('trainbord.internal', 'off', true);
  return l.id;
end $$;

-- athlete: choose whether a coach may see training logged without that coach
create or replace function public.set_coach_sharing(p_link uuid, p_share boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('trainbord.internal', 'on', true);
  update public.coach_athletes ca set shares_independent_training = p_share
  where ca.id = p_link and exists (select 1 from public.athletes a where a.id = ca.athlete_id and a.user_id = auth.uid());
  if not found then raise exception 'unknown coach'; end if;
  perform set_config('trainbord.internal', 'off', true);
end $$;

revoke all on function public.create_coached_athlete(text, text, text, text[]) from public, anon;
revoke all on function public.create_coach_invite(uuid, text) from public, anon;
revoke all on function public.accept_coach_invite(text) from public, anon;
revoke all on function public.set_coach_sharing(uuid, boolean) from public, anon;
grant execute on function public.create_coached_athlete(text, text, text, text[]) to authenticated;
grant execute on function public.create_coach_invite(uuid, text) to authenticated;
grant execute on function public.accept_coach_invite(text) to authenticated;
grant execute on function public.set_coach_sharing(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Read model: one row per performed set, for progression charts
-- ---------------------------------------------------------------------
create view public.exercise_history with (security_invoker = true) as
select w.athlete_id, w.id as workout_id, coalesce(w.started_at, w.scheduled_at) as performed_at,
       we.exercise_id, we.exercise_name, s.id as set_id, s.position as set_position, s.kind,
       s.reps, s.load_kg, s.rpe, s.duration_s, s.distance_m, s.e1rm_kg,
       coalesce(s.reps, 0) * coalesce(s.load_kg, 0) as volume_kg
from public.workout_sets s
join public.workout_exercises we on we.id = s.workout_exercise_id
join public.workouts w on w.id = s.workout_id
where s.completed and w.status = 'completed';
revoke all on public.exercise_history from anon;

-- ---------------------------------------------------------------------
-- Existing accounts: give them a profile and an athlete record
-- ---------------------------------------------------------------------
insert into public.profiles (id, first_name, last_name, is_coach)
select u.id,
       left(coalesce(nullif(trim(tp.first_name), ''), nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Athlete'), 60),
       left(coalesce(tp.last_name, ''), 60),
       tp.trainer_id is not null
from auth.users u
left join public.trainer_profiles tp on tp.trainer_id = u.id
on conflict (id) do nothing;

insert into public.athletes (user_id, created_by, first_name, last_name)
select p.id, p.id, coalesce(nullif(p.first_name, ''), 'Athlete'), p.last_name from public.profiles p
on conflict (user_id) do nothing;

-- realtime for the apps
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.workouts, public.workout_sets, public.messages,
      public.check_ins, public.coach_athletes;
  end if;
end $$;
