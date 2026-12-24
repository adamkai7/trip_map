-- Private schema, locked-down default grants, and who the super user and
-- allowed trip creators are. Nothing here is reachable through the Data API
-- except the functions granted at the end.

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- New objects are unreachable until a migration grants them.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres
  revoke execute on functions from public;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;

create table private.super_user (
  email text primary key check (email = lower(btrim(email)) and email like '_%@_%'),
  singleton boolean not null default true unique check (singleton)
);

create table private.owner_allowlist (
  email text primary key check (email = lower(btrim(email)) and email like '_%@_%')
);

alter table private.super_user enable row level security;
alter table private.owner_allowlist enable row level security;
revoke all on private.super_user, private.owner_allowlist from anon, authenticated, service_role;

-- The only emails that identify a person: verified addresses from their Google
-- identity. user_metadata is editable by the user and is never consulted.
create function private.google_emails()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(i.identity_data ->> 'email')
  from auth.identities i
  where i.user_id = (select auth.uid())
    and i.provider = 'google'
    and i.identity_data ->> 'email_verified' = 'true'
    and coalesce(i.identity_data ->> 'email', '') <> ''
$$;

create function private.is_super()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.super_user s
    where s.email in (select private.google_emails())
  )
$$;

create function private.can_create_trips()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_super() or exists (
    select 1 from private.owner_allowlist a
    where a.email in (select private.google_emails())
  )
$$;

-- Replaces both lists with what the server's settings say. Empty removes.
create function public.set_access_lists(p_super text, p_owners text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.super_user where true;
  if nullif(btrim(coalesce(p_super, '')), '') is not null then
    insert into private.super_user (email) values (lower(btrim(p_super)));
  end if;

  delete from private.owner_allowlist where true;
  insert into private.owner_allowlist (email)
  select distinct lower(btrim(e))
  from unnest(coalesce(p_owners, '{}')) as e
  where nullif(btrim(e), '') is not null;
end
$$;

-- A real table read for the daily keep-awake job.
create function public.ping()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from private.super_user
$$;

-- What the signed-in person may do, for showing or hiding controls.
create function public.my_access()
returns table (is_super boolean, can_create_trips boolean)
language sql
stable
security invoker
set search_path = ''
as $$
  select private.is_super(), private.can_create_trips()
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.google_emails(), private.is_super(), private.can_create_trips() to authenticated;

revoke execute on function public.set_access_lists(text, text[]), public.ping(), public.my_access() from public, anon, authenticated;
grant execute on function public.set_access_lists(text, text[]), public.ping() to service_role;
grant execute on function public.my_access() to authenticated;
