-- Your own Bella, a break from the program, training buddies, notices for technique videos and the coach's Monday report.

-- ── 1. your own Bella: how she looks and what she is called. Only for the person (and what buddies see through my_buddies) ──
create or replace function private.bella_ok(b jsonb) returns boolean language sql immutable set search_path = '' as $$
  select b is null or (jsonb_typeof(b) = 'object' and pg_column_size(b) < 600
    and not exists (select 1 from jsonb_each(b) e where not case e.key
      when 'name' then jsonb_typeof(e.value) = 'string' and (e.value #>> '{}') ~ '^[[:alpha:]][[:alpha:] ''’-]{0,13}$'
      when 'main' then (e.value #>> '{}') ~ '^#[0-9a-fA-F]{6}$'
      when 'bell' then (e.value #>> '{}') ~ '^#[0-9a-fA-F]{6}$'
      when 'head' then (e.value #>> '{}') in ('band', 'cap', 'beanie')
      when 'extra' then (e.value #>> '{}') in ('bow', 'flower', 'crown', 'phones')
      when 'eyes' then (e.value #>> '{}') in ('lashes', 'glasses', 'shades')
      when 'blush' then jsonb_typeof(e.value) = 'boolean'
      else false end))
$$;
alter table public.profiles add column bella jsonb check (private.bella_ok(bella));
grant execute on function private.bella_ok(jsonb) to authenticated;
grant update (bella) on public.profiles to authenticated;

-- ── 2. a break: the program and the sessions planned from it move up by whole weeks, the first training after it is lighter ──
create table public.athlete_pauses (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  from_day date not null default current_date,
  back_on date not null,
  weeks int not null check (weeks between 1 and 9),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.athlete_pauses (athlete_id, back_on desc);
alter table public.athlete_pauses enable row level security;
revoke all on public.athlete_pauses from public, anon, authenticated;
grant select on public.athlete_pauses to authenticated;
create policy ap_select on public.athlete_pauses for select to authenticated using (private.is_self(athlete_id) or private.is_coach_of(athlete_id));

/** Moves the active programs and the person's own planned sessions of them; appointments with a coach stay where they are. */
create or replace function private.move_programs(p_athlete uuid, p_from date, p_weeks int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('trainbord.system', 'on', true);
  update public.workouts w set scheduled_at = ((w.scheduled_at at time zone 'Europe/Brussels') + make_interval(days => 7 * p_weeks)) at time zone 'Europe/Brussels'
   where w.athlete_id = p_athlete and w.status = 'planned' and w.format = 'self' and w.started_at is null
     and (w.scheduled_at at time zone 'Europe/Brussels')::date >= p_from
     and exists (select 1 from public.plan_assignments a where a.id = w.assignment_id and a.status = 'active');
  update public.plan_assignments set start_date = start_date + 7 * p_weeks where athlete_id = p_athlete and status = 'active';
  perform set_config('trainbord.system', 'off', true);
end $$;
revoke all on function private.move_programs(uuid, date, int) from public, anon, authenticated;

create or replace function public.start_pause(p_back date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.my_athlete_id(); today date := (now() at time zone 'Europe/Brussels')::date; n int; l record; lang text; who text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform 1 from public.athletes where id = me for update;
  if p_back is null or p_back <= today or p_back > today + 60 then raise exception 'Choose a day in the next two months.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.athlete_pauses where athlete_id = me and ended_at is null and back_on > today) then raise exception 'You already have a break.' using errcode = 'P0001'; end if;
  n := greatest(1, ceil((p_back - today - 2) / 7.0)::int);
  perform private.move_programs(me, today, n);
  update public.plan_assignments set next_adjust = jsonb_build_object('lighter', true, 'pause', true) where athlete_id = me and status = 'active' and next_adjust is null;
  insert into public.athlete_pauses (athlete_id, from_day, back_on, weeks) values (me, today, p_back, n);
  for l in select ca.id, ca.coach_id, coalesce(p.locale, 'nl') loc from public.coach_athletes ca join public.profiles p on p.id = ca.coach_id
           where ca.athlete_id = me and ca.status = 'active' and ca.coach_id <> (select auth.uid()) loop
    lang := l.loc; select coalesce(nullif(btrim(first_name), ''), 'Trainbord') into who from public.athletes where id = me;
    perform private.notify(l.coach_id, 'client_pause', case lang when 'fr' then who || ' fait une pause' when 'en' then who || ' takes a break' else who || ' neemt een pauze' end,
      case lang when 'fr' then 'De retour le ' when 'en' then 'Back on ' else 'Terug op ' end || to_char(p_back, 'DD/MM') || '.', '/app/athletes/view?id=' || l.id);
  end loop;
  return jsonb_build_object('weeks', n, 'back_on', p_back);
end $$;

/** Back earlier than planned: whole weeks that were not needed go back. */
create or replace function public.end_pause() returns int
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.my_athlete_id(); today date := (now() at time zone 'Europe/Brussels')::date; p public.athlete_pauses; n int;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into p from public.athlete_pauses where athlete_id = me and ended_at is null and back_on > today order by created_at desc limit 1 for update;
  if not found then return 0; end if;
  n := case when today = p.from_day then p.weeks else least(p.weeks, (p.back_on - today) / 7) end;
  if n > 0 then perform private.move_programs(me, today, -n); end if;
  if today = p.from_day then   -- a mistake: as if it never happened
    update public.plan_assignments set next_adjust = null where athlete_id = me and status = 'active' and (next_adjust ->> 'pause')::boolean;
    delete from public.athlete_pauses where id = p.id;
  else update public.athlete_pauses set ended_at = now(), back_on = today where id = p.id; end if;
  return n;
end $$;
revoke all on function public.start_pause(date), public.end_pause() from public, anon;
grant execute on function public.start_pause(date), public.end_pause() to authenticated;

-- a lighter first session after a break is not a message from the coach
create or replace function public.apply_next_adjust(p_workout uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a uuid; adj jsonb; ath uuid;
begin
  select w.assignment_id, w.athlete_id into a, ath from public.workouts w where w.id = p_workout and w.status in ('planned', 'in_progress');
  if a is null or not (private.is_self(ath) or exists (select 1 from public.workouts w where w.id = p_workout and private.coaches_row(w.company_id, w.athlete_id))) then return false; end if;
  select next_adjust into adj from public.plan_assignments where id = a for update;
  if adj is null then return false; end if;
  if (adj->>'lighter')::boolean then
    update public.workout_exercises set target = private.lighter_target(target) where workout_id = p_workout;
  end if;
  if not coalesce((adj->>'pause')::boolean, false) then
    update public.workouts set coach_feedback = coalesce(nullif(adj->>'note', ''), 'Lighter session: one set less and a bit less weight. Listen to your body.') where id = p_workout;
  end if;
  update public.plan_assignments set next_adjust = null where id = a;
  return true;
end $$;

-- ── 3. training buddies: two adults who both said yes see each other's first name, Bella and training days of this week ──
create table public.training_buddies (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references auth.users (id) on delete cascade,
  b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (a < b), unique (a, b)
);
create index on public.training_buddies (b);
create table public.buddy_invites (
  token_hash text primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  plan_id uuid references public.plans (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  used_at timestamptz
);
create index on public.buddy_invites (from_user, created_at);
create index on public.buddy_invites (plan_id);
create table public.buddy_claps (
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  day date not null default current_date,
  primary key (from_user, to_user, day)
);
create index on public.buddy_claps (to_user);
alter table public.training_buddies enable row level security;
alter table public.buddy_invites enable row level security;
alter table public.buddy_claps enable row level security;
revoke all on public.training_buddies, public.buddy_invites, public.buddy_claps from public, anon, authenticated;   -- only through the functions below

create or replace function public.create_buddy_invite(p_plan uuid default null) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text := encode(extensions.gen_random_bytes(18), 'hex');
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if coalesce(private.age_of(u), 0) < 18 then raise exception 'Training buddies are for people of 18 and older.' using errcode = 'P0001'; end if;
  if (select count(*) from public.buddy_invites where from_user = u and created_at > now() - interval '1 day') >= 20 then raise exception 'That is a lot of invites for one day. Try again tomorrow.' using errcode = 'P0001'; end if;
  if p_plan is not null and not exists (select 1 from public.plans where id = p_plan and is_public and archived_at is null) then p_plan := null; end if;
  delete from public.buddy_invites where from_user = u and (used_at is not null or expires_at < now());
  insert into public.buddy_invites (token_hash, from_user, plan_id) values (encode(extensions.digest(t, 'sha256'), 'hex'), u, p_plan);
  return t;
end $$;

/** Who invites you, before you say yes. Whoever has the link may read this. */
create or replace function public.buddy_invite_info(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', coalesce(nullif(btrim(p.first_name), ''), '?'), 'plan_id', pl.id, 'plan', pl.title, 'mine', i.from_user = (select auth.uid()))
  from public.buddy_invites i join public.profiles p on p.id = i.from_user left join public.plans pl on pl.id = i.plan_id
  where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') and i.used_at is null and i.expires_at > now()
$$;

create or replace function public.accept_buddy_invite(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); i public.buddy_invites; n text; lang text;
begin
  if u is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into i from public.buddy_invites where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') for update;
  if not found or i.used_at is not null or i.expires_at < now() then raise exception 'This invite does not work anymore. Ask for a new link.' using errcode = 'P0001'; end if;
  if i.from_user = u then raise exception 'This is your own link. Send it to somebody else.' using errcode = 'P0001'; end if;
  if coalesce(private.age_of(u), 0) < 18 then raise exception 'Training buddies are for people of 18 and older.' using errcode = 'P0001'; end if;
  if (select count(*) from public.training_buddies where u in (a, b)) >= 20 or (select count(*) from public.training_buddies where i.from_user in (a, b)) >= 20 then raise exception 'Twenty training buddies is the most.' using errcode = 'P0001'; end if;
  insert into public.training_buddies (a, b) values (least(u, i.from_user), greatest(u, i.from_user)) on conflict do nothing;
  update public.buddy_invites set used_at = now() where token_hash = i.token_hash;
  select coalesce(nullif(btrim(first_name), ''), '?') into n from public.profiles where id = u;
  select coalesce(locale, 'nl') into lang from public.profiles where id = i.from_user;
  perform private.notify(i.from_user, 'buddy', case lang when 'fr' then n || ' s''entraîne avec toi' when 'en' then n || ' trains along with you' else n || ' traint met je mee' end,
    case lang when 'fr' then 'Vous voyez maintenant vos jours d''entraînement.' when 'en' then 'You now see each other''s training days.' else 'Jullie zien nu van elkaar welke dagen jullie trainen.' end, '/app/progress#buddies');
  return jsonb_build_object('plan_id', i.plan_id);
end $$;

create or replace function public.my_buddies() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() u), monday as (select date_trunc('week', now() at time zone 'Europe/Brussels')::date d)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', coalesce(nullif(btrim(p.first_name), ''), '?'), 'bella', p.bella,
           'days', (select coalesce(jsonb_agg(distinct extract(isodow from (coalesce(w.started_at, w.scheduled_at) at time zone 'Europe/Brussels'))::int), '[]')
                    from public.athletes a join public.workouts w on w.athlete_id = a.id, monday
                    where a.user_id = p.id and w.status = 'completed' and w.purpose is null and (coalesce(w.started_at, w.scheduled_at) at time zone 'Europe/Brussels')::date >= monday.d),
           'clapped', exists (select 1 from public.buddy_claps c where c.from_user = me.u and c.to_user = p.id and c.day = (now() at time zone 'Europe/Brussels')::date)) order by t.created_at), '[]')
  from me join public.training_buddies t on me.u in (t.a, t.b) join public.profiles p on p.id = case when t.a = me.u then t.b else t.a end
$$;

create or replace function public.clap_buddy(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); other uuid; n text; lang text;
begin
  select case when a = u then b else a end into other from public.training_buddies where id = p_id and u in (a, b);
  if other is null then raise exception 'not_found' using errcode = '42501'; end if;
  insert into public.buddy_claps (from_user, to_user, day) values (u, other, (now() at time zone 'Europe/Brussels')::date) on conflict do nothing;
  if not found then return; end if;   -- one a day
  delete from public.buddy_claps where from_user = u and day < current_date - 7;
  select coalesce(nullif(btrim(first_name), ''), '?') into n from public.profiles where id = u;
  select coalesce(locale, 'nl') into lang from public.profiles where id = other;
  perform private.notify(other, 'buddy_clap', case lang when 'fr' then n || ' t''encourage' when 'en' then n || ' cheers you on' else n || ' moedigt je aan' end,
    case lang when 'fr' then 'Continue comme ça !' when 'en' then 'Keep it up!' else 'Goed bezig, doe zo voort!' end, '/app/progress#buddies');
end $$;

create or replace function public.remove_buddy(p_id uuid) returns void
language sql security definer set search_path = '' as $$ delete from public.training_buddies where id = p_id and (select auth.uid()) in (a, b) $$;

revoke all on function public.create_buddy_invite(uuid), public.buddy_invite_info(text), public.accept_buddy_invite(text), public.my_buddies(), public.clap_buddy(uuid), public.remove_buddy(uuid) from public, anon;
grant execute on function public.create_buddy_invite(uuid), public.accept_buddy_invite(text), public.my_buddies(), public.clap_buddy(uuid), public.remove_buddy(uuid) to authenticated;
grant execute on function public.buddy_invite_info(text) to anon, authenticated;

-- ── 4. a technique video: the coach hears about it, and the client hears when there is feedback ──
create or replace function private.video_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l record; u uuid; lang text; n text;
begin
  begin
    if tg_op = 'INSERT' then
      select coalesce(nullif(btrim(first_name), ''), 'Trainbord') into n from public.athletes where id = new.athlete_id;
      for l in select distinct ca.coach_id, coalesce(p.locale, 'nl') loc from public.coach_athletes ca join public.profiles p on p.id = ca.coach_id
               where ca.athlete_id = new.athlete_id and ca.status = 'active' and ca.company_id is not distinct from coalesce(new.company_id, ca.company_id) and ca.coach_id is distinct from (select auth.uid()) loop
        perform private.notify(l.coach_id, 'video', case l.loc when 'fr' then 'Vidéo technique de ' when 'en' then 'Technique video from ' else 'Techniekvideo van ' end || n, new.exercise_name, '/app/workout?id=' || new.workout_id || '#h-videos');
      end loop;
    elsif new.coach_comment is distinct from old.coach_comment and new.coach_comment <> '' then
      select a.user_id, coalesce(p.locale, 'nl') into u, lang from public.athletes a left join public.profiles p on p.id = a.user_id where a.id = new.athlete_id;
      if u is not null and u is distinct from (select auth.uid()) then
        perform private.notify(u, 'video', case lang when 'fr' then 'Retour sur ta vidéo' when 'en' then 'Feedback on your video' else 'Feedback op je video' end, new.coach_comment, '/app/workout?id=' || new.workout_id || '#h-videos');
      end if;
    end if;
  exception when others then raise warning 'video_notice: %', sqlerrm;
  end;
  return null;
end $$;
revoke all on function private.video_notice() from public, anon, authenticated;
create trigger zz_video_notice after insert or update of coach_comment on public.workout_videos for each row execute function private.video_notice();

-- ── 5. Monday morning: the coach's report of last week is ready ──
create or replace function private.monday_reports() returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in
    select ca.coach_id, coalesce(p.locale, 'nl') loc, count(distinct ca.athlete_id) clients,
           count(distinct ca.athlete_id) filter (where exists (select 1 from public.workouts w where w.athlete_id = ca.athlete_id and w.status = 'completed'
             and (w.company_id = ca.company_id or (w.company_id is null and ca.shares_independent_training)) and coalesce(w.started_at, w.scheduled_at) > now() - interval '7 days')) trained
    from public.coach_athletes ca join public.profiles p on p.id = ca.coach_id
    where ca.status = 'active' and not exists (select 1 from public.athletes a where a.id = ca.athlete_id and a.user_id = ca.coach_id)
      and not exists (select 1 from public.companies c where c.id = ca.company_id and c.status <> 'active')
    group by 1, 2
  loop
    continue when exists (select 1 from public.notifications x where x.user_id = r.coach_id and x.kind = 'week_report' and x.created_at > now() - interval '3 days');
    perform private.notify(r.coach_id, 'week_report', case r.loc when 'fr' then 'Votre aperçu de la semaine' when 'en' then 'Your week in one view' else 'Je weekoverzicht' end,
      case r.loc when 'fr' then r.trained || ' clients sur ' || r.clients || ' se sont entraînés la semaine dernière.' when 'en' then r.trained || ' of ' || r.clients || ' clients trained last week.'
        else r.trained || ' van ' || r.clients || case when r.clients = 1 then ' klant' else ' klanten' end || ' trainden vorige week.' end, '/app#week');
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function private.monday_reports() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('trainbord-monday', '30 6 * * 1', 'select private.monday_reports()');
  end if;
end $$;
