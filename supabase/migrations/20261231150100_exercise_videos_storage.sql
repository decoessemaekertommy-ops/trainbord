-- Own videos with the exercises: a public bucket that only the platform admin can write to.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('exercise-videos', 'exercise-videos', true, 15728640, array['video/mp4', 'image/jpeg']) on conflict (id) do nothing;
create policy ev_insert on storage.objects for insert to authenticated with check (bucket_id = 'exercise-videos' and private.is_platform_admin());
create policy ev_select on storage.objects for select to authenticated using (bucket_id = 'exercise-videos' and private.is_platform_admin());
create policy ev_delete on storage.objects for delete to authenticated using (bucket_id = 'exercise-videos' and private.is_platform_admin());
