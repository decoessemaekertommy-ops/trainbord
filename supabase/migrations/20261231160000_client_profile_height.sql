-- The first questions now ask the height next to the body weight; a coach can fill it in too. Without a height the old one stays.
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
    sex = case when p ->> 'sex' in ('male', 'female', 'other') then p ->> 'sex' else a.sex end,
    height_cm = case when jsonb_typeof(p -> 'height_cm') = 'number' and (p ->> 'height_cm')::numeric between 100 and 230 then (p ->> 'height_cm')::numeric else a.height_cm end
  where a.id = p_athlete;
end $function$;
