-- A coach in more than one company adds a person to the company they work in now.
-- create_coached_athlete gets an optional company; without one it behaves as before (the coach's first company).

drop function if exists public.create_coached_athlete(text, text, text, text[]);
create or replace function public.create_coached_athlete(
  p_first_name text, p_last_name text default '', p_email text default '', p_goals text[] default '{}', p_company uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); aid uuid;
begin
  if u is null then raise exception 'not signed in'; end if;
  if p_company is not null and not exists (select 1 from public.company_members m join public.companies c on c.id = m.company_id
       where m.company_id = p_company and m.user_id = u and m.status = 'active' and m.is_coach and c.status = 'active') then
    raise exception 'not_your_company' using errcode = '42501';
  end if;
  insert into public.athletes (created_by, first_name, last_name, email)
  values (u, trim(p_first_name), coalesce(trim(p_last_name), ''), coalesce(lower(trim(p_email)), ''))
  returning id into aid;
  insert into public.coach_athletes (coach_id, athlete_id, status, goals, company_id)
  values (u, aid, 'active', coalesce(p_goals, '{}'), p_company);
  update public.profiles set is_coach = true where id = u and not is_coach;
  return aid;
end $$;
revoke all on function public.create_coached_athlete(text, text, text, text[], uuid) from public, anon;
grant execute on function public.create_coached_athlete(text, text, text, text[], uuid) to authenticated;
-- (a class already takes the company it is given: gc_insert checks that the coach works there)
