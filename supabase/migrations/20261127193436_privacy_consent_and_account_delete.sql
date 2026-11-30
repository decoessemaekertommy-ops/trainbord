alter table public.clients add column consent_at timestamptz;
comment on column public.clients.consent_at is 'Moment waarop de trainer bevestigde dat de klant geinformeerd is en toestemming gaf';
-- een trainer kan zijn eigen account en alle gegevens definitief verwijderen
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Niet ingelogd'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
