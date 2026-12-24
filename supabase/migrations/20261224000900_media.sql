-- Photo metadata per place. Files live in the private media bucket.

create table public.media (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  kind text not null default 'photo' check (kind = 'photo'),
  storage_path text not null check (storage_path = btrim(storage_path)),
  thumb_path text not null check (thumb_path = btrim(thumb_path)),
  caption text not null default '' check (char_length(caption) <= 500),
  byte_size integer not null check (byte_size > 0 and byte_size <= 2097152),
  width integer not null check (width > 0 and width <= 4000),
  height integer not null check (height > 0 and height <= 4000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint media_place_in_trip foreign key (place_id, trip_id)
    references public.places (id, trip_id) on delete cascade
);

create index media_trip_id_idx on public.media (trip_id);
create index media_place_id_idx on public.media (place_id);

alter table public.trips
  add column cover_media_id uuid references public.media (id) on delete set null;

alter table public.media enable row level security;

revoke all on public.media from anon, authenticated, service_role;
grant select, delete on public.media to authenticated;
grant insert (
  trip_id, place_id, kind, storage_path, thumb_path, caption, byte_size, width, height
) on public.media to authenticated;
grant update (caption) on public.media to authenticated;

create policy media_select on public.media for select to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) is not null);

create policy media_insert on public.media for insert to authenticated
with check (
  created_by = (select auth.uid())
  and ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'))
);

create policy media_update on public.media for update to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'))
with check ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'));

create policy media_delete on public.media for delete to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'));

revoke update on public.trips from authenticated;
grant update (name, status, start_date, end_date, cover_media_id) on public.trips to authenticated;