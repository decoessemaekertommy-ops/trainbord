-- Who plans what.
--  * Athletes plan their own training (program workouts, home workouts): format 'self'.
--  * Coaches plan PT, duo and group sessions; athletes cannot create, move or delete those.
--  * Coaches publish group classes (group training, spinning, Swiss Jump) that their own athletes book themselves.
--    A booking puts a session in the athlete's calendar (one workouts row, group_id = the class).

-- 1. session formats ---------------------------------------------------------------------------
alter table public.workouts drop constraint if exists workouts_format_check;
alter table public.workouts add constraint workouts_format_check
  check (format in ('pt', 'duo', 'group', 'jumpless', 'spinning', 'swissjump', 'self'));

-- training the athlete created themselves is their own, not a coach session
update public.workouts w set format = 'self'
  from public.athletes a
 where a.id = w.athlete_id and a.user_id is not null and w.created_by = a.user_id and w.format = 'pt';

-- Athletes only plan their own training. Coach sessions keep their time, place and format.
-- Booking functions set trainbord.system for the rows they make on the athlete's behalf.
create or replace function private.guard_workout_format() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or current_setting('trainbord.system', true) = 'on'
     or private.is_coach_of(new.athlete_id) then
    return new;
  end if;
  if tg_op = 'INSERT' or old.format = 'self' then
    new.format := 'self';
  elsif new.format is distinct from old.format or new.scheduled_at is distinct from old.scheduled_at
     or new.planned_minutes is distinct from old.planned_minutes or new.group_id is distinct from old.group_id
     or new.coach_id is distinct from old.coach_id then
    raise exception 'Only your coach can change when this session takes place' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_format before insert or update on public.workouts
  for each row execute function private.guard_workout_format();

-- athletes remove only their own training; coach sessions are removed by the coach (or by cancelling a booking)
drop policy if exists w_delete on public.workouts;
create policy w_delete on public.workouts for delete to authenticated using (
  (private.is_self(athlete_id) and format = 'self')
  or (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id)));

-- 2. group classes -----------------------------------------------------------------------------
create table public.group_classes (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  format      text not null check (format in ('group', 'spinning', 'swissjump')),
  title       text not null default '' check (char_length(title) <= 120),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  location    text not null default '' check (char_length(location) <= 120),
  capacity    int not null check (capacity between 1 and 200),
  info        text not null default '' check (char_length(info) <= 2000),
  booked      int not null default 0 check (booked >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '12 hours'),
  constraint group_classes_capacity check (booked <= capacity)
);
create index on public.group_classes (coach_id, starts_at);

