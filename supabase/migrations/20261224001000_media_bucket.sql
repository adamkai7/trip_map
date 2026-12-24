-- Private JPEG bucket. Paths: <trip_id>/<media_id>.jpg and thumb_<media_id>.jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 2097152, array['image/jpeg']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function private.media_trip_id(object_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select nullif(split_part(object_name, '/', 1), '')::uuid;
$$;

create policy media_objects_select on storage.objects for select to authenticated
using (
  bucket_id = 'media'
  and (
    (select private.is_super())
    or private.trip_role(private.media_trip_id(name)) is not null
  )
);

create policy media_objects_insert on storage.objects for insert to authenticated
with check (
  bucket_id = 'media'
  and (
    (select private.is_super())
    or private.trip_role(private.media_trip_id(name)) in ('owner', 'editor')
  )
);

create policy media_objects_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'media'
  and (
    (select private.is_super())
    or private.trip_role(private.media_trip_id(name)) in ('owner', 'editor')
  )
);