-- Copies a trip and its places, not its members. Runs as the caller, so the
-- insert policies still apply: the caller must also be allowed to create trips.

create function public.duplicate_trip(p_trip uuid, p_name text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not (private.is_super() or coalesce(private.trip_role(p_trip), '') = 'owner') then
    raise exception 'Only the trip owner can duplicate it' using errcode = '42501';
  end if;

  insert into public.trips (name, start_date, end_date)
  select p_name, t.start_date, t.end_date from public.trips t where t.id = p_trip
  returning id into new_id;

  if new_id is null then
    raise exception 'Trip not found' using errcode = 'P0002';
  end if;

  insert into public.places (trip_id, title, lat, lng)
  select new_id, p.title, p.lat, p.lng from public.places p where p.trip_id = p_trip;

  return new_id;
end
$$;

revoke execute on function public.duplicate_trip(uuid, text) from public, anon;
grant execute on function public.duplicate_trip(uuid, text) to authenticated;
