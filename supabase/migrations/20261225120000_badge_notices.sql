-- When a client earns a badge, their coach hears it (a notification, also as a push), to congratulate them.
-- Only when the coach may see every finished training of this client: otherwise the total would tell them about training
-- at another company, or training the client chose not to share.

-- the numbers behind the badges, for one athlete; internal, my_badge_sessions() gives them to the athlete themselves
create or replace function private.badge_sessions(p_athlete uuid)
returns table (id uuid, day date, kg numeric, prs bigint, at timestamptz)
language sql stable security definer set search_path = '' as $$
  with done as (
    select w.id, coalesce(w.started_at, w.scheduled_at, w.ended_at, w.created_at) at
    from public.workouts w where w.athlete_id = p_athlete and w.status = 'completed' and w.purpose is null),
  lifted as (
    select s.workout_id, sum(coalesce(s.load_kg, 0) * coalesce(s.reps, 0)) kg
    from public.workout_sets s join done d on d.id = s.workout_id
    where s.completed and s.kind <> 'warmup' group by 1),
  rec as (
    select r.workout_id, row_number() over (partition by lower(r.exercise_name), r.metric, r.distance_m order by r.achieved_at, r.created_at) n
    from public.personal_records r where r.athlete_id = p_athlete and r.metric <> 'max_load')
  select d.id, (d.at at time zone 'Europe/Brussels')::date, round(coalesce(l.kg, 0)),
         (select count(*) from rec where rec.workout_id = d.id and rec.n > 1), d.at
  from done d left join lifted l on l.workout_id = d.id
$$;
revoke all on function private.badge_sessions(uuid) from public, anon, authenticated;

create or replace function public.my_badge_sessions() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'day', b.day, 'kg', b.kg, 'prs', b.prs) order by b.at), '[]'::jsonb)
  from public.athletes a cross join lateral private.badge_sessions(a.id) b
  where a.user_id = (select auth.uid())
$$;

