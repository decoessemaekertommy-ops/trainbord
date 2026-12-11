-- Multi-company platform, phase 1: companies, members, clients per company, and rights per company.
-- See docs/multi-company.md. Additive only: no table or column is dropped, coach_id stays "who made this".
-- Rollback: supabase/rollback/20261211120000_companies_down.sql
--
-- Model
--   companies               a fitness business (or a solo trainer: a company with one coach)
--   company_members         who works there: admin and/or coach, with a personal coach code
--   company_clients         one row per person per company: that company's client profile
--   coach_athletes          (existing) which coach follows which client, now inside a company
--   platform_admins         super admins: manage companies, see counts, never client files
-- Everything a coach makes for a client carries company_id; every coach of that company sees and guides it.
-- Personal data of the person (watch, own workouts, food diary) keeps company_id null and stays the person's.

-- 0. a copy of what we touch -------------------------------------------------------------------------
create schema if not exists backup_20261211;
revoke all on schema backup_20261211 from public, anon, authenticated;
do $$ declare t text; begin
  foreach t in array array['athletes','coach_athletes','coach_invites','profiles','workouts','plan_assignments','coach_notes',
    'coach_assessments','session_passes','pass_uses','group_classes','class_bookings','class_waitlist','test_results','workout_videos',
    'check_ins','messages']
  loop
    execute format('drop table if exists backup_20261211.%I', t);
    execute format('create table backup_20261211.%I as table public.%I', t, t);
  end loop;
end $$;

-- 1. tables ------------------------------------------------------------------------------------------
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 120),
  status      text not null default 'active' check (status in ('active', 'inactive')),
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.platform_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.company_members (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  is_admin    boolean not null default false,
  is_coach    boolean not null default true,
  coach_code  text unique check (coach_code ~ '^[A-Z0-9]{4,12}-[A-Z0-9]{4}$'),
  status      text not null default 'active' check (status in ('active', 'inactive')),
  joined_at   timestamptz not null default now(),
  left_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (company_id, user_id),
  check (is_admin or is_coach)
);
create index company_members_user on public.company_members (user_id, company_id) where status = 'active';

create table public.company_clients (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id) on delete cascade,
  athlete_id   uuid not null references public.athletes(id) on delete cascade,
  referred_by  uuid references auth.users(id) on delete set null,   -- the coach whose code or invite brought them in
  status       text not null default 'active' check (status in ('invited', 'active', 'paused', 'ended')),
  started_on   date not null default current_date,
  ended_at     timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (company_id, athlete_id)                                    -- never two client profiles in one company
);
create index company_clients_athlete on public.company_clients (athlete_id);

-- coach_athletes becomes the coach-client assignment inside a company
alter table public.coach_athletes add column company_id uuid references public.companies(id) on delete cascade;
create index coach_athletes_company on public.coach_athletes (company_id, athlete_id);

-- what a coach makes for a client belongs to the company
alter table public.workouts          add column company_id uuid references public.companies(id) on delete set null;
alter table public.plan_assignments  add column company_id uuid references public.companies(id) on delete set null;
alter table public.coach_notes       add column company_id uuid references public.companies(id) on delete cascade;
alter table public.coach_assessments add column company_id uuid references public.companies(id) on delete cascade;
alter table public.session_passes    add column company_id uuid references public.companies(id) on delete cascade;
alter table public.group_classes     add column company_id uuid references public.companies(id) on delete cascade;
alter table public.test_results      add column company_id uuid references public.companies(id) on delete set null;
alter table public.workout_videos    add column company_id uuid references public.companies(id) on delete set null;
create index workouts_company          on public.workouts (company_id, athlete_id) where company_id is not null;
create index plan_assignments_company  on public.plan_assignments (company_id, athlete_id) where company_id is not null;
create index coach_notes_company       on public.coach_notes (company_id, athlete_id);
create index coach_assessments_company on public.coach_assessments (company_id, athlete_id);
create index session_passes_company    on public.session_passes (company_id, athlete_id);
create index group_classes_company     on public.group_classes (company_id, starts_at);

