-- Goals with a date, progress photos (private, sharing is a choice), a company's own logo and colour, voice messages, and a year in numbers.

-- ── goals ──
create table public.client_goals (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  kind text not null check (kind in ('lift', 'run', 'sessions', 'weight', 'waist', 'own')),
  title text not null default '' check (char_length(title) <= 120),
  exercise_name text not null default '' check (char_length(exercise_name) <= 120),
  distance_m numeric check (distance_m > 0 and distance_m <= 400000),
  start_value numeric check (start_value >= 0 and start_value <= 1000000),
  target numeric not null default 1 check (target > 0 and target <= 1000000),
  start_date date not null default current_date,
  due date not null,
  reached_on date,
  created_at timestamptz not null default now(),
  check (due > start_date and due <= start_date + 1100),
  check (kind <> 'lift' or exercise_name <> ''),
  check (kind <> 'run' or distance_m is not null),
  check (kind <> 'own' or btrim(title) <> '')
);
create index client_goals_athlete on public.client_goals (athlete_id);
create index client_goals_created_by on public.client_goals (created_by);
alter table public.client_goals enable row level security;
revoke all on public.client_goals from anon, authenticated;
grant select, insert, delete on public.client_goals to authenticated;
grant update (title, target, due, reached_on) on public.client_goals to authenticated;
create policy cg_select on public.client_goals for select to authenticated using (private.can_see_athlete(athlete_id));
create policy cg_insert on public.client_goals for insert to authenticated with check (created_by = (select auth.uid()) and private.can_see_athlete(athlete_id));
create policy cg_update on public.client_goals for update to authenticated using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
create policy cg_delete on public.client_goals for delete to authenticated using (private.can_see_athlete(athlete_id));

-- weight and waist are health data: under 18 a parent has to agree, and a weight goal may not go too low or too fast
create or replace function private.guard_goal() returns trigger
language plpgsql security definer set search_path to '' as $$
declare h numeric;
begin
  if current_setting('trainbord.internal', true) = 'on' then return new; end if;
  if tg_op = 'UPDATE' and new.target = old.target and new.due = old.due and new.athlete_id = old.athlete_id then return new; end if;   -- only ticked off or renamed
  if (select count(*) from public.client_goals g where g.athlete_id = new.athlete_id and g.id <> new.id) >= 60 then
    raise exception 'Too many goals. Delete an old one first.' using errcode = 'P0001';
  end if;
  if new.kind in ('weight', 'waist') then
    if not private.health_allowed(new.athlete_id) then
      raise exception 'parent_consent_needed: a parent or guardian has to agree before health data of someone under 18 is kept.' using errcode = 'P0001';
    end if;
  end if;
  if new.kind = 'weight' then
    select a.height_cm into h from public.athletes a where a.id = new.athlete_id;
    if new.target < 30 or (h is not null and h > 100 and new.target < coalesce(new.start_value, 1e6) and new.target / ((h / 100) ^ 2) < 18.5) then
      raise exception 'This weight is too low to set as a goal.' using errcode = 'P0001';
    end if;
    if new.start_value is not null and new.target < new.start_value
       and (new.start_value - new.target) / greatest(1, (new.due - new.start_date) / 7.0) > new.start_value * 0.01 then
      raise exception 'This is too fast. Choose a later date.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger guard_goal before insert or update on public.client_goals for each row execute function private.guard_goal();

-- ── progress photos: only the person puts them in; a coach sees a photo only when it is shared; only from 18 years ──
create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  taken_on date not null default current_date check (taken_on >= date '2000-01-01'),
  pose text not null check (pose in ('front', 'side', 'back')),
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'),
  shared boolean not null default false,
  created_at timestamptz not null default now()
);
create index progress_photos_athlete on public.progress_photos (athlete_id);
alter table public.progress_photos enable row level security;
revoke all on public.progress_photos from anon, authenticated;
grant select, insert, delete on public.progress_photos to authenticated;
grant update (taken_on, pose, shared) on public.progress_photos to authenticated;

