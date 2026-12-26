-- undo 20261226190000_homework_and_coach_message.sql (homework and messages after a training are lost)
drop trigger if exists message_notice on public.workouts;
drop trigger if exists guard_coach_message on public.workouts;
drop table if exists public.client_task_days, public.client_tasks;
drop function if exists private.coach_says(), private.guard_coach_message();
alter table public.workouts drop column if exists coach_message;