create trigger companies_touch       before update on public.companies       for each row execute function public.touch_updated_at();
create trigger company_members_touch before update on public.company_members for each row execute function public.touch_updated_at();
create trigger company_clients_touch before update on public.company_clients for each row execute function public.touch_updated_at();

-- 2. who is who --------------------------------------------------------------------------------------
create or replace function private.is_platform_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins where user_id = (select auth.uid()))
$$;

/** The user works in this company (coach or admin), and the company is active. */
create or replace function private.is_company_coach(p_company uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_members m join public.companies c on c.id = m.company_id
                 where m.company_id = p_company and m.user_id = (select auth.uid()) and m.status = 'active' and c.status = 'active')
$$;

create or replace function private.is_company_admin(p_company uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_members m join public.companies c on c.id = m.company_id
                 where m.company_id = p_company and m.user_id = (select auth.uid()) and m.status = 'active' and m.is_admin and c.status = 'active')
$$;

/** The person is a (current) client of the company. */
create or replace function private.is_client_of(p_company uuid, p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_clients cc
                 where cc.company_id = p_company and cc.athlete_id = p_athlete and cc.status in ('invited', 'active', 'paused'))
$$;

/** A row of this company about this person: the user coaches in that company and the person is its client. */
create or replace function private.coaches_row(p_company uuid, p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_company is not null and private.is_company_coach(p_company) and private.is_client_of(p_company, p_athlete)
$$;

/** The user coaches this person in at least one company. Every existing policy built on this now works per company. */
create or replace function private.is_coach_of(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.company_clients cc
                   join public.company_members m on m.company_id = cc.company_id
                   join public.companies c on c.id = cc.company_id
                 where cc.athlete_id = p_athlete and cc.status in ('invited', 'active', 'paused')
                   and m.user_id = (select auth.uid()) and m.status = 'active' and c.status = 'active')
$$;

/** The person shares their own training with a company the user coaches in (the existing per-link switch). */
create or replace function private.shares_own_training(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca
                 where ca.athlete_id = p_athlete and ca.shares_independent_training and ca.status in ('invited', 'active', 'paused')
                   and private.coaches_row(ca.company_id, p_athlete))
$$;

/** A workout row: the person's own, a session of a company the user coaches in, or own training they share. */
create or replace function private.can_read_workout_row(p_athlete uuid, p_coach uuid, p_company uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_self(p_athlete)
      or private.coaches_row(p_company, p_athlete)
      or (p_company is null and p_coach is null and private.shares_own_training(p_athlete))
$$;
-- the old two-argument form stays for anything still calling it: it now asks the same question
create or replace function private.can_read_workout_row(p_athlete uuid, p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_self(p_athlete)
      or (p_coach is null and private.shares_own_training(p_athlete))
      or exists (select 1 from public.workouts w where w.athlete_id = p_athlete and w.coach_id is not distinct from p_coach
                 and private.coaches_row(w.company_id, p_athlete))
$$;

create or replace function private.can_read_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and private.can_read_workout_row(w.athlete_id, w.coach_id, w.company_id))
$$;

create or replace function private.can_write_workout(p_workout uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout
                 and (private.is_self(w.athlete_id) or private.coaches_row(w.company_id, w.athlete_id)))
$$;

/** Messages and check-ins hang on a coach link: both sides of it, and every coach of the link's company. */
create or replace function private.in_link(p_link uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca
                 where ca.id = p_link and ca.status <> 'ended'
                   and (ca.coach_id = (select auth.uid()) or private.is_self(ca.athlete_id) or private.coaches_row(ca.company_id, ca.athlete_id)))
$$;

/** Classes: coaches of the company, and its clients. */
create or replace function private.sees_class_of(p_company uuid, p_coach uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_coach = (select auth.uid())
      or (p_company is not null and (private.is_company_coach(p_company) or private.is_client_of(p_company, private.my_athlete_id())))
$$;

/** The company a coach works in for this person: their link first, then any company where both meet. */
create or replace function private.company_for(p_coach uuid, p_athlete uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select ca.company_id from public.coach_athletes ca where ca.coach_id = p_coach and ca.athlete_id = p_athlete
       and ca.company_id is not null order by (ca.status = 'ended'), ca.created_at limit 1),
    (select cc.company_id from public.company_clients cc join public.company_members m on m.company_id = cc.company_id
      where m.user_id = p_coach and m.status = 'active' and cc.athlete_id = p_athlete order by cc.created_at limit 1))
$$;

/** Every coach works in a company; a coach without one gets their own (a solo trainer is a company of one). */
create or replace function private.ensure_coach_company(p_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid; nm text;
begin
  select m.company_id into c from public.company_members m join public.companies co on co.id = m.company_id
   where m.user_id = p_user and m.status = 'active' and co.status = 'active' order by m.joined_at limit 1;
  if c is not null then return c; end if;
  select coalesce(nullif(btrim(cp.business), ''), nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'My coaching')
    into nm from public.profiles p left join public.coach_profiles cp on cp.user_id = p.id where p.id = p_user;
  insert into public.companies (name, created_by) values (left(coalesce(nm, 'My coaching'), 120), p_user) returning id into c;
  insert into public.company_members (company_id, user_id, is_admin, is_coach, coach_code)
  values (c, p_user, true, true, private.new_coach_code(coalesce(nm, 'COACH')));
  return c;
end $$;

/** A readable, shareable code: up to 8 letters of the name, a dash, 4 random characters (no 0/O, 1/I). */
create or replace function private.new_coach_code(p_name text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare base text := left(regexp_replace(upper(translate(coalesce(p_name, ''), 'ÀÁÂÄÃÈÉÊËÌÍÎÏÒÓÔÖÕÙÚÛÜÇÑàáâäãèéêëìíîïòóôöõùúûüçñ', 'AAAAAEEEEIIIIOOOOOUUUUCNAAAAAEEEEIIIIOOOOOUUUUCN')), '[^A-Z0-9]', '', 'g'), 8);
        abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; code text; i int;
begin
  if char_length(base) < 4 then base := rpad(base, 4, 'X'); end if;
  loop
    code := base || '-';
    for i in 1..4 loop code := code || substr(abc, 1 + floor(random() * 32)::int, 1); end loop;
    exit when not exists (select 1 from public.company_members where coach_code = code);
  end loop;
  return code;
end $$;

grant execute on function private.is_platform_admin(), private.is_company_coach(uuid), private.is_company_admin(uuid),
  private.is_client_of(uuid, uuid), private.coaches_row(uuid, uuid), private.shares_own_training(uuid),
  private.can_read_workout_row(uuid, uuid, uuid), private.can_read_workout_row(uuid, uuid), private.sees_class_of(uuid, uuid),
  private.company_for(uuid, uuid) to authenticated;
revoke all on function private.ensure_coach_company(uuid), private.new_coach_code(text) from public, anon, authenticated;

-- 3. keeping company_id filled while the screens do not send it yet ------------------------------------
-- A row a coach makes gets the company where that coach meets this person. A person's own row stays null.
create or replace function private.fill_company() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who uuid; ath uuid; me_owner boolean;
begin
  if new.company_id is not null then return new; end if;
  ath := (to_jsonb(new) ->> 'athlete_id')::uuid;
  who := coalesce((to_jsonb(new) ->> tg_argv[0])::uuid, (select auth.uid()));
  if tg_table_name = 'group_classes' then
    new.company_id := private.ensure_coach_company(who);
    return new;
  end if;
  if tg_table_name = 'workout_videos' then
    new.company_id := (select w.company_id from public.workouts w where w.id = (to_jsonb(new) ->> 'workout_id')::uuid);
    return new;
  end if;
  if who is null or ath is null then return new; end if;
  me_owner := exists (select 1 from public.athletes a where a.id = ath and a.user_id = who);
  if me_owner then return new; end if;   -- the person's own: no company
  if tg_table_name = 'workouts' then
    new.company_id := (select g.company_id from public.group_classes g where g.id = (to_jsonb(new) ->> 'group_id')::uuid);
  end if;
  new.company_id := coalesce(new.company_id, private.company_for(who, ath));
  return new;
end $$;

create trigger fill_company before insert on public.workouts          for each row execute function private.fill_company('coach_id');
create trigger fill_company before insert on public.plan_assignments  for each row execute function private.fill_company('assigned_by');
create trigger fill_company before insert on public.coach_notes       for each row execute function private.fill_company('coach_id');
create trigger fill_company before insert on public.coach_assessments for each row execute function private.fill_company('coach_id');
create trigger fill_company before insert on public.session_passes    for each row execute function private.fill_company('coach_id');
create trigger fill_company before insert on public.group_classes     for each row execute function private.fill_company('coach_id');
create trigger fill_company before insert on public.test_results      for each row execute function private.fill_company('created_by');
create trigger fill_company before insert on public.workout_videos    for each row execute function private.fill_company('created_by');

-- a coach link always lives in a company, and makes the person a client of it
create or replace function private.link_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.company_id is null then new.company_id := coalesce(private.company_for(new.coach_id, new.athlete_id), private.ensure_coach_company(new.coach_id)); end if;
  return new;
end $$;
create trigger link_company before insert on public.coach_athletes for each row execute function private.link_company();

create or replace function private.sync_company_client() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.company_id is null then return null; end if;
  if new.status <> 'ended' then
    insert into public.company_clients (company_id, athlete_id, referred_by, status, started_on)
    values (new.company_id, new.athlete_id, new.coach_id, new.status::text, coalesce(new.started_on, current_date))
    on conflict (company_id, athlete_id) do update
      set status = case when public.company_clients.status = 'active' or excluded.status = 'active' then 'active' else excluded.status end,
          ended_at = null;
  elsif not exists (select 1 from public.coach_athletes ca where ca.company_id = new.company_id and ca.athlete_id = new.athlete_id
                    and ca.status <> 'ended' and ca.id <> new.id) then
    -- the person ended every coaching in this company: they are no longer its client (their history stays)
    update public.company_clients set status = 'ended', ended_at = now()
     where company_id = new.company_id and athlete_id = new.athlete_id and status <> 'ended';
  end if;
  return null;
end $$;
create trigger sync_company_client after insert or update of status, athlete_id, company_id on public.coach_athletes
  for each row execute function private.sync_company_client();

-- 4. move the existing data in --------------------------------------------------------------------------
do $$
declare r record; c uuid;
begin
  -- every coach who has (or had) a client, or is marked coach, gets their company
  for r in select distinct u from (select coach_id u from public.coach_athletes union select id from public.profiles where is_coach) x where u is not null loop
    perform private.ensure_coach_company(r.u);
  end loop;
  update public.coach_athletes ca set company_id = private.ensure_coach_company(ca.coach_id) where ca.company_id is null;
  insert into public.company_clients (company_id, athlete_id, referred_by, status, started_on, ended_at)
  select distinct on (ca.company_id, ca.athlete_id) ca.company_id, ca.athlete_id, ca.coach_id,
         ca.status::text, coalesce(ca.started_on, ca.created_at::date), ca.ended_at
    from public.coach_athletes ca order by ca.company_id, ca.athlete_id, (ca.status = 'ended'), ca.created_at
  on conflict (company_id, athlete_id) do nothing;

  update public.workouts w set company_id = private.company_for(w.coach_id, w.athlete_id)
   where w.company_id is null and w.coach_id is not null
     and not exists (select 1 from public.athletes a where a.id = w.athlete_id and a.user_id = w.coach_id);
  update public.plan_assignments pa set company_id = private.company_for(pa.assigned_by, pa.athlete_id)
   where pa.company_id is null and pa.assigned_by is not null
     and not exists (select 1 from public.athletes a where a.id = pa.athlete_id and a.user_id = pa.assigned_by);
  update public.coach_notes       x set company_id = private.company_for(x.coach_id, x.athlete_id) where x.company_id is null;
  update public.coach_assessments x set company_id = private.company_for(x.coach_id, x.athlete_id) where x.company_id is null;
  update public.session_passes    x set company_id = private.company_for(x.coach_id, x.athlete_id) where x.company_id is null;
  update public.group_classes     x set company_id = private.ensure_coach_company(x.coach_id) where x.company_id is null;
  update public.test_results x set company_id = private.company_for(x.created_by, x.athlete_id)
   where x.company_id is null and x.created_by is not null
     and not exists (select 1 from public.athletes a where a.id = x.athlete_id and a.user_id = x.created_by);
  update public.workout_videos v set company_id = (select w.company_id from public.workouts w where w.id = v.workout_id) where v.company_id is null;
end $$;

-- 5. rights ---------------------------------------------------------------------------------------------
alter table public.companies       enable row level security;
alter table public.platform_admins enable row level security;
alter table public.company_members enable row level security;
alter table public.company_clients enable row level security;

-- companies: members and clients see theirs; super admins see all; super admins and company admins change
create policy co_select on public.companies for select to authenticated using (
  private.is_platform_admin() or private.is_company_coach(id)
  or exists (select 1 from public.company_members m where m.company_id = companies.id and m.user_id = (select auth.uid()))
  or exists (select 1 from public.company_clients cc where cc.company_id = companies.id and private.is_self(cc.athlete_id)));
create policy co_insert on public.companies for insert to authenticated with check (private.is_platform_admin());
create policy co_update on public.companies for update to authenticated
  using (private.is_platform_admin() or private.is_company_admin(id)) with check (private.is_platform_admin() or private.is_company_admin(id));
-- deactivating a company changes its own status; only a super admin may, so the column is guarded below
create or replace function private.guard_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and new.status is distinct from old.status and not private.is_platform_admin() then
    raise exception 'Only a platform admin can activate or deactivate a company.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_company before update on public.companies for each row execute function private.guard_company();

create policy pa_admin_select on public.platform_admins for select to authenticated using (user_id = (select auth.uid()) or private.is_platform_admin());

-- members: everyone in the company sees the team; admins (and super admins) manage it; you see your own rows
create policy cm_select on public.company_members for select to authenticated using (
  user_id = (select auth.uid()) or private.is_company_coach(company_id) or private.is_platform_admin()
  or exists (select 1 from public.company_clients cc where cc.company_id = company_members.company_id and private.is_self(cc.athlete_id) and cc.status <> 'ended'));
create policy cm_insert on public.company_members for insert to authenticated with check (private.is_platform_admin() or private.is_company_admin(company_id));
create policy cm_update on public.company_members for update to authenticated
  using (private.is_platform_admin() or private.is_company_admin(company_id)) with check (private.is_platform_admin() or private.is_company_admin(company_id));
-- members are never deleted (history); an admin sets them inactive

-- clients: the company's coaches, and the person; the person may only end or pause it
create policy cc_select on public.company_clients for select to authenticated using (private.is_company_coach(company_id) or private.is_self(athlete_id));
create policy cc_update on public.company_clients for update to authenticated
  using (private.is_company_coach(company_id) or private.is_self(athlete_id)) with check (private.is_company_coach(company_id) or private.is_self(athlete_id));
create or replace function private.guard_company_client() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or current_setting('trainbord.internal', true) = 'on' then return new; end if;
  new.company_id := old.company_id; new.athlete_id := old.athlete_id; new.referred_by := old.referred_by;
  if not private.is_company_coach(old.company_id) and new.status not in ('ended', 'paused') then new.status := old.status; end if;
  if new.status = 'ended' and old.status <> 'ended' then new.ended_at := now(); end if;
  return new;
end $$;
create trigger guard_company_client before update on public.company_clients for each row execute function private.guard_company_client();
grant select, insert, update on public.companies, public.company_members to authenticated;
grant select, update on public.company_clients to authenticated;
grant select on public.platform_admins to authenticated;

-- coach links: every coach of the company sees the company's links; a coach links a company client to themself
drop policy ca_select on public.coach_athletes;
create policy ca_select on public.coach_athletes for select to authenticated
  using (coach_id = (select auth.uid()) or private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy ca_insert on public.coach_athletes;
create policy ca_insert on public.coach_athletes for insert to authenticated with check (
  coach_id = (select auth.uid()) and (
    exists (select 1 from public.athletes a where a.id = coach_athletes.athlete_id and a.user_id is null and a.created_by = (select auth.uid()))
    or (company_id is not null and private.coaches_row(company_id, athlete_id))));

-- workouts: own, or the company's
drop policy w_select on public.workouts;
create policy w_select on public.workouts for select to authenticated using (private.can_read_workout_row(athlete_id, coach_id, company_id));
drop policy w_insert on public.workouts;
create policy w_insert on public.workouts for insert to authenticated with check (
  private.is_self(athlete_id) or (private.coaches_row(company_id, athlete_id)
    and (coach_id is null or exists (select 1 from public.company_members m where m.company_id = workouts.company_id and m.user_id = workouts.coach_id))));
drop policy w_update on public.workouts;
create policy w_update on public.workouts for update to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id))
  with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy w_delete on public.workouts;
create policy w_delete on public.workouts for delete to authenticated
  using ((private.is_self(athlete_id) and format = 'self') or private.coaches_row(company_id, athlete_id));

-- program assignments: own, or the company's; a company's coach still sees the person's own programs (as before)
drop policy pa_select on public.plan_assignments;
create policy pa_select on public.plan_assignments for select to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id) or (company_id is null and private.is_coach_of(athlete_id)));
drop policy pa_insert on public.plan_assignments;
create policy pa_insert on public.plan_assignments for insert to authenticated with check (
  assigned_by = (select auth.uid()) and (
    (private.coaches_row(company_id, athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id
       and (p.owner_id = (select auth.uid()) or (p.is_public and p.archived_at is null))))
    or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.is_public and p.archived_at is null))));
