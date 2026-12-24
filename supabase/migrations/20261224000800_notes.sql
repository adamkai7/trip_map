-- Trip and place notes (Tiptap JSON). Writes go through versioned RPCs only.

alter table public.trips
  add column note_json jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  add column note_version integer not null default 0 check (note_version >= 0);

alter table public.places
  add column note_json jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  add column note_version integer not null default 0 check (note_version >= 0);

alter table public.trips add constraint trips_note_json_size check (octet_length(note_json::text) <= 262144);
alter table public.places add constraint places_note_json_size check (octet_length(note_json::text) <= 262144);

revoke update on public.trips from authenticated;
grant update (name, status, start_date, end_date) on public.trips to authenticated;

revoke update on public.places from authenticated;
grant update (title, category, color, visited) on public.places to authenticated;

create or replace function public.save_trip_note(
  p_trip uuid,
  p_document jsonb,
  p_expected_version integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_version integer;
  v_doc jsonb;
begin
  if octet_length(p_document::text) > 262144 then
    raise exception 'Note is too large' using errcode = '22023';
  end if;

  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  v_role := public.my_trip_role(p_trip);
  if not (coalesce((select private.is_super()), false) or coalesce(v_role, '') in ('owner', 'editor')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select note_version, note_json into v_version, v_doc from public.trips where id = p_trip for update;
  if not found then
    raise exception 'Trip not found' using errcode = 'P0002';
  end if;

  if v_version is distinct from p_expected_version then
    return jsonb_build_object('status', 'conflict', 'version', v_version, 'document', v_doc);
  end if;

  update public.trips set note_json = p_document, note_version = v_version + 1 where id = p_trip;
  return jsonb_build_object('status', 'ok', 'version', v_version + 1);
end;
$$;

create or replace function public.save_place_note(
  p_place uuid,
  p_trip uuid,
  p_document jsonb,
  p_expected_version integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_version integer;
  v_doc jsonb;
begin
  if octet_length(p_document::text) > 262144 then
    raise exception 'Note is too large' using errcode = '22023';
  end if;

  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  v_role := public.my_trip_role(p_trip);
  if not (coalesce((select private.is_super()), false) or coalesce(v_role, '') in ('owner', 'editor')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select p.note_version, p.note_json into v_version, v_doc
  from public.places p
  where p.id = p_place and p.trip_id = p_trip
  for update;

  if not found then
    raise exception 'Place not found' using errcode = 'P0002';
  end if;

  if v_version is distinct from p_expected_version then
    return jsonb_build_object('status', 'conflict', 'version', v_version, 'document', v_doc);
  end if;

  update public.places set note_json = p_document, note_version = v_version + 1
  where id = p_place and trip_id = p_trip;

  return jsonb_build_object('status', 'ok', 'version', v_version + 1);
end;
$$;

revoke all on function public.save_trip_note(uuid, jsonb, integer) from public, anon;
grant execute on function public.save_trip_note(uuid, jsonb, integer) to authenticated;

revoke all on function public.save_place_note(uuid, uuid, jsonb, integer) from public, anon;
grant execute on function public.save_place_note(uuid, uuid, jsonb, integer) to authenticated;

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

  insert into public.trips (name, start_date, end_date, note_json, note_version)
  select p_name, t.start_date, t.end_date, t.note_json, t.note_version
  from public.trips t where t.id = p_trip
  returning id into new_id;

  if new_id is null then
    raise exception 'Trip not found' using errcode = 'P0002';
  end if;

  insert into public.places (
    trip_id, title, lat, lng, google_place_id, category, color, visited, coords_cached_at,
    note_json, note_version
  )
  select
    new_id, p.title, p.lat, p.lng, p.google_place_id, p.category, p.color, p.visited, p.coords_cached_at,
    p.note_json, p.note_version
  from public.places p
  where p.trip_id = p_trip;

  return new_id;
end;
$$;