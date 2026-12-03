-- Classes: the coach hears about bookings and cancellations, a full class gets a waitlist, and a freed place goes
-- to the first one waiting. Every message lands in `notifications` (shown in the app) and is pushed by the
-- reminders function on its next run.

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (char_length(kind) <= 40),
  title       text not null check (char_length(title) <= 120),
  body        text not null default '' check (char_length(body) <= 300),
  url         text not null default '/app' check (url like '/%' and char_length(url) <= 200),
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  pushed_at   timestamptz
);
create index on public.notifications (user_id, created_at desc);
create index on public.notifications (created_at) where pushed_at is null;
alter table public.notifications enable row level security;
-- read your own; written only by the functions below, marked read through mark_notifications_read
create policy n_select on public.notifications for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.mark_notifications_read(p_kind_prefix text default '') returns void
language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now()
  where user_id = (select auth.uid()) and read_at is null and kind like p_kind_prefix || '%'
$$;
revoke all on function public.mark_notifications_read(text) from public, anon;
grant execute on function public.mark_notifications_read(text) to authenticated;

create or replace function private.notify(p_user uuid, p_kind text, p_title text, p_body text, p_url text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title, body, url)
  select p_user, p_kind, left(p_title, 120), left(coalesce(p_body, ''), 300), p_url where p_user is not null
$$;

