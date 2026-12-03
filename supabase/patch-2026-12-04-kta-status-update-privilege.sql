-- KTA verification fix: permit status-only PATCH, still restricted by RLS
-- policies and guard_profile(). Do not grant UPDATE on the whole table.
grant update (status) on public.profiles to authenticated;
