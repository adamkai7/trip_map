drop trigger if exists places_stamp_coords_cached_at on public.places;
drop function if exists private.stamp_coords_cached_at();
drop trigger if exists places_touch_updated_at on public.places;
drop index if exists public.places_id_trip_uidx;
alter table public.places drop constraint if exists places_custom_has_coords;
alter table public.places drop constraint if exists places_coords_pair;
alter table public.places
  drop column if exists google_place_id,
  drop column if exists category,
  drop column if exists color,
  drop column if exists visited,
  drop column if exists coords_cached_at,
  drop column if exists updated_at;
alter table public.places alter column lat set not null;
alter table public.places alter column lng set not null;
revoke all on public.places from authenticated;
grant select, delete on public.places to authenticated;
grant insert (trip_id, title, lat, lng) on public.places to authenticated;
grant update (title, lat, lng) on public.places to authenticated;
-- duplicate_trip reverted in migration re-apply from 00400 file on full rollback chain