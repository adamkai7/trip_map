-- Trips and their members. Membership is by email, so someone can be invited
-- before they have ever signed in. trips.owner_id alone decides ownership.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  status text not null default 'dreaming' check (status in ('dreaming', 'planning', 'booked')),
  start_date date,
  end_date date,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_dates_ordered check (start_date is null or end_date is null or end_date >= start_date)
);
create index trips_owner_id_idx on public.trips (owner_id);

create table public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and email like '_%@_%' and char_length(email) <= 254),
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (trip_id, email)
);
create index trip_members_email_idx on public.trip_members (email);
create unique index trip_members_one_owner_idx on public.trip_members (trip_id) where role = 'owner';

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

create trigger trips_touch_updated_at
before update on public.trips
for each row execute function private.touch_updated_at();

-- Lists the owner among the members. Access still comes from trips.owner_id.
create function private.add_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trip_members (trip_id, email, role)
  select new.id, lower(i.identity_data ->> 'email'), 'owner'
  from auth.identities i
  where i.user_id = new.owner_id
    and i.provider = 'google'
    and i.identity_data ->> 'email_verified' = 'true'
    and coalesce(i.identity_data ->> 'email', '') <> ''
  limit 1;
  return new;
end
$$;

create trigger trips_add_owner_member
after insert on public.trips
for each row execute function private.add_owner_member();

create function private.trip_role(p_trip uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1 from public.trips t
      where t.id = p_trip and t.owner_id = (select auth.uid())
    ) then 'owner'
    else (
      select m.role from public.trip_members m
      where m.trip_id = p_trip
        and m.role in ('editor', 'viewer')
        and m.email in (select private.google_emails())
      order by case m.role when 'editor' then 0 else 1 end
      limit 1
    )
  end
$$;

-- The caller's role on a trip for the interface; the super user acts as owner.
create function public.my_trip_role(p_trip uuid)
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when private.is_super() and exists (select 1 from public.trips t where t.id = p_trip) then 'owner'
    else private.trip_role(p_trip)
  end
$$;

revoke execute on function private.touch_updated_at(), private.add_owner_member(), private.trip_role(uuid) from public, anon;
grant execute on function private.trip_role(uuid) to authenticated;
revoke execute on function public.my_trip_role(uuid) from public, anon;
grant execute on function public.my_trip_role(uuid) to authenticated;

-- Column grants: ownership, ids and a member's email can never be changed.
revoke all on public.trips, public.trip_members from anon, authenticated, service_role;
grant select, delete on public.trips to authenticated;
grant insert (name, status, start_date, end_date) on public.trips to authenticated;
grant update (name, status, start_date, end_date) on public.trips to authenticated;
grant select, delete on public.trip_members to authenticated;
grant insert (trip_id, email, role) on public.trip_members to authenticated;
grant update (role) on public.trip_members to authenticated;

-- owner_id is compared directly so INSERT ... RETURNING sees the new row.
create policy trips_select on public.trips for select to authenticated
using (
  owner_id = (select auth.uid())
  or (select private.is_super())
  or private.trip_role(id) is not null
);

create policy trips_insert on public.trips for insert to authenticated
with check (owner_id = (select auth.uid()) and (select private.can_create_trips()));

create policy trips_update on public.trips for update to authenticated
using (
  owner_id = (select auth.uid())
  or (select private.is_super())
  or private.trip_role(id) = 'editor'
)
with check (
  owner_id = (select auth.uid())
  or (select private.is_super())
  or private.trip_role(id) = 'editor'
);

create policy trips_delete on public.trips for delete to authenticated
using (owner_id = (select auth.uid()) or (select private.is_super()));

-- Viewers see only their own row.
create policy trip_members_select on public.trip_members for select to authenticated
using (
  (select private.is_super())
  or private.trip_role(trip_id) in ('owner', 'editor')
  or email in (select private.google_emails())
);

create policy trip_members_insert on public.trip_members for insert to authenticated
with check (
  role in ('editor', 'viewer')
  and ((select private.is_super()) or private.trip_role(trip_id) = 'owner')
);

create policy trip_members_update on public.trip_members for update to authenticated
using (
  role <> 'owner'
  and ((select private.is_super()) or private.trip_role(trip_id) = 'owner')
)
with check (
  role in ('editor', 'viewer')
  and ((select private.is_super()) or private.trip_role(trip_id) = 'owner')
);

create policy trip_members_delete on public.trip_members for delete to authenticated
using (
  role <> 'owner'
  and ((select private.is_super()) or private.trip_role(trip_id) = 'owner')
);
