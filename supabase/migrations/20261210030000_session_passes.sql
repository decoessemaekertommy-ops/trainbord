-- Session passes ("beurtenkaarten"): a coach gives an athlete a number of sessions, e.g. 10 PT or 10 group classes.
-- Credits are used by themselves: a group class when it is booked (back when the booking is cancelled),
-- a PT or duo session when it is done (back when it is set back or deleted). The coach can also use one by hand (a no-show)
-- and give it back. This keeps count only: there are no payments here.
create table public.session_passes (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  kind        text not null check (kind in ('pt', 'group', 'any')),
  total       int not null check (total between 1 and 500),
  used        int not null default 0 check (used >= 0),
  valid_until date,
  note        text not null default '' check (char_length(note) <= 300),
  created_at  timestamptz not null default now(),
  check (used <= total)
);
create index on public.session_passes (athlete_id, coach_id);
create index on public.session_passes (coach_id);

create table public.pass_uses (
  id          uuid primary key default gen_random_uuid(),
  pass_id     uuid not null references public.session_passes(id) on delete cascade,
  workout_id  uuid unique references public.workouts(id) on delete set null,
  note        text not null default '' check (char_length(note) <= 200),
  used_at     timestamptz not null default now(),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null
);
create index on public.pass_uses (pass_id, used_at desc);
create index on public.pass_uses (created_by);

alter table public.session_passes enable row level security;
alter table public.pass_uses enable row level security;
create policy sp_select on public.session_passes for select to authenticated
  using (coach_id = (select auth.uid()) or private.is_self(athlete_id));
create policy sp_insert on public.session_passes for insert to authenticated
  with check (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id));
create policy sp_update on public.session_passes for update to authenticated
  using (coach_id = (select auth.uid())) with check (coach_id = (select auth.uid()) and private.is_coach_of(athlete_id));
create policy sp_delete on public.session_passes for delete to authenticated using (coach_id = (select auth.uid()));
grant select, insert, update, delete on public.session_passes to authenticated;
create policy pu_select on public.pass_uses for select to authenticated
  using (exists (select 1 from public.session_passes p where p.id = pass_id and (p.coach_id = (select auth.uid()) or private.is_self(p.athlete_id))));
grant select on public.pass_uses to authenticated;

-- only the credit functions change "used"; a new pass starts unused; the total never drops below what is used
create or replace function private.guard_pass() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_setting('trainbord.system', true) = 'on' then return new; end if;
  if tg_op = 'INSERT' then new.used := 0; return new; end if;
  if new.used <> old.used then raise exception 'Credits are used by sessions, not by hand here' using errcode = '42501'; end if;
  if new.athlete_id <> old.athlete_id or new.coach_id <> old.coach_id then raise exception 'A pass stays with its athlete' using errcode = '42501'; end if;
  return new;
end $$;
create trigger guard_pass before insert or update on public.session_passes for each row execute function private.guard_pass();

