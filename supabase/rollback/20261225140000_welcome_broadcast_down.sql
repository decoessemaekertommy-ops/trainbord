-- Takes the welcome message, messages to several clients and message notices away. Messages already sent stay; the welcome texts are lost.
drop trigger if exists zz_welcome on public.coach_athletes;
drop trigger if exists zz_notice on public.messages;
drop function if exists private.send_welcome();
drop function if exists private.message_notice();
drop function if exists public.broadcast_message(uuid[], text);
drop function if exists private.fill_name(text, text);
alter table public.trainer_profiles drop column if exists welcome_message;
alter table public.coach_athletes drop column if exists welcomed_at;
create or replace function public.due_notifications() returns table (user_id uuid, kind text, title text, body text, url text)
language sql set search_path = '' as $$
  update public.notifications n set pushed_at = now()
  where n.pushed_at is null and n.created_at > now() - interval '1 day'
  returning n.user_id, n.kind, n.title, n.body, n.url
$$;
