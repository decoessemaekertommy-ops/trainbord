-- Rollback of 20261211120000_companies.sql: back to one coach per link, as on 11 December 2026.
-- Old columns were never changed, so the app works as before afterwards. Data entered only in the new
-- tables (companies, members, client profiles) is lost; the backup schema backup_20261211 stays.
begin;

-- policies back to their old text
drop policy if exists ca_select on public.coach_athletes;
create policy ca_select on public.coach_athletes for select to authenticated using ((coach_id = (select auth.uid())) or private.is_self(athlete_id));
drop policy if exists ca_insert on public.coach_athletes;
create policy ca_insert on public.coach_athletes for insert to authenticated with check ((coach_id = (select auth.uid())) and exists (select 1 from public.athletes a where a.id = coach_athletes.athlete_id and a.user_id is null and a.created_by = (select auth.uid())));
drop policy if exists w_select on public.workouts;
create policy w_select on public.workouts for select to authenticated using (private.can_read_workout_row(athlete_id, coach_id));
drop policy if exists w_insert on public.workouts;
create policy w_insert on public.workouts for insert to authenticated with check (private.is_self(athlete_id) or ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id)));
drop policy if exists w_update on public.workouts;
create policy w_update on public.workouts for update to authenticated using (private.is_self(athlete_id) or ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id))) with check (private.is_self(athlete_id) or ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id)));
drop policy if exists w_delete on public.workouts;
create policy w_delete on public.workouts for delete to authenticated using ((private.is_self(athlete_id) and format = 'self') or ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id)));
drop policy if exists pa_select on public.plan_assignments;
create policy pa_select on public.plan_assignments for select to authenticated using (private.can_see_athlete(athlete_id));
drop policy if exists pa_insert on public.plan_assignments;
create policy pa_insert on public.plan_assignments for insert to authenticated with check ((assigned_by = (select auth.uid())) and ((exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.owner_id = (select auth.uid())) and private.can_see_athlete(athlete_id)) or (private.is_self(athlete_id) and exists (select 1 from public.plans p where p.id = plan_assignments.plan_id and p.is_public and p.archived_at is null))));
drop policy if exists pa_update on public.plan_assignments;
create policy pa_update on public.plan_assignments for update to authenticated using (private.is_self(athlete_id) or ((assigned_by = (select auth.uid())) and private.is_coach_of(athlete_id))) with check (private.is_self(athlete_id) or ((assigned_by = (select auth.uid())) and private.is_coach_of(athlete_id)));
drop policy if exists pa_delete on public.plan_assignments;
create policy pa_delete on public.plan_assignments for delete to authenticated using (private.is_self(athlete_id) or ((assigned_by = (select auth.uid())) and private.is_coach_of(athlete_id)));
drop policy if exists cn_all on public.coach_notes;
create policy cn_all on public.coach_notes for all to authenticated using ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id)) with check ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id));
drop policy if exists ca_all on public.coach_assessments;
create policy ca_all on public.coach_assessments for all to authenticated using ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id)) with check ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id));
drop policy if exists sp_select on public.session_passes;
create policy sp_select on public.session_passes for select to authenticated using ((coach_id = (select auth.uid())) or private.is_self(athlete_id));
drop policy if exists sp_insert on public.session_passes;
create policy sp_insert on public.session_passes for insert to authenticated with check ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id));
drop policy if exists sp_update on public.session_passes;
create policy sp_update on public.session_passes for update to authenticated using (coach_id = (select auth.uid())) with check ((coach_id = (select auth.uid())) and private.is_coach_of(athlete_id));
drop policy if exists sp_delete on public.session_passes;
create policy sp_delete on public.session_passes for delete to authenticated using (coach_id = (select auth.uid()));
drop policy if exists pu_select on public.pass_uses;
create policy pu_select on public.pass_uses for select to authenticated using (exists (select 1 from public.session_passes p where p.id = pass_uses.pass_id and ((p.coach_id = (select auth.uid())) or private.is_self(p.athlete_id))));
drop policy if exists gc_select on public.group_classes;
create policy gc_select on public.group_classes for select to authenticated using (private.sees_class(coach_id));
drop policy if exists gc_insert on public.group_classes;
create policy gc_insert on public.group_classes for insert to authenticated with check ((coach_id = (select auth.uid())) and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_coach));
drop policy if exists gc_update on public.group_classes;
create policy gc_update on public.group_classes for update to authenticated using (coach_id = (select auth.uid())) with check (coach_id = (select auth.uid()));
drop policy if exists gc_delete on public.group_classes;
create policy gc_delete on public.group_classes for delete to authenticated using (coach_id = (select auth.uid()));
drop policy if exists cb_select on public.class_bookings;
create policy cb_select on public.class_bookings for select to authenticated using (private.is_self(athlete_id) or exists (select 1 from public.group_classes c where c.id = class_bookings.class_id and c.coach_id = (select auth.uid())));
drop policy if exists cw_select on public.class_waitlist;
create policy cw_select on public.class_waitlist for select to authenticated using (private.is_self(athlete_id) or exists (select 1 from public.group_classes c where c.id = class_waitlist.class_id and c.coach_id = (select auth.uid())));
drop policy if exists tr_select on public.test_results;
create policy tr_select on public.test_results for select to authenticated using (private.can_see_athlete(athlete_id));
drop policy if exists tr_insert on public.test_results;
create policy tr_insert on public.test_results for insert to authenticated with check (private.can_see_athlete(athlete_id));
drop policy if exists tr_update on public.test_results;
create policy tr_update on public.test_results for update to authenticated using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
drop policy if exists tr_delete on public.test_results;
create policy tr_delete on public.test_results for delete to authenticated using (private.can_see_athlete(athlete_id));
drop policy if exists wv_select on public.workout_videos;
create policy wv_select on public.workout_videos for select to authenticated using (private.can_see_athlete(athlete_id));
drop policy if exists wv_insert on public.workout_videos;
create policy wv_insert on public.workout_videos for insert to authenticated with check (private.can_see_athlete(athlete_id));
drop policy if exists wv_update on public.workout_videos;
create policy wv_update on public.workout_videos for update to authenticated using (private.can_see_athlete(athlete_id)) with check (private.can_see_athlete(athlete_id));
drop policy if exists wv_delete on public.workout_videos;
create policy wv_delete on public.workout_videos for delete to authenticated using (private.can_see_athlete(athlete_id));
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using ((id = (select auth.uid())) or exists (select 1 from public.coach_athletes ca join public.athletes a on a.id = ca.athlete_id where ca.status <> 'ended' and (((ca.coach_id = (select auth.uid())) and (a.user_id = profiles.id)) or ((ca.coach_id = profiles.id) and (a.user_id = (select auth.uid()))))));
drop policy if exists coach_profiles_select on public.coach_profiles;
create policy coach_profiles_select on public.coach_profiles for select to authenticated using ((user_id = (select auth.uid())) or exists (select 1 from public.coach_athletes ca where ca.coach_id = coach_profiles.user_id and ca.status <> 'ended' and private.is_self(ca.athlete_id)));

