-- The tightened default grants stay: loosening them could expose later tables.
drop function public.my_access();
drop function public.ping();
drop function public.set_access_lists(text, text[]);
drop function private.can_create_trips();
drop function private.is_super();
drop function private.google_emails();
drop table private.owner_allowlist;
drop table private.super_user;
drop schema private;
