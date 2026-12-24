-- Deletes every trip and membership.
drop function public.my_trip_role(uuid);
drop table public.trip_members;
drop table public.trips;
drop function private.trip_role(uuid);
drop function private.add_owner_member();
drop function private.touch_updated_at();
