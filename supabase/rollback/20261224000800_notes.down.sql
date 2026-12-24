drop function if exists public.save_place_note(uuid, uuid, jsonb, integer);
drop function if exists public.save_trip_note(uuid, jsonb, integer);

alter table public.places drop constraint if exists places_note_json_size;
alter table public.trips drop constraint if exists trips_note_json_size;

alter table public.places drop column if exists note_version;
alter table public.places drop column if exists note_json;
alter table public.trips drop column if exists note_version;
alter table public.trips drop column if exists note_json;

revoke update on public.trips from authenticated;
grant update (name, status, start_date, end_date) on public.trips to authenticated;

revoke update on public.places from authenticated;
grant update (title, category, color, visited) on public.places to authenticated;