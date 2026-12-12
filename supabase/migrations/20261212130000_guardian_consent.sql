-- Minors (Belgium, decided 2026-12-12; see the verwerkersovereenkomst, art. 11):
--   under 13: a parent or guardian agrees before the account is used (art. 8 GDPR, art. 7 law of 30 July 2018)
--   13 to 17: a parent or guardian agrees before health data is kept (the careful choice: no separate age for art. 9)
-- The person enters their birth date once. A parent agrees through a one-time link the young person shares.
-- Health data of a minor without that agreement is refused by the database itself, whatever the app does.
-- Profiles a coach makes for people without an account are the company's responsibility (agreement on paper).

alter table public.profiles add column birth_date date
  check (birth_date is null or (birth_date >= date '1900-01-01' and birth_date <= current_date));

/** Age in whole years today; null when unknown. */
create or replace function private.age_of(p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select extract(year from age(current_date, birth_date))::int from public.profiles where id = p_user
$$;

/** A young person may not make themselves 18 or older once their birth date says otherwise. */
create or replace function private.guard_birth_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.birth_date is not null and new.birth_date is distinct from old.birth_date
     and extract(year from age(current_date, old.birth_date)) < 18
     and (new.birth_date is null or extract(year from age(current_date, new.birth_date)) >= 18)
     and (select auth.uid()) is not null and current_setting('trainbord.internal', true) is distinct from 'on' then
    raise exception 'A birth date under 18 can only be corrected by Trainbord. Mail us.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_birth_date before update of birth_date on public.profiles for each row execute function private.guard_birth_date();

create table public.guardian_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token_hash text not null unique,
  hint text not null,
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  guardian_name text check (guardian_name is null or char_length(guardian_name) between 2 and 120),
  relation text check (relation is null or relation in ('parent', 'guardian')),
  health boolean not null default false,
  granted_at timestamptz,
  withdrawn_at timestamptz
);
create index on public.guardian_consents (user_id);
alter table public.guardian_consents enable row level security;
create policy gc_select on public.guardian_consents for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.guardian_consents from anon, authenticated;
grant select (id, user_id, hint, requested_at, expires_at, guardian_name, relation, health, granted_at, withdrawn_at) on public.guardian_consents to authenticated;

/** The standing agreement of a parent for this account, if any. */
create or replace function private.guardian_ok(p_user uuid, p_health boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.guardian_consents g where g.user_id = p_user and g.granted_at is not null
                   and g.withdrawn_at is null and (g.health or not p_health))
$$;

/** May health data of this athlete be kept? Adults, unknown ages and profiles without account: yes. Minors: with a parent's agreement. */
create or replace function private.health_allowed(p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select a.user_id is null or coalesce(private.age_of(a.user_id), 18) >= 18 or private.guardian_ok(a.user_id, true)
                     from public.athletes a where a.id = p_athlete), true)
$$;

create or replace function private.guard_minor_health() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a uuid := (to_jsonb(new) ->> 'athlete_id')::uuid;
begin
  if current_setting('trainbord.internal', true) = 'on' then return new; end if;
  if tg_table_name = 'intake_responses'
     and not exists (select 1 from public.intake_questions q where q.id = (to_jsonb(new) ->> 'question_id')::uuid and q.sensitive) then
    return new;
  end if;
  if not private.health_allowed(a) then
    raise exception 'parent_consent_needed: a parent or guardian has to agree before health data of someone under 18 is kept.' using errcode = 'P0001';
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['body_metrics', 'check_ins', 'health_daily', 'health_screenings', 'health_workouts', 'readiness',
                           'intake_responses', 'coach_assessments'] loop
    if to_regclass('public.' || t) is not null then
      execute format('create trigger guard_minor_health before insert or update on public.%I for each row execute function private.guard_minor_health()', t);
    end if;
  end loop;
end $$;

-- under 13 without a parent's agreement: not yet a client of a company
create or replace function private.guard_minor_client() returns trigger
language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  select user_id into u from public.athletes where id = new.athlete_id;
  if u is not null and private.age_of(u) < 13 and not private.guardian_ok(u, false) then
    raise exception 'parent_consent_needed: under 13, a parent or guardian has to agree first.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_minor_client before insert on public.company_clients for each row execute function private.guard_minor_client();

/** What the app needs to know about the signed-in person. */
create or replace function public.my_guardian_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'birth_date', p.birth_date,
    'age', private.age_of(p.id),
    'minor', coalesce(private.age_of(p.id) < 18, false),
    'under13', coalesce(private.age_of(p.id) < 13, false),
    'account_ok', coalesce(private.age_of(p.id), 18) >= 13 or private.guardian_ok(p.id, false),
    'health_ok', coalesce(private.age_of(p.id), 18) >= 18 or private.guardian_ok(p.id, true),
    'consent', (select jsonb_build_object('guardian_name', g.guardian_name, 'relation', g.relation, 'granted_at', g.granted_at, 'health', g.health)
                  from public.guardian_consents g where g.user_id = p.id and g.granted_at is not null and g.withdrawn_at is null
                 order by g.granted_at desc limit 1),
    'pending', (select jsonb_build_object('hint', g.hint, 'expires_at', g.expires_at)
                  from public.guardian_consents g where g.user_id = p.id and g.granted_at is null and g.withdrawn_at is null and g.expires_at > now()
                 order by g.requested_at desc limit 1))
  from public.profiles p where p.id = auth.uid()
$$;
revoke all on function public.my_guardian_status() from public, anon;
grant execute on function public.my_guardian_status() to authenticated;

