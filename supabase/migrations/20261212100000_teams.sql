-- Multi-company phase 4: teams, client assignment and the platform page.
-- Additive: no data is removed. See docs/multi-company.md.
--
--   team invites        invite_codes.role 'coach' | 'admin': a one-time link that makes someone a coach (or admin) of the company
--   set_member          an admin changes a team member: admin, coach, active. A company always keeps an admin.
--                       A coach who leaves hands their clients back to the company: the clients stay, only the link ends.
--   assign_client       a coach takes a client of the company ("link to me"), or an admin assigns one to a coach
--   unassign_client     the link ends, the person stays a client of the company
--   company_team        the team with names (and e-mail for admins)
--   company_client_list the clients with their coaches
--   admin_*             platform admins: companies with counts (never client files), create, (de)activate, platform admins
--   delete_my_account   no longer leaves a company without an admin

-- 1. team changes only through the functions below --------------------------------------------------------
drop policy if exists cm_insert on public.company_members;
drop policy if exists cm_update on public.company_members;
revoke insert, update on public.company_members from authenticated;
-- a company admin may rename the company; status goes through admin_set_company_status
revoke update on public.companies from authenticated;
grant update (name) on public.companies to authenticated;

-- functions that close a company themselves (delete_my_account) set trainbord.internal
create or replace function private.guard_company() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and current_setting('trainbord.internal', true) is distinct from 'on'
     and new.status is distinct from old.status and not private.is_platform_admin() then
    raise exception 'Only a platform admin can activate or deactivate a company.' using errcode = '42501';
  end if;
  return new;
end $$;

-- 2. invites for the team ---------------------------------------------------------------------------------
alter table public.invite_codes add column role text not null default 'client' check (role in ('client', 'coach', 'admin'));
grant select (role) on public.invite_codes to authenticated;

/** Makes an invite and returns the code once. Callers check the rights. */
create or replace function private.make_invite(p_company uuid, p_by uuid, p_label text, p_days int, p_uses int, p_role text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; raw text := ''; i int; b bytea := extensions.gen_random_bytes(12); id uuid;
begin
  if p_days is not null and (p_days < 1 or p_days > 365) then raise exception 'days_out_of_range'; end if;
  if p_uses is not null and (p_uses < 1 or p_uses > 10000) then raise exception 'uses_out_of_range'; end if;
  for i in 0..11 loop raw := raw || substr(abc, 1 + (get_byte(b, i) % 32), 1); end loop;
  insert into public.invite_codes (company_id, coach_id, code_hash, hint, label, max_uses, expires_at, role)
  values (p_company, p_by, encode(extensions.digest(raw, 'sha256'), 'hex'), right(raw, 4), left(btrim(coalesce(p_label, '')), 80),
          p_uses, case when p_days is null then null else now() + make_interval(days => p_days) end, p_role)
  returning invite_codes.id into id;
  return jsonb_build_object('id', id, 'code', substr(raw, 1, 4) || '-' || substr(raw, 5, 4) || '-' || substr(raw, 9, 4));
end $$;
revoke all on function private.make_invite(uuid, uuid, text, int, int, text) from public, anon, authenticated;

create or replace function public.create_invite_code(p_company uuid, p_label text default '', p_days int default 30, p_uses int default 1)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  if not private.is_company_coach(p_company) then raise exception 'not_your_company' using errcode = '42501'; end if;
  return private.make_invite(p_company, (select auth.uid()), p_label, p_days, p_uses, 'client');
end $$;

/** An admin invites a colleague: one person, 7 days by default. */
create or replace function public.create_team_invite(p_company uuid, p_role text default 'coach', p_label text default '', p_days int default 7)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  if not (private.is_company_admin(p_company) or private.is_platform_admin()) then raise exception 'not_your_company' using errcode = '42501'; end if;
  if p_role not in ('coach', 'admin') then raise exception 'role must be coach or admin'; end if;
  return private.make_invite(p_company, (select auth.uid()), p_label, p_days, 1, p_role);
end $$;
revoke all on function public.create_team_invite(uuid, text, text, int) from public, anon;
grant execute on function public.create_team_invite(uuid, text, text, int) to authenticated;

/** Joining the team behind a valid team invite. */
create or replace function private.join_team(p_user uuid, p_inv public.invite_codes) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare co public.companies; nm text;
begin
  select * into co from public.companies where id = p_inv.company_id;
  if co.status <> 'active' then
    insert into public.code_redemptions (user_id, company_id, coach_id, invite_id, ok, reason)
    values (p_user, co.id, p_inv.coach_id, p_inv.id, false, 'This company is not active on Trainbord anymore.');
    return jsonb_build_object('error', 'This company is not active on Trainbord anymore.');
  end if;
  select coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'COACH') into nm from public.profiles p where p.id = p_user;
  insert into public.company_members (company_id, user_id, is_admin, is_coach, coach_code)
  values (co.id, p_user, p_inv.role = 'admin', true, private.new_coach_code(coalesce(nm, 'COACH')))
  on conflict (company_id, user_id) do update
    set status = 'active', left_at = null, is_coach = true,
        is_admin = public.company_members.is_admin or excluded.is_admin,
        coach_code = coalesce(public.company_members.coach_code, excluded.coach_code);
  update public.profiles set is_coach = true where id = p_user and not is_coach;
  update public.invite_codes set uses = uses + 1 where id = p_inv.id;
  insert into public.code_redemptions (user_id, company_id, coach_id, invite_id, ok) values (p_user, co.id, p_inv.coach_id, p_inv.id, true);
  perform private.notify(p_inv.coach_id, 'team_joined', coalesce(nm, 'A colleague') || ' joined the team of ' || co.name,
    case when p_inv.role = 'admin' then 'As admin and coach.' else 'As coach.' end, '/app/team');
  return jsonb_build_object('company_id', co.id, 'company', co.name, 'team', true, 'role', p_inv.role, 'joined', true);
