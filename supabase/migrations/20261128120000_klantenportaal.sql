-- Trainbord: klantenportaal
-- Plak dit volledig in Supabase → SQL Editor → New query, en klik op Run.
create table if not exists public.client_invites (
  token text primary key,
  trainer_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null
);
create index if not exists client_invites_client_idx on public.client_invites(client_id);
alter table public.client_invites enable row level security;
drop policy if exists ci_trainer_sel on public.client_invites;
drop policy if exists ci_trainer_del on public.client_invites;
create policy ci_trainer_sel on public.client_invites for select to authenticated using (trainer_id = (select auth.uid()));
create policy ci_trainer_del on public.client_invites for delete to authenticated using (trainer_id = (select auth.uid()));

create table if not exists public.client_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  client_id uuid not null unique references public.clients(id) on delete cascade,
  trainer_id uuid not null references auth.users(id) on delete cascade,
  email text not null default '',
  linked_at timestamptz not null default now()
);
create index if not exists client_links_trainer_idx on public.client_links(trainer_id);
alter table public.client_links enable row level security;
drop policy if exists cl_sel on public.client_links;
drop policy if exists cl_trainer_del on public.client_links;
create policy cl_sel on public.client_links for select to authenticated using (trainer_id = (select auth.uid()) or user_id = (select auth.uid()));
create policy cl_trainer_del on public.client_links for delete to authenticated using (trainer_id = (select auth.uid()));

alter table public.sessions add column if not exists logged_by text not null default 'trainer' check (logged_by in ('trainer','client'));

create or replace function public.create_client_invite(p_client uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(18), 'hex');
begin
  if auth.uid() is null then raise exception 'niet ingelogd'; end if;
  if not exists (select 1 from public.clients where id = p_client and trainer_id = auth.uid()) then raise exception 'onbekende klant'; end if;
  delete from public.client_invites where client_id = p_client and used_at is null;
  insert into public.client_invites(token, trainer_id, client_id) values (t, auth.uid(), p_client);
  return t;
end $$;

create or replace function public.portal_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('client_id', l.client_id, 'first_name', c.first_name,
    'trainer', coalesce(nullif(trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),''), u.raw_user_meta_data->>'name', 'je trainer'),
    'business', coalesce(p.business,''), 'trainer_phone', coalesce(p.phone,''))
  from public.client_links l join public.clients c on c.id = l.client_id
  left join public.trainer_profiles p on p.trainer_id = l.trainer_id
  left join auth.users u on u.id = l.trainer_id
  where l.user_id = auth.uid()
$$;

