-- Rollback of 20261214170000_athlete_sports.sql: sport keeps the first sport; the others are dropped.
begin;
drop trigger if exists sync_main_sport on public.athletes;
drop function if exists private.sync_main_sport();
alter table public.athletes drop column if exists sports;
commit;
