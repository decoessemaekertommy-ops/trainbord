-- Rollback of 20261212100000_teams.sql (teams, assigning clients, platform page).
-- Team members and links stay as they are; only the functions and the role on invites go.
-- Unused team invites stop working (their role column goes); used ones are already team members.
begin;
drop function if exists public.admin_set_platform_admin(text, boolean), public.admin_platform_admins(), public.admin_set_company_status(uuid, text),
  public.admin_create_company(text), public.admin_companies(), public.unassign_client(uuid), public.assign_client(uuid, uuid, uuid),
  public.company_client_list(uuid), public.company_team(uuid), public.set_member(uuid, uuid, boolean, boolean, boolean),
  private.release_clients(uuid, uuid, uuid), public.create_team_invite(uuid, text, text, int);
-- functions back to their text from before (taken from a database built up to just before this migration)
CREATE OR REPLACE FUNCTION private.guard_company()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if (select auth.uid()) is not null and new.status is distinct from old.status and not private.is_platform_admin() then
    raise exception 'Only a platform admin can activate or deactivate a company.' using errcode = '42501';
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.create_invite_code(p_company uuid, p_label text DEFAULT ''::text, p_days integer DEFAULT 30, p_uses integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; raw text := ''; i int; b bytea := extensions.gen_random_bytes(12); id uuid;
begin
  if not private.is_company_coach(p_company) then raise exception 'not_your_company' using errcode = '42501'; end if;
  if p_days is not null and (p_days < 1 or p_days > 365) then raise exception 'days_out_of_range'; end if;
  if p_uses is not null and (p_uses < 1 or p_uses > 10000) then raise exception 'uses_out_of_range'; end if;
  for i in 0..11 loop raw := raw || substr(abc, 1 + (get_byte(b, i) % 32), 1); end loop;
  insert into public.invite_codes (company_id, coach_id, code_hash, hint, label, max_uses, expires_at)
  values (p_company, (select auth.uid()), encode(extensions.digest(raw, 'sha256'), 'hex'), right(raw, 4), left(btrim(coalesce(p_label, '')), 80),
          p_uses, case when p_days is null then null else now() + make_interval(days => p_days) end)
  returning invite_codes.id into id;
  return jsonb_build_object('id', id, 'code', substr(raw, 1, 4) || '-' || substr(raw, 5, 4) || '-' || substr(raw, 9, 4));
end $function$
;

CREATE OR REPLACE FUNCTION public.redeem_code(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid := auth.uid(); c text := private.norm_code(p_code); m public.company_members; inv public.invite_codes;
        co public.companies; me uuid; cl public.company_clients; was text; fail text;
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if (select count(*) from public.code_redemptions where user_id = u and not ok and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many wrong codes. Try again in an hour.' using errcode = 'P0001';
  end if;

  -- a coach's fixed code, else an invite
  select * into m from public.company_members where private.norm_code(coach_code) = c and c <> '' limit 1;
  if m.id is null then
    select * into inv from public.invite_codes where code_hash = encode(extensions.digest(c, 'sha256'), 'hex') for update;
    if inv.id is null then fail := 'This code does not exist. Check it with your coach.';
    elsif inv.revoked_at is not null then fail := 'This invite was withdrawn. Ask your coach for a new one.';
    elsif inv.expires_at is not null and inv.expires_at < now() then fail := 'This invite has expired. Ask your coach for a new one.';
    elsif inv.max_uses is not null and inv.uses >= inv.max_uses then fail := 'This invite has already been used. Ask your coach for a new one.';
    else select * into m from public.company_members where company_id = inv.company_id and user_id = inv.coach_id;
    end if;
  end if;
  if fail is null and (m.id is null or m.status <> 'active' or not m.is_coach) then fail := 'This coach no longer takes clients through this code.'; end if;
  if fail is null then
    select * into co from public.companies where id = m.company_id;
    if co.status <> 'active' then fail := 'This company is not active on Trainbord anymore.'; end if;
  end if;
  if fail is null and exists (select 1 from public.company_members x where x.company_id = m.company_id and x.user_id = u and x.status = 'active') then
    fail := 'You work at this company yourself. Use another account to join it as a client.';
  end if;
  if fail is not null then
    insert into public.code_redemptions (user_id, company_id, coach_id, invite_id, ok, reason) values (u, m.company_id, m.user_id, inv.id, false, fail);
    return jsonb_build_object('error', fail);   -- returned, not raised: the failed try must stay logged for the limit
  end if;

  -- the person's own profile (every account has one; made again if it went missing)
  select id into me from public.athletes where user_id = u;
  if me is null then
    insert into public.athletes (user_id, created_by, first_name, last_name, email)
    select u, u, coalesce(nullif(p.first_name, ''), 'Athlete'), coalesce(p.last_name, ''),
           case when coalesce(au.email, '') ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then au.email else '' end
      from auth.users au left join public.profiles p on p.id = au.id where au.id = u
    returning id into me;
  end if;

  perform set_config('trainbord.internal', 'on', true);
  select * into cl from public.company_clients where company_id = m.company_id and athlete_id = me for update;
  was := cl.status;
  if cl.id is null then
    insert into public.company_clients (company_id, athlete_id, referred_by, status) values (m.company_id, me, m.user_id, 'active') returning * into cl;
  elsif cl.status <> 'active' then
    update public.company_clients set status = 'active', ended_at = null where id = cl.id;
  end if;
  insert into public.coach_athletes (coach_id, athlete_id, company_id, status, started_on)
  values (m.user_id, me, m.company_id, 'active', current_date)
  on conflict (coach_id, athlete_id) do update set status = 'active', ended_at = null, company_id = excluded.company_id;
  perform set_config('trainbord.internal', 'off', true);

  if inv.id is not null then update public.invite_codes set uses = uses + 1 where id = inv.id; end if;
  insert into public.code_redemptions (user_id, company_id, coach_id, invite_id, ok) values (u, m.company_id, m.user_id, inv.id, true);
  perform private.notify(m.user_id, 'client_joined', private.athlete_name(me) || ' joined ' || co.name,
    case when was = 'active' then 'Already a client: connected to you as well.' else 'Through your ' || case when inv.id is null then 'code' else 'invite' end || '. Plan their intake.' end,
    '/app/athletes');
  return jsonb_build_object('company_id', co.id, 'company', co.name,
    'coach', (select concat_ws(' ', p.first_name, p.last_name) from public.profiles p where p.id = m.user_id),
    'client_id', cl.id, 'joined', was is distinct from 'active');
end $function$
;

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  delete from auth.users where id = auth.uid();
end $function$
;
drop function if exists private.join_team(uuid, public.invite_codes);
drop function if exists private.make_invite(uuid, uuid, text, int, int, text);
update public.invite_codes set revoked_at = now() where role <> 'client' and revoked_at is null;
alter table public.invite_codes drop column if exists role;
-- the team table writable by admins again, as before
create policy cm_insert on public.company_members as PERMISSIVE for INSERT to authenticated with check ((private.is_platform_admin() OR private.is_company_admin(company_id)));
create policy cm_update on public.company_members as PERMISSIVE for UPDATE to authenticated using ((private.is_platform_admin() OR private.is_company_admin(company_id))) with check ((private.is_platform_admin() OR private.is_company_admin(company_id)));
grant insert, update on public.company_members to authenticated;
grant update on public.companies to authenticated;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261212100000'; end if; end $$;
commit;