end $$;
revoke all on function private.join_team(uuid, public.invite_codes) from public, anon, authenticated;

-- redeem_code: a team invite makes you a team member instead of a client
do $$ declare src text; begin
  src := pg_get_functiondef('public.redeem_code(text)'::regprocedure);
  src := replace(src,
    'elsif inv.max_uses is not null and inv.uses >= inv.max_uses then fail := ''This invite has already been used. Ask your coach for a new one.'';',
    'elsif inv.max_uses is not null and inv.uses >= inv.max_uses then fail := ''This invite has already been used. Ask your coach for a new one.'';'
    || chr(10) || '    elsif inv.role <> ''client'' then return private.join_team(u, inv);');
  if src !~ 'join_team' then raise exception 'could not rewrite redeem_code'; end if;
  execute src;
end $$;

-- 3. the team ---------------------------------------------------------------------------------------------
/** Ends a coach's links in a company; their clients stay clients of the company with the status they had. */
create or replace function private.release_clients(p_company uuid, p_coach uuid, p_link uuid default null) returns int
language plpgsql volatile security definer set search_path = '' as $$
declare keep record; n int := 0;
begin
  perform set_config('trainbord.internal', 'on', true);
  for keep in
    select ca.id, ca.athlete_id, cc.status from public.coach_athletes ca
      join public.company_clients cc on cc.company_id = ca.company_id and cc.athlete_id = ca.athlete_id
     where ca.company_id = p_company and ca.coach_id = p_coach and ca.status <> 'ended' and (p_link is null or ca.id = p_link)
  loop
    update public.coach_athletes set status = 'ended', ended_at = now() where id = keep.id;
    update public.company_clients set status = keep.status, ended_at = null where company_id = p_company and athlete_id = keep.athlete_id;
    n := n + 1;
  end loop;
  perform set_config('trainbord.internal', 'off', true);
  return n;