-- take a credit for a session from the oldest fitting pass with credits left; nothing when there is none
create or replace function private.pass_take(p_workout uuid, p_athlete uuid, p_coach uuid, p_kind text, p_note text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare pid uuid; prev text := coalesce(current_setting('trainbord.system', true), 'off');
begin
  if p_workout is not null and exists (select 1 from public.pass_uses where workout_id = p_workout) then return null; end if;
  select id into pid from public.session_passes
   where athlete_id = p_athlete and coach_id = p_coach and used < total and kind in (p_kind, 'any')
     and (valid_until is null or valid_until >= current_date)
   order by (kind = 'any'), valid_until nulls last, created_at
   limit 1 for update;
  if pid is null then return null; end if;
  perform set_config('trainbord.system', 'on', true);
  insert into public.pass_uses (pass_id, workout_id, note) values (pid, p_workout, left(p_note, 200));
  update public.session_passes set used = used + 1 where id = pid;
  perform set_config('trainbord.system', prev, true);   -- as it was: a booking function may still need it on
  return pid;
end $$;
create or replace function private.pass_return(p_workout uuid) returns void language plpgsql security definer set search_path = '' as $$
declare prev text := coalesce(current_setting('trainbord.system', true), 'off');
begin
  if not exists (select 1 from public.pass_uses where workout_id = p_workout) then return; end if;
  perform set_config('trainbord.system', 'on', true);
  with gone as (delete from public.pass_uses where workout_id = p_workout returning pass_id)
  update public.session_passes p set used = used - 1 from gone where p.id = gone.pass_id;
  perform set_config('trainbord.system', prev, true);
end $$;

-- group classes: a booking takes a credit, cancelling gives it back
create or replace function private.pass_on_booking() returns trigger language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  if tg_op = 'INSERT' then
    select coach_id into c from public.group_classes where id = new.class_id;
    if new.workout_id is not null then perform private.pass_take(new.workout_id, new.athlete_id, c, 'group'); end if;
    return new;
  end if;
  if old.workout_id is not null then perform private.pass_return(old.workout_id); end if;
  return old;
end $$;
create trigger pass_on_booking after insert or delete on public.class_bookings for each row execute function private.pass_on_booking();

-- coach sessions (PT, duo, group without a booking): done takes a credit, set back or deleted gives it back
create or replace function private.pass_on_session() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  held_before boolean := false;
  held_after boolean := false;
begin
  if tg_op = 'DELETE' then perform private.pass_return(old.id); return old; end if;
  if new.coach_id is null or new.format not in ('pt', 'duo', 'group', 'jumpless')
     or exists (select 1 from public.class_bookings b where b.workout_id = new.id) then return new; end if;
  held_after := new.status = 'completed';
  if tg_op = 'UPDATE' then held_before := old.status = 'completed'; end if;
  if held_after and not held_before then
    perform private.pass_take(new.id, new.athlete_id, new.coach_id, case when new.format in ('pt', 'duo') then 'pt' else 'group' end);
  elsif held_before and not held_after then
    perform private.pass_return(new.id);
  end if;
  return new;
end $$;
create trigger pass_on_session after insert or update of status on public.workouts for each row execute function private.pass_on_session();
create trigger pass_on_session_delete before delete on public.workouts for each row execute function private.pass_on_session();

-- by hand, for the coach: use one (a no-show, a session outside the app) and give one back
create or replace function public.use_pass_credit(p_pass uuid, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.session_passes;
begin
  select * into p from public.session_passes where id = p_pass and coach_id = (select auth.uid()) for update;
  if not found then raise exception 'not_found'; end if;
  if p.used >= p.total then raise exception 'used_up'; end if;
  perform set_config('trainbord.system', 'on', true);
  insert into public.pass_uses (pass_id, note) values (p.id, left(coalesce(p_note, ''), 200));
  update public.session_passes set used = used + 1 where id = p.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('used', p.used + 1, 'total', p.total);
end $$;
create or replace function public.return_pass_credit(p_use uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u public.pass_uses; p public.session_passes;
begin
  select * into u from public.pass_uses where id = p_use;
  select * into p from public.session_passes where id = u.pass_id and coach_id = (select auth.uid()) for update;
  if u.id is null or p.id is null then raise exception 'not_found'; end if;
  perform set_config('trainbord.system', 'on', true);
  delete from public.pass_uses where id = u.id;
  update public.session_passes set used = used - 1 where id = p.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('used', p.used - 1, 'total', p.total);
end $$;
revoke all on function public.use_pass_credit(uuid, text), public.return_pass_credit(uuid) from public, anon;
grant execute on function public.use_pass_credit(uuid, text), public.return_pass_credit(uuid) to authenticated;
revoke all on function private.pass_take(uuid, uuid, uuid, text, text), private.pass_return(uuid) from public, anon, authenticated;
