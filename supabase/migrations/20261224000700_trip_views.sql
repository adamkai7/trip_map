-- Per-person remembered map view (Q2: yours alone).

create table public.trip_views (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  center_lat double precision check (center_lat between -90 and 90),
  center_lng double precision check (center_lng between -180 and 180),
  zoom real check (zoom between 1 and 21),
  map_type text not null default 'hybrid' check (map_type in ('hybrid', 'roadmap', 'satellite')),
  transit_prefs jsonb not null default '{}'::jsonb check (octet_length(transit_prefs::text) <= 8192),
  updated_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

alter table public.trip_views enable row level security;
alter table public.trip_views force row level security;

revoke all on public.trip_views from anon, authenticated, service_role;
grant select, insert, update, delete on public.trip_views to authenticated;

create policy trip_views_select on public.trip_views for select to authenticated
using (
  user_id = (select auth.uid())
  and ((select private.is_super()) or private.trip_role(trip_id) is not null)
);

create policy trip_views_insert on public.trip_views for insert to authenticated
with check (
  user_id = (select auth.uid())
  and ((select private.is_super()) or private.trip_role(trip_id) is not null)
);

create policy trip_views_update on public.trip_views for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and ((select private.is_super()) or private.trip_role(trip_id) is not null)
);

create policy trip_views_delete on public.trip_views for delete to authenticated
using (user_id = (select auth.uid()));

create policy trip_views_super on public.trip_views for all to authenticated
using ((select private.is_super()))
with check ((select private.is_super()));