end $$;
revoke all on function private.release_clients(uuid, uuid, uuid) from public, anon, authenticated;

/**
 * An admin (or platform admin) changes a team member. Returns how many clients went back to the company.
 * A member who stops coaching or leaves keeps their history; their clients are no longer linked to them.
 */
create or replace function public.set_member(p_company uuid, p_user uuid, p_admin boolean, p_coach boolean, p_active boolean)
returns int language plpgsql volatile security definer set search_path = '' as $$
declare m public.company_members; n int := 0;
begin
  if not (private.is_company_admin(p_company) or private.is_platform_admin()) then raise exception 'not_your_company' using errcode = '42501'; end if;
  select * into m from public.company_members where company_id = p_company and user_id = p_user for update;
  if m.id is null then raise exception 'This person is not in the team.'; end if;
  if p_active and not (p_admin or p_coach) then raise exception 'A team member is admin, coach or both.' using errcode = 'P0001'; end if;
  if (not p_active or not p_admin) and not exists (select 1 from public.company_members x where x.company_id = p_company
       and x.status = 'active' and x.is_admin and x.user_id <> p_user) then
    raise exception 'The company needs at least one admin. Make someone else admin first.' using errcode = 'P0001';
  end if;
  update public.company_members
     set is_admin = p_admin, is_coach = case when p_active then p_coach else is_coach end,
         status = case when p_active then 'active' else 'inactive' end,
         left_at = case when p_active then null else coalesce(left_at, now()) end
   where id = m.id;
  if not p_active or not p_coach then n := private.release_clients(p_company, p_user); end if;
  return n;
end $$;
revoke all on function public.set_member(uuid, uuid, boolean, boolean, boolean) from public, anon;
grant execute on function public.set_member(uuid, uuid, boolean, boolean, boolean) to authenticated;

/** The team, for its members (e-mail only for admins and platform admins). */
create or replace function public.company_team(p_company uuid)
returns table (user_id uuid, name text, email text, is_admin boolean, is_coach boolean, status text, coach_code text, joined_at timestamptz, clients int)
language plpgsql stable security definer set search_path = '' as $$
declare admin boolean := private.is_company_admin(p_company) or private.is_platform_admin();
begin
  if not (admin or private.is_company_coach(p_company)) then raise exception 'not_your_company' using errcode = '42501'; end if;
  return query
  select m.user_id, coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'No name yet'),
         case when admin then u.email::text end, m.is_admin, m.is_coach, m.status, m.coach_code, m.joined_at,
         (select count(*)::int from public.coach_athletes ca where ca.company_id = p_company and ca.coach_id = m.user_id and ca.status <> 'ended')
    from public.company_members m left join public.profiles p on p.id = m.user_id left join auth.users u on u.id = m.user_id
   where m.company_id = p_company order by m.status, not m.is_admin, p.first_name;
end $$;
revoke all on function public.company_team(uuid) from public, anon;
grant execute on function public.company_team(uuid) to authenticated;

/** The company's clients and who coaches them, for its coaches. */
create or replace function public.company_client_list(p_company uuid)
returns table (athlete_id uuid, name text, status text, started_on date, coaches jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_company_coach(p_company) then raise exception 'not_your_company' using errcode = '42501'; end if;
  return query
  select cc.athlete_id, private.athlete_name(cc.athlete_id), cc.status, cc.started_on,
         coalesce((select jsonb_agg(jsonb_build_object('link_id', ca.id, 'coach_id', ca.coach_id,
                     'name', coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'Coach')) order by ca.created_at)
                     from public.coach_athletes ca left join public.profiles p on p.id = ca.coach_id
                    where ca.company_id = p_company and ca.athlete_id = cc.athlete_id and ca.status <> 'ended'), '[]'::jsonb)
    from public.company_clients cc
   where cc.company_id = p_company and cc.status <> 'ended'
   order by private.athlete_name(cc.athlete_id);