create or replace function private.my_photos_allowed(p_athlete uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select private.is_self(p_athlete) and coalesce(private.age_of((select auth.uid())), 0) >= 18
$$;
create or replace function private.sees_progress_photo(p_name text) returns boolean
language sql stable security definer set search_path to '' as $$
  select private.is_self(private.video_athlete(p_name))
      or exists (select 1 from public.progress_photos p where p.path = p_name and p.shared and private.is_coach_of(p.athlete_id))
$$;
revoke all on function private.my_photos_allowed(uuid), private.sees_progress_photo(text) from public, anon;
grant execute on function private.my_photos_allowed(uuid), private.sees_progress_photo(text) to authenticated;

create policy pp_select on public.progress_photos for select to authenticated using (private.is_self(athlete_id) or (shared and private.is_coach_of(athlete_id)));
create policy pp_insert on public.progress_photos for insert to authenticated with check (private.my_photos_allowed(athlete_id) and private.video_athlete(path) = athlete_id);
create policy pp_update on public.progress_photos for update to authenticated using (private.is_self(athlete_id)) with check (private.is_self(athlete_id));
create policy pp_delete on public.progress_photos for delete to authenticated using (private.is_self(athlete_id));

-- ── voice messages: <conversation>/<sender>/<file>; both sides listen, only the sender removes ──
create or replace function private.voice_link(p_name text) returns uuid
language sql immutable set search_path to '' as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(p_name, '/', 1)::uuid end
$$;
revoke all on function private.voice_link(text) from public, anon;
grant execute on function private.voice_link(text) to authenticated;
-- what hangs on a message: at most one recording, from the sender's own folder of this conversation
create or replace function private.guard_attachments() returns trigger
language plpgsql set search_path to '' as $$
declare x jsonb;
begin
  if current_user <> 'authenticated' or new.attachments = '[]'::jsonb then return new; end if;
  x := new.attachments -> 0;
  if jsonb_array_length(new.attachments) <> 1 or x ->> 'type' is distinct from 'voice'
     or coalesce(x ->> 'path', '') !~ ('^' || new.coach_athlete_id || '/' || (select auth.uid()) || '/[A-Za-z0-9._-]{1,80}$')
     or coalesce(x ->> 'seconds', '') !~ '^[0-9]{1,3}$' or (x ->> 'seconds')::int not between 1 and 125
     or (select count(*) from jsonb_object_keys(x)) <> 3 then
    raise exception 'This attachment is not allowed.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger ab_guard_attachments before insert on public.messages for each row execute function private.guard_attachments();

-- ── a company's own logo (a small picture, kept as text) and colour ──
alter table public.companies
  add column logo text check (logo is null or (char_length(logo) <= 90000 and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$')),
  add column accent text check (accent is null or accent ~ '^#[0-9a-fA-F]{6}$');
grant update (logo, accent) on public.companies to authenticated;

-- ── a year in numbers, for the person themself ──
create or replace function public.my_year(p_year int) returns jsonb
language sql stable security definer set search_path to '' as $$
  with me as (select private.my_athlete_id() id),
  done as (
    select w.id, w.kind::text kind, coalesce(w.started_at, w.scheduled_at, w.ended_at) at,
           case when w.started_at is not null and w.ended_at > w.started_at and w.ended_at - w.started_at < interval '10 hours'
                then extract(epoch from w.ended_at - w.started_at) / 60 else coalesce(w.planned_minutes, 0) end mins
    from public.workouts w, me
    where w.athlete_id = me.id and w.status = 'completed' and w.purpose is null
      and extract(year from coalesce(w.started_at, w.scheduled_at, w.ended_at) at time zone 'Europe/Brussels') = p_year),
  sets as (
    select s.*, e.exercise_name from public.workout_sets s join done d on d.id = s.workout_id
      join public.workout_exercises e on e.id = s.workout_exercise_id where s.completed and s.kind <> 'warmup'),
  dist as (
    select d.id, coalesce(r.distance_m, (select sum(x.distance_m) from sets x where x.workout_id = d.id)) m
    from done d left join public.run_metrics r on r.workout_id = d.id where d.kind = 'run'),
  gain as (
    select r.exercise_name, max(r.value) - min(r.value) kg, max(r.value) best
    from public.personal_records r, me where r.athlete_id = me.id and r.metric = 'e1rm'
      and extract(year from r.achieved_at at time zone 'Europe/Brussels') = p_year
    group by 1 having count(*) > 1 order by 2 desc limit 1)
  select jsonb_build_object(
    'year', p_year,
    'sessions', (select count(*) from done),
    'days', (select count(distinct (at at time zone 'Europe/Brussels')::date) from done),
    'minutes', (select round(coalesce(sum(mins), 0)) from done),
    'kg', (select round(coalesce(sum(coalesce(load_kg, 0) * coalesce(reps, 0)), 0)) from sets),
    'reps', (select coalesce(sum(reps), 0) from sets),
    'metres', (select round(coalesce(sum(m), 0)) from dist),
    'records', (select count(*) from public.personal_records r, me where r.athlete_id = me.id and r.metric <> 'max_load'
                  and extract(year from r.achieved_at at time zone 'Europe/Brussels') = p_year),
    'months', (select coalesce(jsonb_agg(coalesce(c.n, 0) order by g.m), '[]') from generate_series(1, 12) g(m)
                 left join (select extract(month from at at time zone 'Europe/Brussels')::int m, count(*) n from done group by 1) c on c.m = g.m),
    'weekday', (select extract(isodow from at at time zone 'Europe/Brussels')::int from done group by 1 order by count(*) desc, 1 limit 1),
    'favourite', (select jsonb_build_object('name', exercise_name, 'sets', count(*)) from sets where reps > 0 group by exercise_name order by count(*) desc, exercise_name limit 1),
    'gain', (select jsonb_build_object('name', exercise_name, 'kg', round(kg, 1), 'best', round(best, 1)) from gain where kg > 0))
$$;
revoke all on function public.my_year(int) from public, anon;
grant execute on function public.my_year(int) to authenticated;