drop policy pa_update on public.plan_assignments;
create policy pa_update on public.plan_assignments for update to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id))
  with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy pa_delete on public.plan_assignments;
create policy pa_delete on public.plan_assignments for delete to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));

-- notes and assessments: shared by the company's coaches, never the person
drop policy cn_all on public.coach_notes;
create policy cn_all on public.coach_notes for all to authenticated
  using (private.coaches_row(company_id, athlete_id)) with check (private.coaches_row(company_id, athlete_id));
drop policy ca_all on public.coach_assessments;
create policy ca_all on public.coach_assessments for all to authenticated
  using (private.coaches_row(company_id, athlete_id)) with check (private.coaches_row(company_id, athlete_id));

-- passes: the company's coaches manage, the person reads
drop policy sp_select on public.session_passes;
create policy sp_select on public.session_passes for select to authenticated using (private.coaches_row(company_id, athlete_id) or private.is_self(athlete_id));
drop policy sp_insert on public.session_passes;
create policy sp_insert on public.session_passes for insert to authenticated with check (coach_id = (select auth.uid()) and private.coaches_row(company_id, athlete_id));
drop policy sp_update on public.session_passes;
create policy sp_update on public.session_passes for update to authenticated
  using (private.coaches_row(company_id, athlete_id)) with check (private.coaches_row(company_id, athlete_id));
