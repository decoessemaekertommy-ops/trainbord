-- Rolls back 20261225120000_badge_notices: coaches no longer hear about badges. my_badge_sessions() keeps working.
-- The supersets stay two exercises; the 48 old lines are in supabase/seed/backup_supersets_2026-12-25.json.
drop trigger if exists zz_badge_notice on public.workouts;
drop function if exists private.badge_notice();
drop function if exists private.badges_of_workout(uuid, uuid);
delete from public.notifications where kind = 'badge';
