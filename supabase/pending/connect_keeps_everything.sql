-- NOT APPLIED YET: waits for Tommy's go-ahead. Move to supabase/migrations when it is applied.
-- A coach can work with a client before that client has an account. When the client accepts the personal invite, everything
-- the coach already kept has to come along. Until now that failed for a client with test photos or a session pass, and
-- the intake, health check, training maxes, class bookings and technique videos were lost. Files stay where they are
-- in storage (<old profile>/...); athlete_moves remembers which profile that folder belongs to now.
create table private.athlete_moves (
  old_id     uuid primary key,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  moved_at   timestamptz not null default now()
);
create index on private.athlete_moves (athlete_id);
alter table private.athlete_moves enable row level security;
revoke all on private.athlete_moves from public, anon, authenticated;

create or replace function private.athlete_now(p_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.athlete_id from private.athlete_moves m where m.old_id = p_id), p_id)
$$;
revoke all on function private.athlete_now(uuid) from public, anon;
grant execute on function private.athlete_now(uuid) to authenticated, service_role;

create or replace function private.video_athlete(p_name text) returns uuid
language sql stable set search_path = '' as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then private.athlete_now(split_part(p_name, '/', 1)::uuid) end
$$;

create or replace function private.assessment_photos() returns trigger
language plpgsql set search_path = '' as $$
declare p text;
begin
  if cardinality(new.photos) > 0 and new.kind <> 'screening' then
    raise exception 'Only a screening has photos';
  end if;
  foreach p in array new.photos loop
    if p !~ ('^[0-9a-f-]{36}/' || new.id::text || '/[a-z_]{2,12}-[A-Za-z0-9._-]{1,80}$') or private.video_athlete(p) is distinct from new.athlete_id then
      raise exception 'A photo of this screening must be in its own folder';
    end if;
  end loop;
  return new;
end $$;

create or replace function private.test_result_photos() returns trigger
language plpgsql set search_path = '' as $$
declare p text;
begin
  foreach p in array new.photos loop
    if p !~ ('^[0-9a-f-]{36}/' || new.id::text || '/[A-Za-z0-9._-]{1,80}$') or private.video_athlete(p) is distinct from new.athlete_id then
      raise exception 'A photo of this result must be in its own folder';
    end if;
  end loop;
  return new;
end $$;

create or replace function private.workout_video_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.workouts w where w.id = new.workout_id and w.athlete_id = new.athlete_id) then
    raise exception 'This session belongs to another athlete';
  end if;
  if private.video_athlete(new.path) is distinct from new.athlete_id or split_part(new.path, '/', 2) <> new.workout_id::text then
    raise exception 'The video is not in this session''s folder';
  end if;
  if tg_op = 'UPDATE' then
    if new.path <> old.path or new.workout_id <> old.workout_id or (new.athlete_id <> old.athlete_id and new.athlete_id <> private.athlete_now(old.athlete_id)) then raise exception 'A video cannot be moved'; end if;
    if new.coach_comment is distinct from old.coach_comment then
      if not private.is_coach_of(new.athlete_id) then raise exception 'Only the coach writes feedback'; end if;
      new.commented_at := now();
    end if;
    if new.note is distinct from old.note and not private.is_self(new.athlete_id) then raise exception 'Only the athlete writes the note'; end if;
  elsif new.coach_comment <> '' then
    raise exception 'Feedback comes after the upload';
  end if;
  return new;
end $$;

create or replace function private.check_intake_response() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.intake_questions q where q.id = new.question_id and q.company_id = new.company_id) then
    raise exception 'question of another company' using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and current_setting('trainbord.internal', true) = 'on' then return new; end if;   -- moved to the client's account: who answered stays
  new.answered_by := coalesce((select auth.uid()), new.answered_by);
  new.answered_at := now();
  return new;
end $$;