/** The young person makes a link for a parent (14 days). An older open link stops working. Returns the token once. */
create or replace function public.request_guardian_consent() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; raw text := ''; i int; b bytea := extensions.gen_random_bytes(16);
begin
  if me is null then raise exception 'not signed in'; end if;
  if coalesce(private.age_of(me), 18) >= 18 then raise exception 'Only needed under 18.' using errcode = 'P0001'; end if;
  if (select count(*) from public.guardian_consents where user_id = me and requested_at > now() - interval '1 day') >= 5 then
    raise exception 'You made 5 links today. Use the last one, or try again tomorrow.' using errcode = 'P0001';
  end if;
  for i in 0..15 loop raw := raw || substr(abc, 1 + (get_byte(b, i) % 32), 1); end loop;
  update public.guardian_consents set withdrawn_at = now() where user_id = me and granted_at is null and withdrawn_at is null;
  insert into public.guardian_consents (user_id, token_hash, hint) values (me, encode(extensions.digest(raw, 'sha256'), 'hex'), right(raw, 4));
  return jsonb_build_object('token', raw);
end $$;
revoke all on function public.request_guardian_consent() from public, anon;
grant execute on function public.request_guardian_consent() to authenticated;

create or replace function private.guardian_row(p_token text) returns public.guardian_consents
language sql stable security definer set search_path = '' as $$
  select * from public.guardian_consents where token_hash = encode(extensions.digest(upper(btrim(coalesce(p_token, ''))), 'sha256'), 'hex')
$$;
revoke all on function private.guardian_row(text) from public, anon, authenticated;

/** For the parent's page: just enough to know what they agree to. No sign-in needed. */
create or replace function public.guardian_request_info(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g public.guardian_consents;
begin
  g := private.guardian_row(p_token);
  if g.id is null or (g.withdrawn_at is not null and g.granted_at is null) then return jsonb_build_object('error', 'This link does not work (anymore). Ask for a new one.'); end if;
  if g.granted_at is null and g.expires_at < now() then return jsonb_build_object('error', 'This link has expired. Ask for a new one.'); end if;
  return jsonb_build_object(
    'first_name', coalesce((select nullif(first_name, '') from public.profiles where id = g.user_id), 'Your child'),
    'age', private.age_of(g.user_id),
    'companies', coalesce((select jsonb_agg(c.name order by c.name) from public.company_clients cc join public.athletes a on a.id = cc.athlete_id
                             join public.companies c on c.id = cc.company_id where a.user_id = g.user_id and cc.status <> 'ended'), '[]'::jsonb),
    'granted_at', case when g.withdrawn_at is null then g.granted_at end,
    'health', g.health, 'guardian_name', g.guardian_name);
end $$;
revoke all on function public.guardian_request_info(text) from public;
grant execute on function public.guardian_request_info(text) to anon, authenticated;

/** The parent agrees (or changes their answer) through the link. */
create or replace function public.give_guardian_consent(p_token text, p_name text, p_relation text, p_health boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g public.guardian_consents;
begin
  g := private.guardian_row(p_token);
  if g.id is null or g.withdrawn_at is not null or (g.granted_at is null and g.expires_at < now()) then
    return jsonb_build_object('error', 'This link does not work (anymore). Ask for a new one.');
  end if;
  if auth.uid() = g.user_id then return jsonb_build_object('error', 'A parent or guardian fills this in, not you.'); end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then return jsonb_build_object('error', 'Fill in your name.'); end if;
  if p_relation not in ('parent', 'guardian') then return jsonb_build_object('error', 'Choose parent or guardian.'); end if;
  update public.guardian_consents set guardian_name = left(btrim(p_name), 120), relation = p_relation, health = coalesce(p_health, false),
         granted_at = coalesce(granted_at, now()) where id = g.id;
  perform private.notify(g.user_id, 'guardian_consent', btrim(p_name) || ' agreed', case when p_health then 'You can use all of Trainbord.' else 'Your health data is not kept.' end, '/app/settings');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.give_guardian_consent(text, text, text, boolean) from public;
grant execute on function public.give_guardian_consent(text, text, text, boolean) to anon, authenticated;

/** The parent takes the agreement back through the same link. Health data kept so far stays until the account is deleted. */
create or replace function public.withdraw_guardian_consent(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare g public.guardian_consents;
begin
  g := private.guardian_row(p_token);
  if g.id is null or g.granted_at is null or g.withdrawn_at is not null then return jsonb_build_object('error', 'There is nothing to withdraw with this link.'); end if;
  if auth.uid() = g.user_id then return jsonb_build_object('error', 'A parent or guardian does this, not you.'); end if;
  update public.guardian_consents set withdrawn_at = now() where id = g.id;
  perform private.notify(g.user_id, 'guardian_consent', 'Your parent withdrew their agreement', 'Ask them, or make a new link in Settings.', '/app/settings');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.withdraw_guardian_consent(text) from public;
grant execute on function public.withdraw_guardian_consent(text) to anon, authenticated;

/** For the coaches of a company: is this client a minor, and did a parent agree? Never the birth date itself. */
create or replace function public.client_guardian_status(p_athlete uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid; a int;
begin
  if not private.is_coach_of(p_athlete) then raise exception 'not_your_client' using errcode = '42501'; end if;
  select user_id into u from public.athletes where id = p_athlete;
  if u is null then return jsonb_build_object('known', false, 'no_account', true); end if;
  a := private.age_of(u);
  return jsonb_build_object('known', a is not null, 'minor', coalesce(a < 18, false), 'under13', coalesce(a < 13, false),
    'account_ok', coalesce(a, 18) >= 13 or private.guardian_ok(u, false), 'health_ok', coalesce(a, 18) >= 18 or private.guardian_ok(u, true));
end $$;
revoke all on function public.client_guardian_status(uuid) from public, anon;
grant execute on function public.client_guardian_status(uuid) to authenticated;
