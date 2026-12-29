-- Photos, goals, logos and recordings are people's own data: export them before running this.
drop function if exists public.my_year(int);
alter table public.companies drop column if exists logo, drop column if exists accent;
drop trigger if exists ab_guard_attachments on public.messages;
drop function if exists private.guard_attachments();
drop policy if exists vm_select on storage.objects;
drop policy if exists vm_insert on storage.objects;
drop policy if exists vm_delete on storage.objects;
drop policy if exists pph_select on storage.objects;
drop policy if exists pph_insert on storage.objects;
drop policy if exists pph_delete on storage.objects;
drop table if exists public.progress_photos, public.client_goals;
drop function if exists private.voice_link(text), private.sees_progress_photo(text), private.my_photos_allowed(uuid), private.guard_goal();