-- "Thu 4 Dec 18:00" in Belgian time, for messages
create or replace function private.class_when(p_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select to_char(p_at at time zone 'Europe/Brussels', 'Dy FMDD Mon HH24:MI')
$$;

create or replace function private.athlete_name(p_athlete uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(btrim(a.first_name || ' ' || a.last_name), ''), 'An athlete') from public.athletes a where a.id = p_athlete
$$;

-- ── waitlist ──────────────────────────────────────────────────────────────────────────────────────────────
create table public.class_waitlist (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.group_classes(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (class_id, athlete_id)
);
create index on public.class_waitlist (class_id, created_at);
create index on public.class_waitlist (athlete_id);
alter table public.class_waitlist enable row level security;
create policy cw_select on public.class_waitlist for select to authenticated using (
  private.is_self(athlete_id)
  or exists (select 1 from public.group_classes c where c.id = class_id and c.coach_id = (select auth.uid())));

-- Places an athlete in a class (the class row must already be locked by the caller).
create or replace function private.place_booking(c public.group_classes, p_athlete uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare wid uuid;
begin
  perform set_config('trainbord.system', 'on', true);
  insert into public.workouts (athlete_id, coach_id, created_by, title, kind, format, group_id, scheduled_at, planned_minutes, source)
  values (p_athlete, c.coach_id, c.coach_id, private.class_title(c.format, c.title), 'conditioning', c.format, c.id, c.starts_at,
          least(600, greatest(5, (extract(epoch from c.ends_at - c.starts_at) / 60)::int)), 'coach')
  returning id into wid;
  insert into public.class_bookings (class_id, athlete_id, workout_id) values (c.id, p_athlete, wid);
  delete from public.class_waitlist where class_id = c.id and athlete_id = p_athlete;
  update public.group_classes set booked = booked + 1 where id = c.id;
  perform set_config('trainbord.system', 'off', true);
end $$;

-- Fills free places from the waitlist, first come first served, while the class has not started.
create or replace function private.promote_waitlist(p_class uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.group_classes;
  w public.class_waitlist;
  t text;
begin
  loop
    select * into c from public.group_classes where id = p_class for update;
    exit when not found or c.starts_at <= now() or c.booked >= c.capacity;
    select * into w from public.class_waitlist where class_id = c.id order by created_at, id limit 1;
    exit when not found;
    -- someone who is no longer an active athlete of this coach loses their spot on the list
    if not exists (select 1 from public.coach_athletes ca where ca.coach_id = c.coach_id and ca.athlete_id = w.athlete_id and ca.status = 'active')
       or exists (select 1 from public.class_bookings b where b.class_id = c.id and b.athlete_id = w.athlete_id) then
      delete from public.class_waitlist where id = w.id;
      continue;
    end if;
    perform private.place_booking(c, w.athlete_id);
    t := private.class_title(c.format, c.title);
    perform private.notify((select a.user_id from public.athletes a where a.id = w.athlete_id), 'class_promoted',
      'You''re in: ' || t, 'A place freed up for ' || private.class_when(c.starts_at) || '. It is in your calendar.', '/app/classes');
    perform private.notify(c.coach_id, 'class_booked', private.athlete_name(w.athlete_id) || ' moved up from the waitlist',
      t || ', ' || private.class_when(c.starts_at) || ' (' || (c.booked + 1) || '/' || c.capacity || ')', '/app/classes');
  end loop;
end $$;

create or replace function public.join_waitlist(p_class uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_athlete_id();
  c public.group_classes;
  pos int;
begin
  if me is null then raise exception 'not_athlete'; end if;
  select * into c from public.group_classes where id = p_class for update;
  if not found or not exists (select 1 from public.coach_athletes ca
                              where ca.coach_id = c.coach_id and ca.athlete_id = me and ca.status = 'active') then
    raise exception 'not_found';
  end if;
  if c.starts_at <= now() then raise exception 'started'; end if;
  if exists (select 1 from public.class_bookings b where b.class_id = c.id and b.athlete_id = me) then raise exception 'already_booked'; end if;
  if c.booked < c.capacity then raise exception 'not_full'; end if;
  insert into public.class_waitlist (class_id, athlete_id) values (c.id, me) on conflict do nothing;
  select count(*) into pos from public.class_waitlist w
   where w.class_id = c.id and w.created_at <= (select created_at from public.class_waitlist where class_id = c.id and athlete_id = me);
  perform private.notify(c.coach_id, 'class_waitlist', private.athlete_name(me) || ' joined the waitlist',
    private.class_title(c.format, c.title) || ', ' || private.class_when(c.starts_at) || ' (number ' || pos || ')', '/app/classes');
  return jsonb_build_object('position', pos);
end $$;

create or replace function public.leave_waitlist(p_class uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.class_waitlist where class_id = p_class and athlete_id = private.my_athlete_id()
$$;

-- Your place on each waitlist you are on (the list itself shows only your own row).
create or replace function public.my_waitlist() returns table (class_id uuid, place int)
language sql stable security definer set search_path = '' as $$
  select w.class_id, (select count(*)::int from public.class_waitlist o where o.class_id = w.class_id and (o.created_at, o.id) <= (w.created_at, w.id))
  from public.class_waitlist w where w.athlete_id = private.my_athlete_id()
$$;

-- ── booking and cancelling, now with messages and the waitlist ───────────────────────────────────────────
create or replace function public.book_class(p_class uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_athlete_id();
  c public.group_classes;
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
  -- the first one waiting goes first: a free place is only open to others when nobody is waiting
  if c.booked >= c.capacity or exists (select 1 from public.class_waitlist w where w.class_id = c.id and w.athlete_id <> me) then
    raise exception 'full';
  end if;
  perform private.place_booking(c, me);
  perform private.notify(c.coach_id, 'class_booked', private.athlete_name(me) || ' booked ' || private.class_title(c.format, c.title),
    private.class_when(c.starts_at) || ' (' || (c.booked + 1) || '/' || c.capacity || ')', '/app/classes');
  return jsonb_build_object('booked', c.booked + 1, 'capacity', c.capacity);
end $$;

create or replace function public.cancel_booking(p_class uuid, p_athlete uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.group_classes;
  who uuid := coalesce(p_athlete, private.my_athlete_id());
  b public.class_bookings;
  coach boolean;
  t text;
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

  t := private.class_title(c.format, c.title);
  if coach then
    perform private.notify((select a.user_id from public.athletes a where a.id = who), 'class_removed',
      'Removed from ' || t, 'Your coach took you off ' || private.class_when(c.starts_at) || '.', '/app/classes');
  else
    perform private.notify(c.coach_id, 'class_cancelled', private.athlete_name(who) || ' cancelled ' || t,
      private.class_when(c.starts_at) || ' (' || (c.booked - 1) || '/' || c.capacity || ')', '/app/classes');
  end if;
  perform private.promote_waitlist(c.id);
  return jsonb_build_object('booked', (select booked from public.group_classes where id = c.id), 'capacity', c.capacity);
end $$;

-- a coach who deletes a booked session directly (calendar) also frees the place, which goes to the waitlist
create or replace function private.unbook_on_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  if old.group_id is null or current_setting('trainbord.system', true) = 'on' then return old; end if;
  perform set_config('trainbord.system', 'on', true);
  with gone as (delete from public.class_bookings where class_id = old.group_id and athlete_id = old.athlete_id returning class_id)
  update public.group_classes c set booked = booked - 1 from gone where c.id = gone.class_id returning c.id into cid;
  perform set_config('trainbord.system', 'off', true);
  if cid is not null then perform private.promote_waitlist(cid); end if;
  return old;
end $$;

-- more places (a higher capacity) are filled from the waitlist straight away
create or replace function private.class_capacity_up() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.capacity > old.capacity then perform private.promote_waitlist(new.id); end if;
  return null;
end $$;
create trigger capacity_up after update of capacity on public.group_classes
  for each row execute function private.class_capacity_up();

-- a deleted class: booked athletes and those waiting hear it is off
create or replace function private.drop_class_sessions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.starts_at > now() then
    perform private.notify(a.user_id, 'class_deleted', private.class_title(old.format, old.title) || ' is cancelled',
      'The class of ' || private.class_when(old.starts_at) || ' does not go ahead.', '/app/classes')
    from public.athletes a
    where a.id in (select athlete_id from public.class_bookings where class_id = old.id
                   union select athlete_id from public.class_waitlist where class_id = old.id);
  end if;
  perform set_config('trainbord.system', 'on', true);
  delete from public.workouts where group_id = old.id and status = 'planned';
  perform set_config('trainbord.system', 'off', true);
  return old;
end $$;

-- ── push: the reminders function claims what is not pushed yet ───────────────────────────────────────────
create or replace function public.due_notifications() returns table (user_id uuid, kind text, title text, body text, url text)
language sql set search_path = '' as $$
  update public.notifications n set pushed_at = now()
  where n.pushed_at is null and n.created_at > now() - interval '1 day'
  returning n.user_id, n.kind, n.title, n.body, n.url
$$;

revoke all on function private.notify(uuid, text, text, text, text), private.place_booking(public.group_classes, uuid),
  private.promote_waitlist(uuid) from public, anon, authenticated;
revoke all on function public.join_waitlist(uuid), public.leave_waitlist(uuid), public.my_waitlist() from public, anon;
grant execute on function public.join_waitlist(uuid), public.leave_waitlist(uuid), public.my_waitlist() to authenticated;
revoke all on function public.due_notifications() from public, anon, authenticated;
grant execute on function public.due_notifications() to service_role;
revoke all on function public.book_class(uuid), public.cancel_booking(uuid, uuid) from public, anon;
grant execute on function public.book_class(uuid), public.cancel_booking(uuid, uuid) to authenticated;
