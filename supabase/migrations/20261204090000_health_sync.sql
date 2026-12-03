-- Apple Health / Health Connect, read by the Trainbord phone app. The app sends a summary per day (sleep, resting
-- heart rate, HRV, steps, active kcal) and the workouts the watch recorded. A workout on a day with a planned
-- session of the same kind ticks that session off; otherwise it becomes the athlete's own training.
-- The athlete writes only through import_health(); the athlete and their coach read.

create table public.health_daily (
  athlete_id     uuid not null references public.athletes(id) on delete cascade,
  day            date not null,
  provider       text not null check (provider in ('apple_health', 'health_connect')),
  sleep_minutes  int check (sleep_minutes between 0 and 1440),
  resting_hr     int check (resting_hr between 20 and 150),
  hrv_ms         int check (hrv_ms between 1 and 400),
  steps          int check (steps between 0 and 200000),
  active_kcal    int check (active_kcal between 0 and 20000),
  updated_at     timestamptz not null default now(),
  primary key (athlete_id, day)
);
alter table public.health_daily enable row level security;
create policy hd_select on public.health_daily for select to authenticated using (private.can_see_athlete(athlete_id));

create table public.health_workouts (
  id            uuid primary key default gen_random_uuid(),
  athlete_id    uuid not null references public.athletes(id) on delete cascade,
  provider      text not null check (provider in ('apple_health', 'health_connect')),
  external_id   text not null check (char_length(external_id) between 1 and 200),
  workout_id    uuid references public.workouts(id) on delete set null,
  sport         text not null check (char_length(sport) <= 60),
  source_name   text not null default '' check (char_length(source_name) <= 120),
  started_at    timestamptz not null,
  ended_at      timestamptz not null check (ended_at >= started_at),
  distance_m    int check (distance_m between 0 and 1000000),
  kcal          int check (kcal between 0 and 20000),
  avg_hr        int check (avg_hr between 30 and 250),
  max_hr        int check (max_hr between 30 and 250),
  matched       boolean not null default false,          -- true: ticked off a planned session
  created_at    timestamptz not null default now(),
  unique (athlete_id, provider, external_id)
);
create index on public.health_workouts (athlete_id, started_at desc);
create index on public.health_workouts (workout_id) where workout_id is not null;
alter table public.health_workouts enable row level security;
create policy hw_select on public.health_workouts for select to authenticated using (private.can_see_athlete(athlete_id));

-- which Trainbord kind a watch sport counts as
create or replace function private.sport_kind(p_sport text) returns public.workout_kind
language sql immutable set search_path = '' as $$
  select case
    when p_sport in ('running', 'runningTreadmill', 'trackAndField', 'wheelchairRunPace') then 'run'
    when p_sport in ('strengthTraining', 'traditionalStrengthTraining', 'functionalStrengthTraining', 'weightlifting',
                     'coreTraining', 'calisthenics', 'deadlift', 'benchPress') then 'strength'
    when p_sport in ('crossTraining', 'highIntensityIntervalTraining', 'bootCamp', 'mixedCardio') then 'hybrid'
    when p_sport in ('yoga', 'pilates', 'flexibility', 'stretching', 'mindAndBody', 'cooldown', 'preparationAndRecovery', 'taiChi') then 'mobility'
    when p_sport in ('cycling', 'bikingStationary', 'rowing', 'rowingMachine', 'elliptical', 'swimming', 'swimmingPool',
                     'swimmingOpenWater', 'stairClimbing', 'stairClimbingMachine', 'jumpRope', 'cardioDance', 'dance',
                     'exerciseClass', 'stepTraining', 'kickboxing', 'boxing') then 'conditioning'
    else 'other' end::public.workout_kind
$$;

-- short titles for sessions the watch adds, in the app's language (English)
create or replace function private.sport_title(p_sport text, p_km numeric) returns text
language sql immutable set search_path = '' as $$
  select (case
    when p_sport in ('running', 'runningTreadmill', 'trackAndField') then 'Run'
    when p_sport in ('cycling', 'bikingStationary') then 'Ride'
    when p_sport in ('swimming', 'swimmingPool', 'swimmingOpenWater') then 'Swim'
    when p_sport = 'walking' then 'Walk'
    when p_sport = 'hiking' then 'Hike'
    when p_sport in ('rowing', 'rowingMachine') then 'Row'
    when private.sport_kind(p_sport) = 'strength' then 'Strength'
    when private.sport_kind(p_sport) = 'hybrid' then 'HIIT'
    when private.sport_kind(p_sport) = 'mobility' then initcap(regexp_replace(p_sport, '([A-Z])', ' \1', 'g'))
    else 'Workout' end)
    || case when p_km >= 0.1 then ' ' || to_char(p_km, 'FM990.0') || ' km' else '' end
$$;

-- p_days:     [{day, sleep_minutes, resting_hr, hrv_ms, steps, active_kcal}]   (at most 60)
-- p_workouts: [{id, sport, source, start, end, distance_m, kcal, avg_hr, max_hr}]   (at most 100)
-- p_tz:       the phone's time zone; a workout ticks off a session planned on the same calendar day there.
create or replace function public.import_health(p_provider text, p_days jsonb default '[]', p_workouts jsonb default '[]',
                                                p_tz text default 'Europe/Brussels')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_athlete_id();
  d jsonb;
  w jsonb;
  k public.workout_kind;
  st timestamptz; en timestamptz; wday date;
  hit uuid; wid uuid;
  n_days int := 0; n_new int := 0; n_matched int := 0;
  tz text := p_tz;