-- the badges this training earned, as family-goal ("trainings-25"); the goals are the ones in packages/core/src/badges.ts
create or replace function private.badges_of_workout(p_workout uuid, p_athlete uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  with s as (select * from private.badge_sessions(p_athlete)),
  me as (select * from s where id = p_workout),
  t as (select count(*) n, sum(kg) kg, sum(prs) prs from s),
  weeks as (select date_trunc('week', day)::date wk, count(*) n from s group by 1),
  -- weeks in a row with 2 trainings, ending with the week of this one
  good as (select wk, row_number() over (order by wk desc) r from weeks where n >= 2 and wk <= (select date_trunc('week', day)::date from me)),
  run as (select count(*) n from good where wk = (select date_trunc('week', day)::date from me) - (r::int - 1) * 7)
  select coalesce(array_agg(x.k), '{}') from (
    select 'trainings-' || g k from unnest(array[1, 5, 10, 25, 50, 100, 250]) g, t, me where t.n = g
    union all
    select 'records-' || g from unnest(array[1, 5, 10, 25, 50]) g, t, me where t.prs >= g and t.prs - me.prs < g
    union all
    select 'kilos-' || g from unnest(array[1000, 5000, 12000, 40000, 100000, 250000]) g, t, me where t.kg >= g and t.kg - me.kg < g
    union all
    select 'weeks-' || g from unnest(array[2, 4, 8, 12, 26, 52]) g, run, me
    where run.n = g and (select w.n from weeks w where w.wk = date_trunc('week', me.day)::date) = 2
  ) x
$$;
revoke all on function private.badges_of_workout(uuid, uuid) from public, anon, authenticated;

create or replace function private.badge_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ks text[]; k text; l record; n text; what text; lang text; g numeric;
begin
  if new.status <> 'completed' or new.purpose is not null or (tg_op = 'UPDATE' and old.status = 'completed') then return null; end if;
  -- finishing a training must never fail because of a badge
  begin
    if not exists (select 1 from public.coach_athletes ca where ca.athlete_id = new.athlete_id and ca.status = 'active') then return null; end if;
    ks := private.badges_of_workout(new.id, new.athlete_id);
    if cardinality(ks) = 0 then return null; end if;
    select a.first_name into n from public.athletes a where a.id = new.athlete_id;
    for l in
      select ca.id, ca.coach_id, p.locale from public.coach_athletes ca join public.profiles p on p.id = ca.coach_id
      where ca.athlete_id = new.athlete_id and ca.status = 'active'
        and not exists (select 1 from public.athletes a where a.id = new.athlete_id and a.user_id = ca.coach_id)
        and not exists (select 1 from public.workouts w where w.athlete_id = new.athlete_id and w.status = 'completed' and w.purpose is null
                        and not coalesce(w.company_id = ca.company_id
                                         or (w.company_id is null and w.coach_id is null and ca.shares_independent_training), false))
    loop
      lang := coalesce(l.locale, 'nl');
      foreach k in array ks loop
        continue when exists (select 1 from public.notifications x where x.user_id = l.coach_id and x.kind = 'badge'
                              and x.url = '/app?client=' || l.id || '&badge=' || k);
        g := split_part(k, '-', 2)::numeric;
        what := case split_part(k, '-', 1)
          when 'trainings' then g || case lang when 'fr' then ' séance' when 'en' then ' training' else ' training' end
                                  || case when g = 1 then '' when lang = 'nl' then 'en' else 's' end
          when 'weeks' then g || case lang when 'fr' then ' semaines de suite' when 'en' then ' weeks in a row' else ' weken op rij' end
          when 'records' then g || ' record' || case when g = 1 then '' else 's' end
          else g / 1000 || case lang when 'fr' then ' t soulevées' when 'en' then ' t lifted' else ' ton getild' end end;
        perform private.notify(l.coach_id, 'badge', coalesce(nullif(n, ''), 'Trainbord') || ': ' || regexp_replace(what, '\.0+(?= )', ''),
          case lang when 'fr' then 'Nouveau badge. Félicite ton client.' when 'en' then 'A new badge. Congratulate your client.' else 'Een nieuwe badge. Feliciteer je klant.' end,
          '/app?client=' || l.id || '&badge=' || k);
      end loop;
    end loop;
  exception when others then raise warning 'badge_notice: %', sqlerrm;
  end;
  return null;
end $$;
-- after "prs" (triggers run in order of name): the records of this training are in by then
drop trigger if exists zz_badge_notice on public.workouts;
create trigger zz_badge_notice after insert or update of status on public.workouts for each row execute function private.badge_notice();

-- Real supersets: 48 lines that held two exercises in one name become two exercises the client fills in one after the other.
-- (exercises with the labels A1 and A2 belong together; the rest comes after the last one)
with src as (
  select i.*, row_number() over (partition by i.plan_workout_id order by i.position) rn,
    case i.exercise_name when 'Curl + triceps extension (superset)' then 'Biceps curl' when 'Superset: hammer curls + overhead triceps extension' then 'Hammer curls' else 'Push-ups' end a,
    case i.exercise_name when 'Superset: push-ups + inverted rows' then 'Inverted row' else 'Overhead triceps extension' end b
  from public.plan_items i where i.exercise_name in ('Curl + triceps extension (superset)', 'Superset: hammer curls + overhead triceps extension', 'Superset: push-ups + inverted rows')),
second as (
  insert into public.plan_items (plan_workout_id, position, exercise_name, group_label, sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, tempo, notes)
  select plan_workout_id, position + rn, b, chr(64 + rn::int) || '2', sets, reps_min, reps_max, load_kg, load_pct_1rm, rpe, rest_s, tempo, '' from src returning id),
moved as (
  select p.id, p.position + (select count(*) from src where src.plan_workout_id = p.plan_workout_id and src.position < p.position) pos, src.a, src.rn
  from public.plan_items p left join src on src.id = p.id where p.plan_workout_id in (select plan_workout_id from src))
update public.plan_items i set position = m.pos, exercise_name = coalesce(m.a, i.exercise_name),
  group_label = case when m.a is null then i.group_label else chr(64 + m.rn::int) || '1' end,
  rest_s = case when m.a is null then i.rest_s else 0 end, notes = case when m.a is null then i.notes else '' end
from moved m where i.id = m.id;

insert into public.exercise_aliases (alias, exercise_id)
select a, e.id from public.exercises e, unnest(array['biceps curl', 'biceps curls']) a where e.owner_id is null and e.name = 'Staande biceps curl met dumbbells'
on conflict (alias) do nothing;
