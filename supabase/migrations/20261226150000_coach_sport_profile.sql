-- The coach does the intake together with the client, so the coach also fills in the sport profile of a client who has an
-- account. Only these columns, and only for a client of a company the coach works at; names, birth date, email and the
-- rest stay the client's own (policy athletes_update). The client can still change it all in the settings.
create or replace function public.save_client_profile(p_athlete uuid, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or not private.is_coach_of(p_athlete) then raise exception 'not_allowed' using errcode = '42501'; end if;
  update public.athletes a set
    sports = coalesce((select array_agg(x order by o) from jsonb_array_elements_text(p -> 'sports') with ordinality t(x, o)), '{}'),
    level = coalesce(p ->> 'level', ''),
    goal = left(btrim(coalesce(p ->> 'goal', '')), 300),
    training_days = coalesce((select array_agg(distinct x::smallint order by x::smallint) from jsonb_array_elements_text(p -> 'training_days') x), '{}'),
    session_minutes = (p ->> 'session_minutes')::smallint,
    equipment = coalesce((select array_agg(x order by o) from jsonb_array_elements_text(p -> 'equipment') with ordinality t(x, o)), '{}'),
    limitations = left(btrim(coalesce(p ->> 'limitations', '')), 500)
  where a.id = p_athlete;
end $$;
revoke all on function public.save_client_profile(uuid, jsonb) from public, anon;
grant execute on function public.save_client_profile(uuid, jsonb) to authenticated;
