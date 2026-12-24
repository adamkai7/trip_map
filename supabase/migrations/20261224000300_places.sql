-- Pins for the All trips map. Phase 2 adds the rest of SPEC.md's place columns.

create table public.places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index places_trip_id_idx on public.places (trip_id);

alter table public.places enable row level security;

revoke all on public.places from anon, authenticated, service_role;
grant select, delete on public.places to authenticated;
grant insert (trip_id, title, lat, lng) on public.places to authenticated;
grant update (title, lat, lng) on public.places to authenticated;

create policy places_select on public.places for select to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) is not null);

create policy places_insert on public.places for insert to authenticated
with check (
  created_by = (select auth.uid())
  and ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'))
);

create policy places_update on public.places for update to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'))
with check ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'));

create policy places_delete on public.places for delete to authenticated
using ((select private.is_super()) or private.trip_role(trip_id) in ('owner', 'editor'));
