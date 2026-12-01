-- Accounts without their own athlete profile could never accept a coach's invite ("athlete profile missing").
-- 1. give every account that lacks one its profile back; 2. accept_coach_invite recreates it when missing.

insert into public.athletes (user_id, created_by, first_name, last_name, email)
select au.id, au.id, coalesce(nullif(p.first_name, ''), nullif(split_part(au.email, '@', 1), ''), 'Athlete'), coalesce(p.last_name, ''),
       case when coalesce(au.email, '') ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then au.email else '' end
from auth.users au left join public.profiles p on p.id = au.id
where not exists (select 1 from public.athletes a where a.user_id = au.id)
on conflict (user_id) do nothing;

create or replace function public.accept_coach_invite(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); i public.coach_invites; l public.coach_athletes; me uuid; ph public.athletes;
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
    -- every account should have its own athlete profile (made at sign-up); recreate it if it went missing
    insert into public.athletes (user_id, created_by, first_name, last_name, email)
    select u, u, coalesce(nullif(p.first_name, ''), 'Athlete'), coalesce(p.last_name, ''),
           case when coalesce(au.email, '') ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then au.email else '' end
    from auth.users au left join public.profiles p on p.id = au.id where au.id = u
    returning id into me;
  end if;
  select * into ph from public.athletes where id = l.athlete_id;

  perform set_config('trainbord.internal', 'on', true);   -- this transaction only
  if l.athlete_id <> me then
    if ph.user_id is not null then raise exception 'This invite belongs to another account.'; end if;
    if exists (select 1 from public.coach_athletes where coach_id = l.coach_id and athlete_id = me and id <> l.id) then
      raise exception 'You are already connected to this coach.';
    end if;
    -- move the link first (workouts are validated against it), then everything recorded for the placeholder
    update public.coach_athletes   set athlete_id = me where id = l.id;
    update public.workouts         set athlete_id = me where athlete_id = ph.id;
    update public.plan_assignments set athlete_id = me where athlete_id = ph.id;
    update public.body_metrics     set athlete_id = me where athlete_id = ph.id;
    update public.personal_records set athlete_id = me where athlete_id = ph.id;
    update public.check_ins        set athlete_id = me where athlete_id = ph.id;
    update public.coach_notes      set athlete_id = me where athlete_id = ph.id;
    update public.athletes a set birth_date = coalesce(a.birth_date, ph.birth_date),
                                 sex        = case when a.sex = '' then ph.sex else a.sex end,
                                 height_cm  = coalesce(a.height_cm, ph.height_cm),
                                 phone      = case when a.phone = '' then ph.phone else a.phone end
      where a.id = me;
    delete from public.athletes where id = ph.id;
  end if;

  update public.coach_athletes set status = 'active', ended_at = null where id = l.id;
  update public.coach_invites set used_at = now(), used_by = u where id = i.id;
  perform set_config('trainbord.internal', 'off', true);
  return l.id;
end $$;