end $$;
revoke all on function public.company_client_list(uuid) from public, anon;
grant execute on function public.company_client_list(uuid) to authenticated;

/** A coach takes a client of the company; an admin may assign one to any coach of the company. Returns the link. */
create or replace function public.assign_client(p_company uuid, p_athlete uuid, p_coach uuid default null)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid := coalesce(p_coach, auth.uid()); l public.coach_athletes; id uuid;
begin
  if not ((c = me and private.is_company_coach(p_company)) or private.is_company_admin(p_company)) then
    raise exception 'not_your_company' using errcode = '42501';
  end if;
  if not exists (select 1 from public.company_members m where m.company_id = p_company and m.user_id = c and m.status = 'active' and m.is_coach) then
    raise exception 'This person does not coach in this company.' using errcode = 'P0001';
  end if;
  if not private.is_client_of(p_company, p_athlete) then raise exception 'This person is not a client of this company.' using errcode = 'P0001'; end if;
  select * into l from public.coach_athletes where coach_id = c and athlete_id = p_athlete for update;
  if l.id is not null and l.company_id is distinct from p_company and l.status <> 'ended' then
    raise exception 'This coach already guides this person for another company.' using errcode = 'P0001';
  end if;
  perform set_config('trainbord.internal', 'on', true);
  if l.id is null then
    insert into public.coach_athletes (coach_id, athlete_id, company_id, status, started_on)
    values (c, p_athlete, p_company, 'active', current_date) returning coach_athletes.id into id;
  else
    update public.coach_athletes set status = 'active', ended_at = null, company_id = p_company where coach_athletes.id = l.id returning coach_athletes.id into id;
  end if;
  perform set_config('trainbord.internal', 'off', true);
  if c <> me then
    perform private.notify(c, 'client_assigned', private.athlete_name(p_athlete) || ' is now your client',
      'Assigned to you by an admin of ' || (select name from public.companies where companies.id = p_company) || '.', '/app/athletes');
  end if;
  return id;
end $$;
revoke all on function public.assign_client(uuid, uuid, uuid) from public, anon;
grant execute on function public.assign_client(uuid, uuid, uuid) to authenticated;

/** The coach (or an admin) ends one coach link; the person stays a client of the company. */
create or replace function public.unassign_client(p_link uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare l public.coach_athletes;
begin
  select * into l from public.coach_athletes where id = p_link;
  if l.id is null or l.company_id is null
     or not ((l.coach_id = auth.uid() and private.is_company_coach(l.company_id)) or private.is_company_admin(l.company_id)) then
    raise exception 'not_your_company' using errcode = '42501';
  end if;
  perform private.release_clients(l.company_id, l.coach_id, l.id);
end $$;
revoke all on function public.unassign_client(uuid) from public, anon;
grant execute on function public.unassign_client(uuid) to authenticated;

-- 4. the platform -----------------------------------------------------------------------------------------
/** Companies with counts. Never names or files of clients. */
create or replace function public.admin_companies()
returns table (id uuid, name text, status text, created_at timestamptz, admins text[], coaches int, clients int, open_invites int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return query
  select c.id, c.name, c.status, c.created_at,
         coalesce((select array_agg(coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), u.email::text) order by m.joined_at)
                     from public.company_members m left join public.profiles p on p.id = m.user_id left join auth.users u on u.id = m.user_id
                    where m.company_id = c.id and m.is_admin and m.status = 'active'), '{}'),
         (select count(*)::int from public.company_members m where m.company_id = c.id and m.is_coach and m.status = 'active'),
         (select count(*)::int from public.company_clients cc where cc.company_id = c.id and cc.status in ('invited', 'active', 'paused')),
         (select count(*)::int from public.invite_codes i where i.company_id = c.id and i.revoked_at is null
             and (i.expires_at is null or i.expires_at > now()) and (i.max_uses is null or i.uses < i.max_uses))
    from public.companies c order by c.status, c.name;
