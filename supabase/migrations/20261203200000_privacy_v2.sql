-- Privacy (GDPR) for the v2 app: consent stored on the profile, and an export of everything that is yours.

-- which version of the privacy statement was accepted and when; separate, explicit consent for health data
-- (art. 9.2.a GDPR: sleep, how you feel, soreness, food, body measurements)
alter table public.profiles add column privacy_version text check (privacy_version is null or char_length(privacy_version) <= 20),
  add column privacy_accepted_at timestamptz,
  add column health_consent_at timestamptz;

-- set by the app only to "now": nobody can backdate a consent
create or replace function private.stamp_consent() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.privacy_accepted_at is distinct from old.privacy_accepted_at and new.privacy_accepted_at is not null then new.privacy_accepted_at := now(); end if;
  if new.health_consent_at is distinct from old.health_consent_at and new.health_consent_at is not null then new.health_consent_at := now(); end if;
  return new;
end $$;
create trigger stamp_consent before update of privacy_accepted_at, health_consent_at on public.profiles
  for each row execute function private.stamp_consent();

-- Everything that belongs to the signed-in user, as one JSON document (right of access and data portability).
-- Rows are found by the columns that tie them to a person: the athlete profile, or the user as owner, coach,
-- creator or sender; child rows (exercises of a workout, items of a diary or plan) follow their parent.
create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  aid uuid := private.my_athlete_id();
  out jsonb;
  t record;
  conds text[];
  rows jsonb;
begin
  if me is null then raise exception 'not signed in'; end if;
  select jsonb_build_object('exported_at', now(), 'account',
    jsonb_strip_nulls(jsonb_build_object('id', x -> 'id', 'email', x -> 'email', 'created_at', x -> 'created_at', 'last_sign_in_at', x -> 'last_sign_in_at')))
    into out from (select to_jsonb(u) as x from auth.users u where u.id = me) s;

  for t in
    select c.table_name, array_agg(c.column_name::text) as cols
    from information_schema.columns c
    join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name in ('athlete_id', 'user_id', 'owner_id', 'coach_id', 'created_by', 'sender_id')
    group by c.table_name order by c.table_name
  loop
    conds := '{}';
    if 'athlete_id' = any(t.cols) and aid is not null then conds := array_append(conds, 'athlete_id = $2'); end if;
    if 'user_id' = any(t.cols) then conds := array_append(conds, 'user_id = $1'); end if;
    if 'owner_id' = any(t.cols) then conds := array_append(conds, 'owner_id = $1'); end if;
    if 'coach_id' = any(t.cols) then conds := array_append(conds, 'coach_id = $1'); end if;
    if 'created_by' = any(t.cols) then conds := array_append(conds, 'created_by = $1'); end if;
    if 'sender_id' = any(t.cols) then conds := array_append(conds, 'sender_id = $1'); end if;
    continue when cardinality(conds) = 0;
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x where %s', t.table_name, array_to_string(conds, ' or '))
      into rows using me, aid;
    if rows <> '[]'::jsonb then out := out || jsonb_build_object(t.table_name, rows); end if;
  end loop;

  out := out || jsonb_build_object('profile', (select to_jsonb(p) from public.profiles p where p.id = me));
  if aid is not null then
    out := out || jsonb_build_object(
      'athlete', (select to_jsonb(a) from public.athletes a where a.id = aid),
      'workout_exercises', (select coalesce(jsonb_agg(to_jsonb(e)), '[]') from public.workout_exercises e join public.workouts w on w.id = e.workout_id where w.athlete_id = aid),
      'food_diary_items', (select coalesce(jsonb_agg(to_jsonb(i)), '[]') from public.food_diary_items i join public.food_diary d on d.id = i.diary_id where d.athlete_id = aid));
  end if;
  return out;
end $$;
revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
