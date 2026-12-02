-- JADWA one-time API grants fix.
--
-- Symptom this fixes: every table request from the app fails with
--   42501 "permission denied for table projects / profiles / analyses"
-- even though the tables and RLS policies exist and the API keys are valid.
--
-- Cause: the initial schema was applied by a role whose default privileges do
-- not include the Supabase API roles (anon / authenticated / service_role),
-- so the API roles have no table privileges. GRANTs alone are safe here:
-- Row Level Security stays the guard — the tables remain protected by their
-- policies (no policy = deny), exactly like Supabase's own standard setup.
--
-- Run this once in the Supabase SQL editor (or `supabase db push`). All
-- statements are idempotent.

-- 1) Let the API roles see the schema.
grant usage on schema public to anon, authenticated, service_role;

-- 2) Standard table privileges on the JADWA tables (and anything else in
--    public — the same posture Supabase applies by default).
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- 3) Keep objects created later working the same way (applies to objects
--    created by the role running this file, i.e. postgres in the SQL editor).
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;
