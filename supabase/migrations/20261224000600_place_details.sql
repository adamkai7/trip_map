-- Phase 2 place fields: categories, Google place id, cached coordinates, visited flag.

alter table public.places
  add column google_place_id text,
  add column category text not null default 'other'
    check (category in ('sight', 'food', 'stay', 'station', 'other')),
  add column color text not null default '#6366f1'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  add column visited boolean not null default false,
  add column coords_cached_at timestamptz,
  add column updated_at timestamptz not null default now();

alter table public.places alter column lat drop not null;
alter table public.places alter column lng drop not null;

alter table public.places add constraint places_coords_pair check (
  (lat is null and lng is null) or (lat is not null and lng is not null)
);

alter table public.places add constraint places_custom_has_coords check (
  google_place_id is not null or (lat is not null and lng is not null)
);

create unique index places_id_trip_uidx on public.places (id, trip_id);

create trigger places_touch_updated_at
before update on public.places
for each row execute function private.touch_updated_at();

create function private.stamp_coords_cached_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.lat is distinct from old.lat or new.lng is distinct from old.lng then
    if new.lat is not null and new.lng is not null then
      new.coords_cached_at := now();
    else
      new.coords_cached_at := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger places_stamp_coords_cached_at
before insert or update of lat, lng on public.places
for each row execute function private.stamp_coords_cached_at();

revoke insert on public.places from authenticated;
grant insert (trip_id, title, lat, lng, category, color, google_place_id) on public.places to authenticated;

revoke update on public.places from authenticated;
grant update (title, category, color, visited) on public.places to authenticated;

create or replace function public.duplicate_trip(p_trip uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not (
    private.is_super()
    or (coalesce(private.trip_role(p_trip), '') = 'owner' and private.can_create_trips())
  ) then
    raise exception 'Only the trip owner can duplicate it' using errcode = '42501';
  end if;

  insert into public.trips (name, start_date, end_date)
  select p_name, t.start_date, t.end_date from public.trips t where t.id = p_trip
  returning id into new_id;

  if new_id is null then
    raise exception 'Trip not found' using errcode = 'P0002';
  end if;

  insert into public.places (
    trip_id, title, lat, lng, google_place_id, category, color, visited, coords_cached_at
  )
  select
    new_id, p.title, p.lat, p.lng, p.google_place_id, p.category, p.color, p.visited, p.coords_cached_at
  from public.places p
  where p.trip_id = p_trip;

  return new_id;
end;
$$;