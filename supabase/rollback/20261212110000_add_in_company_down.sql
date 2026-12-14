-- Rollback of 20261212110000_add_in_company.sql: create_coached_athlete without a company, as before.
-- The app must be on a version from before 12 December (it passes p_company otherwise).
begin;
drop function if exists public.create_coached_athlete(text, text, text, text[], uuid);
CREATE OR REPLACE FUNCTION public.create_coached_athlete(p_first_name text, p_last_name text DEFAULT ''::text, p_email text DEFAULT ''::text, p_goals text[] DEFAULT '{}'::text[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid := auth.uid(); aid uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  insert into public.athletes (created_by, first_name, last_name, email)
  values (u, trim(p_first_name), coalesce(trim(p_last_name), ''), coalesce(lower(trim(p_email)), ''))
  returning id into aid;
  insert into public.coach_athletes (coach_id, athlete_id, status, goals) values (u, aid, 'active', coalesce(p_goals, '{}'));
  update public.profiles set is_coach = true where id = u and not is_coach;
  return aid;
end $function$
;
revoke all on function public.create_coached_athlete(text, text, text, text[]) from public, anon;
grant execute on function public.create_coached_athlete(text, text, text, text[]) to authenticated;
do $$ begin if to_regclass('supabase_migrations.schema_migrations') is not null then delete from supabase_migrations.schema_migrations where version = '20261212110000'; end if; end $$;
commit;