create or replace function private.guard_check_in() returns trigger
language plpgsql security definer set search_path = '' as $$
declare coach uuid;
begin
  if (select auth.uid()) is null or current_setting('trainbord.internal', true) = 'on' then return new; end if;
  select ca.coach_id into coach from public.coach_athletes ca where ca.id = old.coach_athlete_id;
  new.coach_athlete_id := old.coach_athlete_id; new.athlete_id := old.athlete_id; new.week_start := old.week_start;
  if (select auth.uid()) = coach then
    new.sleep_quality := old.sleep_quality; new.energy := old.energy; new.stress := old.stress; new.soreness := old.soreness;
    new.motivation := old.motivation; new.nutrition_adherence := old.nutrition_adherence;
    new.training_adherence := old.training_adherence; new.bodyweight_kg := old.bodyweight_kg; new.wins := old.wins;
    new.struggles := old.struggles; new.questions := old.questions; new.answers := old.answers; new.submitted_at := old.submitted_at;
    if new.coach_response is distinct from old.coach_response and new.reviewed_at is null then new.reviewed_at := now(); end if;
  else
    new.coach_response := old.coach_response; new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end $$;

create or replace function public.accept_coach_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); i public.coach_invites; l public.coach_athletes; me uuid; ph public.athletes; t text; r record;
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
  perform set_config('trainbord.system', 'on', true);
  if l.athlete_id <> me then
    if ph.user_id is not null then raise exception 'This invite belongs to another account.'; end if;
    if exists (select 1 from public.coach_athletes where coach_id = l.coach_id and athlete_id = me and id <> l.id) then
      raise exception 'You are already connected to this coach.';
    end if;
    insert into private.athlete_moves (old_id, athlete_id) values (ph.id, me);
    -- the company profile: keep the one the person already has there, else move the placeholder's
    if exists (select 1 from public.company_clients where company_id = l.company_id and athlete_id = me) then
      delete from public.company_clients where company_id = l.company_id and athlete_id = ph.id;
    else
      update public.company_clients set athlete_id = me where athlete_id = ph.id and company_id = l.company_id;
    end if;
    -- what the coach filled in goes where the person left it empty (before the link moves: the welcome message uses the name)
    update public.athletes a set birth_date = coalesce(a.birth_date, ph.birth_date),
                                 sex        = case when a.sex = '' then ph.sex else a.sex end,
                                 height_cm  = coalesce(a.height_cm, ph.height_cm),
                                 phone      = case when a.phone = '' then ph.phone else a.phone end,
                                 first_name = case when a.first_name in ('', 'Athlete') then ph.first_name else a.first_name end,
                                 last_name  = case when a.last_name = '' then ph.last_name else a.last_name end,
                                 sports     = case when cardinality(a.sports) = 0 then ph.sports else a.sports end,
                                 level      = case when a.level = '' then ph.level else a.level end,
                                 goal       = case when a.goal = '' then ph.goal else a.goal end,
                                 training_days   = case when cardinality(a.training_days) = 0 then ph.training_days else a.training_days end,
                                 session_minutes = coalesce(a.session_minutes, ph.session_minutes),
                                 equipment       = case when cardinality(a.equipment) = 0 then ph.equipment else a.equipment end,
                                 limitations     = case when a.limitations = '' then ph.limitations else a.limitations end
      where a.id = me;
    update public.coach_athletes    set athlete_id = me where id = l.id;
    update public.workouts          set athlete_id = me where athlete_id = ph.id;
    -- every other table that belongs to a client, also ones added later; what the person already has themselves stays theirs
    for t in select c.conrelid::regclass::text from pg_catalog.pg_constraint c join pg_catalog.pg_class k on k.oid = c.conrelid
             where c.contype = 'f' and c.confrelid = 'public.athletes'::regclass and k.relnamespace = 'public'::regnamespace
               and k.relname not in ('coach_athletes', 'company_clients', 'workouts') order by 1 loop
      for r in execute format('select x.ctid as at from %s x where x.athlete_id = $1', t) using ph.id loop
        begin
          execute format('update %s x set athlete_id = $1 where x.ctid = $2', t) using me, r.at;
        exception when unique_violation then null;
        end;
      end loop;
    end loop;
    delete from public.athletes where id = ph.id;
  end if;

  update public.coach_athletes set status = 'active', ended_at = null where id = l.id;
  update public.coach_invites set used_at = now(), used_by = u where id = i.id;
  perform set_config('trainbord.internal', 'off', true);
  perform set_config('trainbord.system', 'off', true);
  return l.id;
end $$;
