begin;
alter table public.calon_businesses add column if not exists digital_identity jsonb not null default '{"profiles":[],"events":[]}'::jsonb;
-- Existing founder-only business UPDATE/INSERT RLS applies to this column.
commit;
