-- Rollback of 20261214100000_reminders_companies.sql: reminders again ignore whether a company is active.
begin;
CREATE OR REPLACE FUNCTION public.due_reminders(p_now timestamp with time zone DEFAULT now())
 RETURNS TABLE(user_id uuid, kind text, title text, body text, url text)
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  return query
  with s as (
    select r.*, (p_now at time zone r.tz) as lt
    from public.reminder_settings r
    where exists (select 1 from public.push_subscriptions p where p.user_id = r.user_id)
  ),
  ci as (
    select s.user_id, (s.lt)::date as d
    from s join public.athletes a on a.user_id = s.user_id
    where s.checkin_on and extract(isodow from s.lt) = s.checkin_dow and extract(hour from s.lt) = s.checkin_hour
      and exists (
        select 1 from public.coach_athletes ca
        where ca.athlete_id = a.id and ca.status = 'active'
          and not exists (select 1 from public.check_ins c where c.coach_athlete_id = ca.id
                          and c.week_start = date_trunc('week', s.lt)::date and c.submitted_at is not null))
  ),
  wo as (
    select s.user_id, (s.lt)::date as d, count(*) as n,
           (array_agg(w.id order by w.scheduled_at))[1] as first_id,
           (array_agg(w.title order by w.scheduled_at))[1] as first_title,
           (array_agg(to_char(w.scheduled_at at time zone s.tz, 'HH24:MI') order by w.scheduled_at))[1] as first_time,
           string_agg(w.title, ', ' order by w.scheduled_at) as titles
    from s join public.athletes a on a.user_id = s.user_id
    join public.workouts w on w.athlete_id = a.id and w.status = 'planned'
      and (w.scheduled_at at time zone s.tz)::date = (s.lt)::date
    where s.workout_on and extract(hour from s.lt) = s.workout_hour
    group by s.user_id, (s.lt)::date
  ),
  due as (
    select ci.user_id, 'checkin'::text as kind, ci.d,
           'Weekly check-in'::text as title, 'How was your week? Your check-in takes about two minutes.'::text as body, '/app'::text as url
    from ci
    union all
    select wo.user_id, 'workout', wo.d,
           case when wo.n = 1 then 'Training today' else wo.n || ' sessions today' end,
           case when wo.n = 1 then wo.first_title || ' at ' || wo.first_time else left(wo.titles, 160) end,
           case when wo.n = 1 then '/app/workout?id=' || wo.first_id else '/app/calendar' end
    from wo
  ),
  claimed as (
    insert into public.reminder_log as l (user_id, kind, on_date)
    select due.user_id, due.kind, due.d from due
    on conflict do nothing
    returning l.user_id, l.kind
  )
  select due.user_id, due.kind, due.title, due.body, due.url
  from due join claimed on claimed.user_id = due.user_id and claimed.kind = due.kind;
end $function$
;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261214100000'; end if; end $$;
commit;
