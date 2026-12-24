-- Harden tenant tables so even the table owner cannot bypass policies.
alter table public.trips force row level security;
alter table public.trip_members force row level security;
alter table public.places force row level security;