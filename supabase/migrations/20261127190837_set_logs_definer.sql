alter function public.sync_set_logs() security definer;
revoke execute on function public.sync_set_logs() from public, anon, authenticated;
