-- Push reminders: a weekly check-in reminder and a reminder on days with a planned workout.
-- Browsers register a push subscription; each user picks days and hours in their own time zone.
-- The reminders edge function runs hourly (pg_cron) and asks due_reminders() who should get what now.

create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint    text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) between 80 and 100),
  auth        text not null check (char_length(auth) between 16 and 32),
  device      text not null default '' check (char_length(device) <= 120),
  created_at  timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy ps_own on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.reminder_settings (
  user_id       uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  checkin_on    boolean not null default true,
  checkin_dow   smallint not null default 7 check (checkin_dow between 1 and 7),     -- ISO: 1 = Monday
  checkin_hour  smallint not null default 18 check (checkin_hour between 0 and 23),
  workout_on    boolean not null default true,
  workout_hour  smallint not null default 8 check (workout_hour between 0 and 23),
  tz            text not null default 'Europe/Brussels' check (char_length(tz) between 1 and 64),
  updated_at    timestamptz not null default now()
);
alter table public.reminder_settings enable row level security;
create policy rs_own on public.reminder_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function private.check_tz() returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then
    raise exception 'Unknown time zone %', new.tz using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger reminder_settings_tz before insert or update on public.reminder_settings
  for each row execute function private.check_tz();

-- one reminder of each kind per user per local day, written by due_reminders()
create table public.reminder_log (
  user_id  uuid not null references auth.users(id) on delete cascade,
  kind     text not null check (kind in ('checkin', 'workout')),
  on_date  date not null,
  sent_at  timestamptz not null default now(),
  primary key (user_id, kind, on_date)
);
alter table public.reminder_log enable row level security;   -- no policies: server only

/**
 * Who gets which reminder at p_now. Claims each one in reminder_log, so a second run in the same hour sends nothing.
 * Check-in: on the chosen weekday and hour, for each active coach link without a submitted check-in this week.
 * Workout: at the chosen hour, when planned workouts are scheduled on that local day.
 */
create or replace function public.due_reminders(p_now timestamptz default now())
returns table (user_id uuid, kind text, title text, body text, url text)
language plpgsql set search_path = '' as $$
begin
  return query
  with s as (
    select r.*, (p_now at time zone r.tz) as lt
    from public.reminder_settings r
    where exists (select 1 from public.push_subscriptions p where p.user_id = r.user_id)
  ),
  ci as (
    select s.user_id, (s.lt)::date as d
    from s join public.athletes a on a.user_id = s.user_id
    where s.checkin_on and extract(isodow from s.lt) = s.checkin_dow and extract(hour from s.lt) = s.checkin_hour
      and exists (
        select 1 from public.coach_athletes ca
        where ca.athlete_id = a.id and ca.status = 'active'
          and not exists (select 1 from public.check_ins c where c.coach_athlete_id = ca.id
                          and c.week_start = date_trunc('week', s.lt)::date and c.submitted_at is not null))
  ),
  wo as (
    select s.user_id, (s.lt)::date as d, count(*) as n,
           (array_agg(w.id order by w.scheduled_at))[1] as first_id,
           (array_agg(w.title order by w.scheduled_at))[1] as first_title,
           (array_agg(to_char(w.scheduled_at at time zone s.tz, 'HH24:MI') order by w.scheduled_at))[1] as first_time,
           string_agg(w.title, ', ' order by w.scheduled_at) as titles
    from s join public.athletes a on a.user_id = s.user_id
    join public.workouts w on w.athlete_id = a.id and w.status = 'planned'
      and (w.scheduled_at at time zone s.tz)::date = (s.lt)::date
    where s.workout_on and extract(hour from s.lt) = s.workout_hour
    group by s.user_id, (s.lt)::date
  ),
  due as (
    select ci.user_id, 'checkin'::text as kind, ci.d,
           'Weekly check-in'::text as title, 'How was your week? Your check-in takes about two minutes.'::text as body, '/app'::text as url
    from ci
    union all
    select wo.user_id, 'workout', wo.d,
           case when wo.n = 1 then 'Training today' else wo.n || ' sessions today' end,
           case when wo.n = 1 then wo.first_title || ' at ' || wo.first_time else left(wo.titles, 160) end,
           case when wo.n = 1 then '/app/workout?id=' || wo.first_id else '/app/calendar' end
    from wo
  ),
  claimed as (
    insert into public.reminder_log as l (user_id, kind, on_date)
    select due.user_id, due.kind, due.d from due
    on conflict do nothing
    returning l.user_id, l.kind
  )
  select due.user_id, due.kind, due.title, due.body, due.url
  from due join claimed on claimed.user_id = due.user_id and claimed.kind = due.kind;
end $$;
revoke all on function public.due_reminders(timestamptz) from public, anon, authenticated;
grant execute on function public.due_reminders(timestamptz) to service_role;