end $$;
revoke all on function public.admin_companies() from public, anon;
grant execute on function public.admin_companies() to authenticated;

/** A new company, empty: returns an admin invite for the person who will run it. */
create or replace function public.admin_create_company(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c uuid;
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 120 then raise exception 'Give the company a name (up to 120 characters).' using errcode = 'P0001'; end if;
  insert into public.companies (name, created_by) values (btrim(p_name), auth.uid()) returning companies.id into c;
  return private.make_invite(c, auth.uid(), 'First admin', 14, 1, 'admin') || jsonb_build_object('company_id', c);
end $$;
revoke all on function public.admin_create_company(text) from public, anon;
grant execute on function public.admin_create_company(text) to authenticated;

/** Deactivating closes the company for its team and clients; nothing is deleted, activating opens it again. */
create or replace function public.admin_set_company_status(p_company uuid, p_status text) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  if p_status not in ('active', 'inactive') then raise exception 'status must be active or inactive'; end if;
  update public.companies set status = p_status where id = p_company;
end $$;
revoke all on function public.admin_set_company_status(uuid, text) from public, anon;
grant execute on function public.admin_set_company_status(uuid, text) to authenticated;

create or replace function public.admin_platform_admins() returns table (user_id uuid, name text, email text, since timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  return query select a.user_id, coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), ''), u.email::text, a.created_at
    from public.platform_admins a left join public.profiles p on p.id = a.user_id left join auth.users u on u.id = a.user_id order by a.created_at;
end $$;
revoke all on function public.admin_platform_admins() from public, anon;
grant execute on function public.admin_platform_admins() to authenticated;

/** Adds or removes a platform admin by the e-mail of their Trainbord account. There is always one left. */
create or replace function public.admin_set_platform_admin(p_email text, p_on boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid;
begin
  if not private.is_platform_admin() then raise exception 'not_platform_admin' using errcode = '42501'; end if;
  select id into u from auth.users where lower(email) = lower(btrim(p_email));
  if u is null then raise exception 'No Trainbord account uses this e-mail address.' using errcode = 'P0001'; end if;
  if p_on then insert into public.platform_admins (user_id) values (u) on conflict do nothing;
  else
    if (select count(*) from public.platform_admins where user_id <> u) = 0 then
      raise exception 'There must always be one platform admin.' using errcode = 'P0001';
    end if;
    delete from public.platform_admins where user_id = u;
  end if;
end $$;
revoke all on function public.admin_set_platform_admin(text, boolean) from public, anon;
grant execute on function public.admin_set_platform_admin(text, boolean) to authenticated;

-- 5. deleting an account never leaves a company without an admin --------------------------------------------
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r record;
begin
  if me is null then raise exception 'Niet ingelogd'; end if;
  for r in select m.company_id, c.name from public.company_members m join public.companies c on c.id = m.company_id
            where m.user_id = me and m.status = 'active' and m.is_admin and c.status = 'active' loop
    if not exists (select 1 from public.company_members x where x.company_id = r.company_id and x.status = 'active' and x.is_admin and x.user_id <> me) then
      if exists (select 1 from public.company_members x where x.company_id = r.company_id and x.status = 'active' and x.user_id <> me) then
        raise exception 'You are the only admin of %. Make a colleague admin first, then delete your account.', r.name using errcode = 'P0001';
      end if;
      -- alone in the company: it closes; its clients keep their own account and data
      perform set_config('trainbord.internal', 'on', true);
      update public.companies set status = 'inactive' where id = r.company_id;
      perform set_config('trainbord.internal', 'off', true);
    end if;
  end loop;
  if (select count(*) from public.platform_admins) = 1 and exists (select 1 from public.platform_admins where user_id = me) then
    raise exception 'You are the only platform admin. Add another platform admin first.' using errcode = 'P0001';
  end if;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