drop policy sp_delete on public.session_passes;
create policy sp_delete on public.session_passes for delete to authenticated using (private.coaches_row(company_id, athlete_id));
drop policy pu_select on public.pass_uses;
create policy pu_select on public.pass_uses for select to authenticated using (exists (select 1 from public.session_passes p
  where p.id = pass_uses.pass_id and (private.coaches_row(p.company_id, p.athlete_id) or private.is_self(p.athlete_id))));

-- classes: the company's coaches and clients
drop policy gc_select on public.group_classes;
create policy gc_select on public.group_classes for select to authenticated using (private.sees_class_of(company_id, coach_id));
drop policy gc_insert on public.group_classes;
create policy gc_insert on public.group_classes for insert to authenticated with check (coach_id = (select auth.uid()) and private.is_company_coach(company_id));
drop policy gc_update on public.group_classes;
create policy gc_update on public.group_classes for update to authenticated
  using (private.is_company_coach(company_id)) with check (private.is_company_coach(company_id));
drop policy gc_delete on public.group_classes;
create policy gc_delete on public.group_classes for delete to authenticated using (private.is_company_coach(company_id));
drop policy cb_select on public.class_bookings;
create policy cb_select on public.class_bookings for select to authenticated using (private.is_self(athlete_id)
  or exists (select 1 from public.group_classes c where c.id = class_bookings.class_id and private.is_company_coach(c.company_id)));