create table public.class_bookings (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.group_classes(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  workout_id  uuid references public.workouts(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (class_id, athlete_id)
);
create index on public.class_bookings (athlete_id);

alter table public.group_classes enable row level security;
alter table public.class_bookings enable row level security;

-- a class is visible to its coach and to that coach's active athletes only
create or replace function private.sees_class(p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_coach = (select auth.uid())
      or exists (select 1 from public.coach_athletes ca
                 where ca.coach_id = p_coach and ca.status = 'active' and ca.athlete_id = private.my_athlete_id())
$$;
grant execute on function private.sees_class(uuid) to authenticated;

create policy gc_select on public.group_classes for select to authenticated using (private.sees_class(coach_id));
create policy gc_insert on public.group_classes for insert to authenticated with check (
  coach_id = (select auth.uid()) and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_coach));
create policy gc_update on public.group_classes for update to authenticated
  using (coach_id = (select auth.uid())) with check (coach_id = (select auth.uid()));
create policy gc_delete on public.group_classes for delete to authenticated using (coach_id = (select auth.uid()));

-- bookings: the athlete sees their own, the coach sees who booked their classes; changes only through the functions below
create policy cb_select on public.class_bookings for select to authenticated using (
  private.is_self(athlete_id)
  or exists (select 1 from public.group_classes c where c.id = class_id and c.coach_id = (select auth.uid())));

create or replace function private.class_title(p_format text, p_title text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(p_title), ''),
    case p_format when 'spinning' then 'Spinning' when 'swissjump' then 'Swiss Jump' else 'Group training' end)
$$;

-- the booked count is kept by the booking functions only
create or replace function private.guard_class() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_setting('trainbord.system', true) is distinct from 'on' then
    if tg_op = 'INSERT' then new.booked := 0;
    else new.booked := old.booked; new.coach_id := old.coach_id; end if;
  end if;
  if tg_op = 'UPDATE' then new.updated_at := now(); end if;
  return new;
end $$;
create trigger guard before insert or update on public.group_classes
  for each row execute function private.guard_class();

-- a moved or renamed class moves the booked sessions with it
create or replace function private.sync_class() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('trainbord.system', 'on', true);
  update public.workouts set
    scheduled_at = new.starts_at,
    planned_minutes = least(600, greatest(5, (extract(epoch from new.ends_at - new.starts_at) / 60)::int)),
    title = private.class_title(new.format, new.title),
    format = new.format
  where group_id = new.id and status = 'planned';
  perform set_config('trainbord.system', 'off', true);
  return null;
end $$;
create trigger sync after update of starts_at, ends_at, title, format on public.group_classes
  for each row execute function private.sync_class();

-- a deleted class leaves no planned sessions behind (sessions already done stay in the history)
create or replace function private.drop_class_sessions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('trainbord.system', 'on', true);
  delete from public.workouts where group_id = old.id and status = 'planned';
  perform set_config('trainbord.system', 'off', true);
  return old;
end $$;
create trigger drop_sessions before delete on public.group_classes
  for each row execute function private.drop_class_sessions();

-- Book a class for yourself. The class row is locked, so two athletes never take the last place together.
create or replace function public.book_class(p_class uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_athlete_id();
  c public.group_classes;
  wid uuid;
begin
  if me is null then raise exception 'not_athlete'; end if;
  select * into c from public.group_classes where id = p_class for update;
  if not found or not exists (select 1 from public.coach_athletes ca
                              where ca.coach_id = c.coach_id and ca.athlete_id = me and ca.status = 'active') then
    raise exception 'not_found';
  end if;
  if c.starts_at <= now() then raise exception 'started'; end if;
  if exists (select 1 from public.class_bookings b where b.class_id = c.id and b.athlete_id = me) then
    raise exception 'already_booked';
  end if;
  if c.booked >= c.capacity then raise exception 'full'; end if;

  perform set_config('trainbord.system', 'on', true);
  insert into public.workouts (athlete_id, coach_id, created_by, title, kind, format, group_id, scheduled_at, planned_minutes, source)
  values (me, c.coach_id, c.coach_id, private.class_title(c.format, c.title), 'conditioning', c.format, c.id, c.starts_at,
          least(600, greatest(5, (extract(epoch from c.ends_at - c.starts_at) / 60)::int)), 'coach')
  returning id into wid;
  insert into public.class_bookings (class_id, athlete_id, workout_id) values (c.id, me, wid);
  update public.group_classes set booked = booked + 1 where id = c.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('booked', c.booked + 1, 'capacity', c.capacity);
end $$;

-- Cancel a booking: the athlete their own (before the start), the coach anyone's in their class.
create or replace function public.cancel_booking(p_class uuid, p_athlete uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.group_classes;
  who uuid := coalesce(p_athlete, private.my_athlete_id());
  b public.class_bookings;
  coach boolean;
begin
  select * into c from public.group_classes where id = p_class for update;
  if not found then raise exception 'not_found'; end if;
  coach := c.coach_id = (select auth.uid());
  if not coach and (who is distinct from private.my_athlete_id()) then raise exception 'not_found'; end if;
  if not coach and c.starts_at <= now() then raise exception 'started'; end if;
  select * into b from public.class_bookings where class_id = c.id and athlete_id = who;
  if not found then raise exception 'not_booked'; end if;

  perform set_config('trainbord.system', 'on', true);
  delete from public.workouts where id = b.workout_id and status = 'planned';
  delete from public.class_bookings where id = b.id;
  update public.group_classes set booked = booked - 1 where id = c.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('booked', c.booked - 1, 'capacity', c.capacity);
end $$;

-- a coach who deletes a booked session directly (calendar) also frees the place
create or replace function private.unbook_on_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.group_id is null or current_setting('trainbord.system', true) = 'on' then return old; end if;
  perform set_config('trainbord.system', 'on', true);
  with gone as (delete from public.class_bookings where class_id = old.group_id and athlete_id = old.athlete_id returning class_id)
  update public.group_classes c set booked = booked - 1 from gone where c.id = gone.class_id;
  perform set_config('trainbord.system', 'off', true);
  return old;
end $$;
create trigger unbook before delete on public.workouts
  for each row execute function private.unbook_on_delete();

revoke all on function public.book_class(uuid), public.cancel_booking(uuid, uuid) from public, anon;
grant execute on function public.book_class(uuid), public.cancel_booking(uuid, uuid) to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.group_classes, public.class_bookings;
  end if;
end $$;
