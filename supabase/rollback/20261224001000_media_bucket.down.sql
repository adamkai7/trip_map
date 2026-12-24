drop policy if exists media_objects_delete on storage.objects;
drop policy if exists media_objects_insert on storage.objects;
drop policy if exists media_objects_select on storage.objects;
drop function if exists private.media_trip_id(text);
-- Bucket rows must be removed from the dashboard; policies roll back here.