drop policy cw_select on public.class_waitlist;
create policy cw_select on public.class_waitlist for select to authenticated using (private.is_self(athlete_id)
  or exists (select 1 from public.group_classes c where c.id = class_waitlist.class_id and private.is_company_coach(c.company_id)));

-- tests and videos: the person's own, or the company's
drop policy tr_select on public.test_results;
create policy tr_select on public.test_results for select to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id) or (company_id is null and private.is_coach_of(athlete_id)));
drop policy tr_insert on public.test_results;
create policy tr_insert on public.test_results for insert to authenticated with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy tr_update on public.test_results;
create policy tr_update on public.test_results for update to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id)) with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy tr_delete on public.test_results;
create policy tr_delete on public.test_results for delete to authenticated using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy wv_select on public.workout_videos;
create policy wv_select on public.workout_videos for select to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy wv_insert on public.workout_videos;
create policy wv_insert on public.workout_videos for insert to authenticated with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy wv_update on public.workout_videos;
create policy wv_update on public.workout_videos for update to authenticated
  using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id)) with check (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));
drop policy wv_delete on public.workout_videos;
create policy wv_delete on public.workout_videos for delete to authenticated using (private.is_self(athlete_id) or private.coaches_row(company_id, athlete_id));

-- profiles: the team and the clients of a company see each other's names
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = (select auth.uid()) or private.is_platform_admin()
  or exists (select 1 from public.athletes a where a.user_id = profiles.id and private.is_coach_of(a.id))
  or exists (select 1 from public.company_members m where m.user_id = profiles.id and m.status = 'active'
             and (private.is_company_coach(m.company_id)
                  or exists (select 1 from public.company_clients cc where cc.company_id = m.company_id and private.is_self(cc.athlete_id) and cc.status <> 'ended'))));
