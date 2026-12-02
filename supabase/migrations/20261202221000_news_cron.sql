-- Fetch the news feeds every three hours (same shared secret as the reminders run).
select cron.schedule('trainbord-news', '17 */3 * * *', $job$
  select net.http_post(
    url := 'https://wrgskjnvtdpiutdyjnta.supabase.co/functions/v1/news',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron')),
    body := '{}'::jsonb, timeout_milliseconds := 120000)
$job$);