-- helper functions back
create or replace function private.is_coach_of(p_athlete uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca where ca.athlete_id = p_athlete and ca.coach_id = (select auth.uid()) and ca.status in ('invited', 'active', 'paused'))
$$;
create or replace function private.can_read_workout_row(p_athlete uuid, p_coach uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_self(p_athlete) or exists (select 1 from public.coach_athletes ca where ca.athlete_id = p_athlete and ca.coach_id = (select auth.uid())
    and ca.status in ('invited', 'active', 'paused') and (p_coach = (select auth.uid()) or (p_coach is null and ca.shares_independent_training)))
$$;
create or replace function private.can_read_workout(p_workout uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout and (private.is_self(w.athlete_id) or exists (select 1 from public.coach_athletes ca
    where ca.athlete_id = w.athlete_id and ca.coach_id = (select auth.uid()) and ca.status in ('invited', 'active', 'paused')
      and (w.coach_id = (select auth.uid()) or (w.coach_id is null and ca.shares_independent_training)))))
$$;
create or replace function private.can_write_workout(p_workout uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts w where w.id = p_workout and (private.is_self(w.athlete_id) or (w.coach_id = (select auth.uid()) and private.is_coach_of(w.athlete_id))))
$$;
create or replace function private.in_link(p_link uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca where ca.id = p_link and ca.status <> 'ended' and (ca.coach_id = (select auth.uid()) or private.is_self(ca.athlete_id)))
$$;
-- functions that learned about companies, back to their earlier text
create or replace function private.can_book(p_class public.group_classes, p_athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_athletes ca where ca.coach_id = p_class.coach_id and ca.athlete_id = p_athlete and ca.status = 'active')
$$;
do $$ declare src text; begin
  src := pg_get_functiondef('private.guard_coach_athlete()'::regprocedure);
  src := replace(src, chr(10) || '  new.company_id := coalesce(old.company_id, new.company_id);', '');
  execute src;
end $$;
create or replace function public.use_pass_credit(p_pass uuid, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.session_passes;
begin
  select * into p from public.session_passes where id = p_pass and coach_id = (select auth.uid()) for update;
  if not found then raise exception 'not_found'; end if;
  if p.used >= p.total then raise exception 'used_up'; end if;
  perform set_config('trainbord.system', 'on', true);
  insert into public.pass_uses (pass_id, note) values (p.id, left(coalesce(p_note, ''), 200));
  update public.session_passes set used = used + 1 where id = p.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('used', p.used + 1, 'total', p.total);
end $$;
create or replace function public.return_pass_credit(p_use uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u public.pass_uses; p public.session_passes;
begin
  select * into u from public.pass_uses where id = p_use;
  select * into p from public.session_passes where id = u.pass_id and coach_id = (select auth.uid()) for update;
  if u.id is null or p.id is null then raise exception 'not_found'; end if;
  perform set_config('trainbord.system', 'on', true);
  delete from public.pass_uses where id = u.id;
  update public.session_passes set used = used - 1 where id = p.id;
  perform set_config('trainbord.system', 'off', true);
  return jsonb_build_object('used', p.used - 1, 'total', p.total);
end $$;
create or replace function public.lighten_next(p_athlete uuid, p_note text default '') returns text
language plpgsql security invoker set search_path = '' as $$
declare w uuid; n int;
begin
  if not private.is_coach_of(p_athlete) then raise exception 'not your athlete' using errcode = '42501'; end if;
  if char_length(coalesce(p_note, '')) > 1000 then raise exception 'note too long'; end if;
  select id into w from public.workouts
   where athlete_id = p_athlete and status = 'planned' and started_at is null and coach_id = (select auth.uid())
     and scheduled_at >= now() - interval '1 day' order by scheduled_at limit 1;
  if w is not null then
    update public.workout_exercises set target = private.lighter_target(target) where workout_id = w;
    update public.workouts set coach_feedback = coalesce(nullif(p_note, ''), 'Lighter session: one set less and a bit less weight. Listen to your body.') where id = w;
    return 'workout';
  end if;
  update public.plan_assignments set next_adjust = jsonb_build_object('lighter', true, 'note', coalesce(p_note, ''))
   where athlete_id = p_athlete and status = 'active' and assigned_by = (select auth.uid());
  get diagnostics n = row_count;
  if n = 0 then raise exception 'no planned workout and no program of yours to adjust'; end if;
  return 'program';
end $$;
do $$ declare src text; begin
  -- accept_coach_invite: drop the company-profile lines
  src := pg_get_functiondef('public.accept_coach_invite(text)'::regprocedure);
  src := regexp_replace(src, '-- the company profile:.*?end if;\s*', '', 's');
  execute src;
end $$;

-- new triggers, functions, columns and tables
drop trigger if exists fill_company on public.workouts;
drop trigger if exists fill_company on public.plan_assignments;
drop trigger if exists fill_company on public.coach_notes;
drop trigger if exists fill_company on public.coach_assessments;
drop trigger if exists fill_company on public.session_passes;
drop trigger if exists fill_company on public.group_classes;
drop trigger if exists fill_company on public.test_results;
drop trigger if exists fill_company on public.workout_videos;
drop trigger if exists link_company on public.coach_athletes;
drop trigger if exists sync_company_client on public.coach_athletes;
alter table public.workouts drop column if exists company_id;
alter table public.plan_assignments drop column if exists company_id;
alter table public.coach_notes drop column if exists company_id;
alter table public.coach_assessments drop column if exists company_id;
alter table public.session_passes drop column if exists company_id;
alter table public.group_classes drop column if exists company_id;
alter table public.test_results drop column if exists company_id;
alter table public.workout_videos drop column if exists company_id;
alter table public.coach_athletes drop column if exists company_id;
drop table if exists public.company_clients, public.company_members, public.platform_admins, public.companies cascade;
drop function if exists private.fill_company(), private.link_company(), private.sync_company_client(), private.guard_company(), private.guard_company_client(),
  private.is_platform_admin(), private.is_company_coach(uuid), private.is_company_admin(uuid), private.is_client_of(uuid, uuid),
  private.coaches_row(uuid, uuid), private.shares_own_training(uuid), private.can_read_workout_row(uuid, uuid, uuid),
  private.sees_class_of(uuid, uuid), private.company_for(uuid, uuid), private.ensure_coach_company(uuid), private.new_coach_code(text) cascade;
commit;
