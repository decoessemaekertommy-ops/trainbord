-- Hourly reminders run. Keys live in Supabase Vault (created once, outside migrations):
--   vapid_public, vapid_private (Web Push VAPID, base64url) and reminders_cron (shared secret for the cron call).
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- the push keys for the reminders edge function (service role only)
create or replace function public.push_config() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_object_agg(name, decrypted_secret) from vault.decrypted_secrets
  where name in ('vapid_public', 'vapid_private', 'reminders_cron')
$$;
revoke all on function public.push_config() from public, anon, authenticated;
grant execute on function public.push_config() to service_role;

select cron.schedule('trainbord-reminders', '2 * * * *', $job$
  select net.http_post(
    url := 'https://wrgskjnvtdpiutdyjnta.supabase.co/functions/v1/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron')),
    body := '{}'::jsonb, timeout_milliseconds := 30000)
$job$);
