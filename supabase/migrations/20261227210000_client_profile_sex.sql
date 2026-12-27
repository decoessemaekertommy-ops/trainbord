-- The coach can also save the sex of a client with the sport profile (used for a first weight per exercise).
-- Left out or not valid: what is there stays.
create or replace function public.save_client_profile(p_athlete uuid, p jsonb) returns void language plpgsql security definer set search_path to '' as $function$
begin
  if (select auth.uid()) is null or not private.is_coach_of(p_athlete) then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.athletes a set
    sports = coalesce((select array_agg(x order by o) from jsonb_array_elements_text(p -> 'sports') with ordinality t(x, o)), '{}'),
    level = coalesce(p ->> 'level', ''),
    goal = left(btrim(coalesce(p ->> 'goal', '')), 300),
    training_days = coalesce((select array_agg(distinct x::smallint order by x::smallint) from jsonb_array_elements_text(p -> 'training_days') x), '{}'),
    session_minutes = (p ->> 'session_minutes')::smallint,
    equipment = coalesce((select array_agg(x order by o) from jsonb_array_elements_text(p -> 'equipment') with ordinality t(x, o)), '{}'),
    limitations = left(btrim(coalesce(p ->> 'limitations', '')), 500),
    sex = case when p ->> 'sex' in ('male', 'female', 'other') then p ->> 'sex' else a.sex end
  where a.id = p_athlete;
end $function$;