drop policy coach_profiles_select on public.coach_profiles;
create policy coach_profiles_select on public.coach_profiles for select to authenticated using (
  user_id = (select auth.uid())
  or exists (select 1 from public.company_members m where m.user_id = coach_profiles.user_id and m.status = 'active'
             and (private.is_company_coach(m.company_id)
                  or exists (select 1 from public.company_clients cc where cc.company_id = m.company_id and private.is_self(cc.athlete_id) and cc.status <> 'ended'))));

-- 6. functions that checked "my own link" now check the company ------------------------------------------
create or replace function public.lighten_next(p_athlete uuid, p_note text default '') returns text
language plpgsql security invoker set search_path = '' as $$
declare w uuid; n int;
begin
  if not private.is_coach_of(p_athlete) then raise exception 'not your athlete' using errcode = '42501'; end if;
  if char_length(coalesce(p_note, '')) > 1000 then raise exception 'note too long'; end if;
  select id into w from public.workouts
   where athlete_id = p_athlete and status = 'planned' and started_at is null and private.coaches_row(company_id, athlete_id)
     and scheduled_at >= now() - interval '1 day'
   order by scheduled_at limit 1;
  if w is not null then
    update public.workout_exercises set target = private.lighter_target(target) where workout_id = w;
    update public.workouts set coach_feedback = coalesce(nullif(p_note, ''), 'Lighter session: one set less and a bit less weight. Listen to your body.') where id = w;
    return 'workout';
  end if;
  update public.plan_assignments set next_adjust = jsonb_build_object('lighter', true, 'note', coalesce(p_note, ''))
   where athlete_id = p_athlete and status = 'active' and private.coaches_row(company_id, athlete_id);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'no planned workout and no program of yours to adjust'; end if;
  return 'program';
