-- The private buckets of the progress photos and the voice messages (part of the same change on the live project).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 5242880, '{image/jpeg}'),
       ('voice-messages', 'voice-messages', false, 3145728, '{audio/mp4,audio/webm,audio/ogg}')
on conflict (id) do nothing;
create policy pph_select on storage.objects for select to authenticated using (bucket_id = 'progress-photos' and private.sees_progress_photo(name));
create policy pph_insert on storage.objects for insert to authenticated with check (bucket_id = 'progress-photos' and private.my_photos_allowed(private.video_athlete(name)));
create policy pph_delete on storage.objects for delete to authenticated using (bucket_id = 'progress-photos' and private.is_self(private.video_athlete(name)));

create policy vm_select on storage.objects for select to authenticated using (bucket_id = 'voice-messages' and private.in_link(private.voice_link(name)));
create policy vm_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'voice-messages' and private.in_link(private.voice_link(name)) and split_part(name, '/', 2) = (select auth.uid())::text);
create policy vm_delete on storage.objects for delete to authenticated
  using (bucket_id = 'voice-messages' and split_part(name, '/', 2) = (select auth.uid())::text);