create or replace function public.accept_client_invite(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i record; u uuid := auth.uid(); em text;
begin
  if u is null then raise exception 'niet ingelogd'; end if;
  select * into i from public.client_invites where token = p_token for update;
  if not found then raise exception 'Deze uitnodiging bestaat niet (meer).'; end if;
  if i.used_at is not null and i.used_by is distinct from u then raise exception 'Deze uitnodiging is al gebruikt.'; end if;
  if i.expires_at < now() then raise exception 'Deze uitnodiging is verlopen. Vraag je trainer om een nieuwe.'; end if;
  if i.trainer_id = u then raise exception 'Je kan je eigen uitnodiging niet aanvaarden: log in met het account van je klant.'; end if;
  if exists (select 1 from public.client_links where user_id = u and client_id <> i.client_id) then raise exception 'Dit account is al gekoppeld aan een andere trainer.'; end if;
  select email into em from auth.users where id = u;
  delete from public.client_links where client_id = i.client_id and user_id <> u;
  insert into public.client_links(user_id, client_id, trainer_id, email) values (u, i.client_id, i.trainer_id, coalesce(em,''))
    on conflict (user_id) do update set client_id = excluded.client_id, trainer_id = excluded.trainer_id, email = excluded.email, linked_at = now();
  update public.client_invites set used_at = now(), used_by = u where token = p_token;
  return public.portal_me();
end $$;

create or replace function public.portal_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare l record; c record; res jsonb;
begin
  select * into l from public.client_links where user_id = auth.uid();
  if not found then return null; end if;
  select * into c from public.clients where id = l.client_id;
  select jsonb_build_object(
    'me', public.portal_me(),
    'client', jsonb_build_object('id', c.id, 'first_name', c.first_name, 'goals', c.goals, 'sex', c.sex, 'measures', c.measures, 'program_id', c.program_id, 'template_ids', c.template_ids),
    'program', (select jsonb_build_object('id', p.id, 'name', p.name, 'description', p.description, 'workouts', p.workouts) from public.programs p where p.id = c.program_id and p.trainer_id = l.trainer_id),
    'templates', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'description', t.description, 'exercises', t.exercises)) from public.templates t where t.id = any(c.template_ids) and t.trainer_id = l.trainer_id), '[]'::jsonb),
    'sessions', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'status', s.status, 'name', s.name, 'duo', cardinality(s.client_ids) > 1,
        'planned_at', s.planned_at, 'started_at', s.started_at, 'ended_at', s.ended_at,
        'program_id', s.program_id, 'workout_index', s.workout_index, 'template_id', s.template_id, 'logged_by', s.logged_by,
        'exercises', (select coalesce(jsonb_agg(jsonb_build_object('n', e->'n', 'sets', e->'sets', 'reps', e->'reps', 'kg', e->'kg', 'rest', e->'rest', 'note', e->'note',
                        'log', jsonb_build_object(c.id::text, coalesce(e->'log'->(c.id::text), '[]'::jsonb)))), '[]'::jsonb)
                      from jsonb_array_elements(s.exercises) e)
      ) order by coalesce(s.started_at, s.planned_at)) from public.sessions s
      where s.trainer_id = l.trainer_id and c.id = any(s.client_ids) and s.status in ('planned','done')), '[]'::jsonb)
  ) into res;
  return res;
end $$;

create or replace function public.portal_log_session(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l record; nid uuid := gen_random_uuid(); ex jsonb := coalesce(p->'exercises','[]'::jsonb); st timestamptz; en timestamptz;
  pid uuid := nullif(p->>'program_id','')::uuid; tid uuid := nullif(p->>'template_id','')::uuid;
begin
  select * into l from public.client_links where user_id = auth.uid();
  if not found then raise exception 'geen klantaccount'; end if;
  if jsonb_typeof(ex) <> 'array' or jsonb_array_length(ex) > 40 or pg_column_size(ex) > 200000 then raise exception 'ongeldige training'; end if;
  if pid is not null and not exists (select 1 from public.programs where id = pid and trainer_id = l.trainer_id) then pid := null; end if;
  if tid is not null and not exists (select 1 from public.templates where id = tid and trainer_id = l.trainer_id) then tid := null; end if;
  st := least(now(), coalesce(nullif(p->>'started_at','')::timestamptz, now()));
  en := least(now(), greatest(st, coalesce(nullif(p->>'ended_at','')::timestamptz, now())));
  select coalesce(jsonb_agg(jsonb_build_object('n', left(e->>'n',120), 'sets', e->'sets', 'reps', e->'reps', 'kg', e->'kg', 'rest', coalesce(e->'rest','0'::jsonb), 'note', left(coalesce(e->>'note',''),300),
      'log', jsonb_build_object(l.client_id::text, coalesce(e->'log'->(l.client_id::text), '[]'::jsonb)), 'cn', '{}'::jsonb)), '[]'::jsonb)
    into ex from jsonb_array_elements(ex) e;
  insert into public.sessions(id, trainer_id, status, name, client_ids, program_id, workout_index, template_id, started_at, ended_at, exercises, logged_by)
  values (nid, l.trainer_id, 'done', left(coalesce(nullif(p->>'name',''),'Thuistraining'),140), array[l.client_id], pid,
          case when pid is null then null else nullif(p->>'workout_index','')::int end, tid, st, en, ex, 'client');
  return nid;
end $$;

revoke all on function public.create_client_invite(uuid), public.accept_client_invite(text), public.portal_me(), public.portal_data(), public.portal_log_session(jsonb) from public, anon;
grant execute on function public.create_client_invite(uuid), public.accept_client_invite(text), public.portal_me(), public.portal_data(), public.portal_log_session(jsonb) to authenticated;