end $$;

create or replace function public.use_pass_credit(p_pass uuid, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.session_passes;
begin
  select * into p from public.session_passes where id = p_pass and private.coaches_row(company_id, athlete_id) for update;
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
  select * into p from public.session_passes where id = u.pass_id and private.coaches_row(company_id, athlete_id) for update;
  if u.id is null or p.id is null then raise exception 'not_found'; end if;
  perform set_config('trainbord.system', 'on', true);
  delete from public.pass_uses where id = u.id;
  update public.session_passes set used = used - 1 where id = p.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('used', p.used - 1, 'total', p.total);
end $$;

-- a coach-made profile that becomes a real account brings its company profile and everything recorded for it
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
  if me is null then
    insert into public.athletes (user_id, created_by, first_name, last_name, email)
    select u, u, coalesce(nullif(p.first_name, ''), 'Athlete'), coalesce(p.last_name, ''),
           case when coalesce(au.email, '') ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then au.email else '' end
    from auth.users au left join public.profiles p on p.id = au.id where au.id = u
    returning id into me;
  end if;
  select * into ph from public.athletes where id = l.athlete_id;

  perform set_config('trainbord.internal', 'on', true);
  if l.athlete_id <> me then
    if ph.user_id is not null then raise exception 'This invite belongs to another account.'; end if;
    if exists (select 1 from public.coach_athletes where coach_id = l.coach_id and athlete_id = me and id <> l.id) then
      raise exception 'You are already connected to this coach.';
    end if;
    -- the company profile: keep the one the person already has there, else move the placeholder's
    if exists (select 1 from public.company_clients where company_id = l.company_id and athlete_id = me) then
      delete from public.company_clients where company_id = l.company_id and athlete_id = ph.id;
    else
      update public.company_clients set athlete_id = me where athlete_id = ph.id and company_id = l.company_id;
    end if;
    update public.coach_athletes    set athlete_id = me where id = l.id;
    update public.workouts          set athlete_id = me where athlete_id = ph.id;
    update public.plan_assignments  set athlete_id = me where athlete_id = ph.id;
    update public.body_metrics      set athlete_id = me where athlete_id = ph.id;
    update public.personal_records  set athlete_id = me where athlete_id = ph.id;
    update public.check_ins         set athlete_id = me where athlete_id = ph.id;
    update public.coach_notes       set athlete_id = me where athlete_id = ph.id;
    update public.coach_assessments set athlete_id = me where athlete_id = ph.id;
    update public.session_passes    set athlete_id = me where athlete_id = ph.id;
    update public.test_results      set athlete_id = me where athlete_id = ph.id;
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

-- classes: clients of the class's company book, not only clients of that one coach
create or replace function private.can_book(p_class public.group_classes, p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (p_class.company_id is not null and exists (select 1 from public.company_clients cc
            where cc.company_id = p_class.company_id and cc.athlete_id = p_athlete and cc.status = 'active'))
      or exists (select 1 from public.coach_athletes ca where ca.coach_id = p_class.coach_id and ca.athlete_id = p_athlete and ca.status = 'active')
$$;
revoke all on function private.can_book(public.group_classes, uuid) from public, anon;

-- 7. super admin ------------------------------------------------------------------------------------------
-- The first super admin is the account that owns the platform today (the only coach); later ones are added by a migration.
insert into public.platform_admins (user_id)
select id from public.profiles where is_coach order by created_at limit 1
on conflict do nothing;

-- 8. small rewrites of existing functions, done on their stored text so nothing else in them changes -------
do $$
declare f text; src text;
begin
  -- booking a class or its waitlist: any client of the class's company
  foreach f in array array['public.book_class(uuid)', 'public.join_waitlist(uuid)'] loop
    src := pg_get_functiondef(f::regprocedure);
    src := regexp_replace(src, 'not exists \(select 1 from public\.coach_athletes ca\s+where ca\.coach_id = c\.coach_id and ca\.athlete_id = me and ca\.status = ''active''\)',
                          'not private.can_book(c, me)');
    if src !~ 'private\.can_book' then raise exception 'could not rewrite %', f; end if;
    execute src;
  end loop;
  src := pg_get_functiondef('private.promote_waitlist(uuid)'::regprocedure);
  src := regexp_replace(src, 'not exists \(select 1 from public\.coach_athletes ca where ca\.coach_id = c\.coach_id and ca\.athlete_id = w\.athlete_id and ca\.status = ''active''\)',
                        'not private.can_book(c, w.athlete_id)');
  if src !~ 'private\.can_book' then raise exception 'could not rewrite promote_waitlist'; end if;
  execute src;
  -- a coach link cannot be moved to another company by an edit
  src := pg_get_functiondef('private.guard_coach_athlete()'::regprocedure);
  src := replace(src, 'new.athlete_id := old.athlete_id;', 'new.athlete_id := old.athlete_id;' || chr(10) || '  new.company_id := coalesce(old.company_id, new.company_id);');
  if src !~ 'new\.company_id := coalesce' then raise exception 'could not rewrite guard_coach_athlete'; end if;
  execute src;
end $$;