begin
  if me is null then raise exception 'not_athlete'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = tz) then tz := 'Europe/Brussels'; end if;
  if p_provider not in ('apple_health', 'health_connect') then raise exception 'bad_provider'; end if;
  if jsonb_typeof(p_days) <> 'array' or jsonb_typeof(p_workouts) <> 'array'
     or jsonb_array_length(p_days) > 60 or jsonb_array_length(p_workouts) > 100 then
    raise exception 'too_much';
  end if;

  for d in select * from jsonb_array_elements(p_days) loop
    insert into public.health_daily as h (athlete_id, day, provider, sleep_minutes, resting_hr, hrv_ms, steps, active_kcal, updated_at)
    values (me, (d->>'day')::date, p_provider,
            nullif(round((d->>'sleep_minutes')::numeric), 0)::int, round((d->>'resting_hr')::numeric)::int,
            round((d->>'hrv_ms')::numeric)::int, round((d->>'steps')::numeric)::int, round((d->>'active_kcal')::numeric)::int, now())
    on conflict (athlete_id, day) do update set
      provider = excluded.provider,
      sleep_minutes = coalesce(excluded.sleep_minutes, h.sleep_minutes),
      resting_hr = coalesce(excluded.resting_hr, h.resting_hr),
      hrv_ms = coalesce(excluded.hrv_ms, h.hrv_ms),
      steps = coalesce(excluded.steps, h.steps),
      active_kcal = coalesce(excluded.active_kcal, h.active_kcal),
      updated_at = now();
    n_days := n_days + 1;
  end loop;

  perform set_config('trainbord.system', 'on', true);
  for w in select * from jsonb_array_elements(p_workouts) loop
    continue when exists (select 1 from public.health_workouts x
                          where x.athlete_id = me and x.provider = p_provider and x.external_id = w->>'id');
    st := (w->>'start')::timestamptz; en := (w->>'end')::timestamptz; wday := (st at time zone tz)::date;
    continue when en < st or en - st > interval '24 hours' or en - st < interval '3 minutes' or st > now() + interval '1 hour';
    k := private.sport_kind(w->>'sport');

    -- a planned session that day of a fitting kind, closest in time; sessions already done are left alone
    select x.id into hit from public.workouts x
     where x.athlete_id = me and x.status in ('planned', 'in_progress')
       and coalesce(x.scheduled_at, x.started_at) is not null
       and (coalesce(x.scheduled_at, x.started_at) at time zone tz)::date = wday
       and (x.kind = k or (k in ('conditioning', 'hybrid', 'other') and x.kind in ('conditioning', 'hybrid', 'other'))
            or (k = 'strength' and x.kind = 'hybrid') or (k = 'hybrid' and x.kind = 'strength'))
       and not exists (select 1 from public.health_workouts y where y.workout_id = x.id)
     order by abs(extract(epoch from coalesce(x.scheduled_at, x.started_at) - st))
     limit 1;

    if hit is not null then
      update public.workouts set status = 'completed', started_at = st, ended_at = en, updated_at = now() where id = hit;
      wid := hit; n_matched := n_matched + 1;
    else
      insert into public.workouts (athlete_id, created_by, title, kind, format, status, scheduled_at, started_at, ended_at,
                                   planned_minutes, source, external_id)
      values (me, (select auth.uid()), private.sport_title(w->>'sport', coalesce((w->>'distance_m')::numeric, 0) / 1000), k, 'self',
              'completed', st, st, en, least(600, greatest(5, round(extract(epoch from en - st) / 60)::int)), p_provider, w->>'id')
      on conflict do nothing
      returning id into wid;
      n_new := n_new + 1;
    end if;

    insert into public.health_workouts (athlete_id, provider, external_id, workout_id, sport, source_name, started_at, ended_at,
                                        distance_m, kcal, avg_hr, max_hr, matched)
    values (me, p_provider, w->>'id', wid, left(w->>'sport', 60), left(coalesce(w->>'source', ''), 120), st, en,
            round((w->>'distance_m')::numeric)::int, round((w->>'kcal')::numeric)::int,
            round((w->>'avg_hr')::numeric)::int, round((w->>'max_hr')::numeric)::int, hit is not null)
    on conflict do nothing;
    hit := null; wid := null;
  end loop;
  perform set_config('trainbord.system', 'off', true);

  return jsonb_build_object('days', n_days, 'new', n_new, 'matched', n_matched);
end $$;

-- disconnecting removes everything that came from the phone (sessions it ticked off stay done)
create or replace function public.clear_health_data() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.my_athlete_id();
begin
  if me is null then raise exception 'not_athlete'; end if;
  perform set_config('trainbord.system', 'on', true);
  delete from public.workouts where athlete_id = me and source in ('apple_health', 'health_connect') and format = 'self';
  delete from public.health_workouts where athlete_id = me;
  delete from public.health_daily where athlete_id = me;
  perform set_config('trainbord.system', 'off', true);
end $$;

revoke all on function public.import_health(text, jsonb, jsonb, text), public.clear_health_data() from public, anon;
grant execute on function public.import_health(text, jsonb, jsonb, text), public.clear_health_data() to authenticated;
