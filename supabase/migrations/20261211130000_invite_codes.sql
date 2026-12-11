-- Multi-company phase 2: joining a company with a coach's link or code.
-- Two kinds: the coach's fixed code (company_members.coach_code, readable, for sharing anywhere) and invite codes a coach
-- makes for one person or a campaign (hashed, optional end date and number of uses). Both point at a coach and a company.
-- Only public.redeem_code reads them: nobody can list or guess codes from the API.

create table public.invite_codes (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  coach_id    uuid not null references auth.users(id) on delete cascade,
  code_hash   text not null unique,
  hint        text not null default '' check (char_length(hint) <= 4),   -- the last 4 characters, to recognise it in a list
  label       text not null default '' check (char_length(label) <= 80),
  max_uses    int check (max_uses is null or max_uses between 1 and 10000),
  uses        int not null default 0,
  expires_at  timestamptz,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index invite_codes_company on public.invite_codes (company_id, created_at desc);

create table public.code_redemptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  company_id  uuid references public.companies(id) on delete set null,
  coach_id    uuid references auth.users(id) on delete set null,
  invite_id   uuid references public.invite_codes(id) on delete set null,
  ok          boolean not null,
  reason      text not null default '',
  created_at  timestamptz not null default now()
);
create index code_redemptions_user on public.code_redemptions (user_id, created_at desc);

alter table public.invite_codes enable row level security;
alter table public.code_redemptions enable row level security;
-- coaches of the company see its invites (without the code itself, which is only shown once when made)
create policy ic_select on public.invite_codes for select to authenticated using (private.is_company_coach(company_id) or private.is_platform_admin());
create policy ic_update on public.invite_codes for update to authenticated using (private.is_company_coach(company_id)) with check (private.is_company_coach(company_id));
-- the hash stays out of reach: column grants only
revoke all on public.invite_codes from anon, authenticated;
grant select (id, company_id, coach_id, hint, label, max_uses, uses, expires_at, revoked_at, created_at) on public.invite_codes to authenticated;
grant update (revoked_at, label) on public.invite_codes to authenticated;
create policy cr_select on public.code_redemptions for select to authenticated
  using (user_id = (select auth.uid()) or (company_id is not null and private.is_company_admin(company_id)) or private.is_platform_admin());
revoke all on public.code_redemptions from anon, authenticated;
grant select on public.code_redemptions to authenticated;

/** Codes are compared without spaces, dashes or case: "abcd efgh" = "ABCD-EFGH". */
create or replace function private.norm_code(p text) returns text language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'))
$$;

/**
 * A coach makes an invite: returns the code ONCE (only its hash is kept). 12 characters from 32 (no 0/O, 1/I): 60 bits.
 * p_days: valid for that many days (null = no end), p_uses: how many people may use it (null = no limit).
 */
create or replace function public.create_invite_code(p_company uuid, p_label text default '', p_days int default 30, p_uses int default 1)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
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
end $$;
revoke all on function public.create_invite_code(uuid, text, int, int) from public, anon;
grant execute on function public.create_invite_code(uuid, text, int, int) to authenticated;

/** A coach gets a fresh fixed code (the old one stops working at once). */
create or replace function public.renew_coach_code(p_company uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare nm text; code text;
begin
  if not private.is_company_coach(p_company) then raise exception 'not_your_company' using errcode = '42501'; end if;
  select coalesce(nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), 'COACH') into nm from public.profiles p where p.id = (select auth.uid());
  code := private.new_coach_code(nm);
  update public.company_members set coach_code = code where company_id = p_company and user_id = (select auth.uid());
  return code;
end $$;
revoke all on function public.renew_coach_code(uuid) from public, anon;
grant execute on function public.renew_coach_code(uuid) to authenticated;

/**
 * The signed-in person joins the company behind a code: a client profile there (or the old one again), the coach as
 * referring and guiding coach. One account, whatever the number of companies. At most 10 failed tries an hour.
 * Returns { company_id, company, coach, client_id, joined } where joined is false when they were already a client.
 */
create or replace function public.redeem_code(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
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
end $$;
revoke all on function public.redeem_code(text) from public, anon;
grant execute on function public.redeem_code(text) to authenticated;
revoke all on function private.norm_code(text) from public, anon;
