-- Phase 5.1: run once in a NEW development Supabase project.
-- No seed data, no real users, no service-role key in the app.
begin;
create table public.calon_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.calon_businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  sector text not null check (sector in ('restaurant','grocery','barber','other')),
  location text not null default '' check (char_length(location)<=200),
  website text not null default '' check (char_length(website)<=500),
  sales_enabled boolean not null default false,
  active boolean not null default true,
  dashboard_order text[] not null default array['signals','local','rivals','visibility','reputation','campaigns','collabs','team','ask'],
  created_at timestamptz not null default now(),
  check (dashboard_order <@ array['signals','local','rivals','visibility','reputation','campaigns','collabs','team','ask','sales']::text[]),
  check (cardinality(dashboard_order) between 1 and 10),
  check (array_position(dashboard_order,null) is null),
  check (sales_enabled or not ('sales'=any(dashboard_order)))
);
create table public.calon_memberships (
  business_id uuid not null references public.calon_businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (business_id,user_id)
);
create index calon_memberships_user_idx on public.calon_memberships(user_id);
alter table public.calon_admins enable row level security;
alter table public.calon_businesses enable row level security;
alter table public.calon_memberships enable row level security;
revoke all on public.calon_admins, public.calon_businesses, public.calon_memberships from public, anon, authenticated;
grant select on public.calon_admins to authenticated;
grant select,insert,update on public.calon_businesses to authenticated;
grant select,insert,delete on public.calon_memberships to authenticated;
create policy admin_self_read on public.calon_admins for select to authenticated using (user_id=(select auth.uid()));
create policy memberships_read on public.calon_memberships for select to authenticated using (user_id=(select auth.uid()) or exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create policy memberships_admin_insert on public.calon_memberships for insert to authenticated with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create policy memberships_admin_delete on public.calon_memberships for delete to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create policy businesses_read on public.calon_businesses for select to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())) or (active and exists(select 1 from public.calon_memberships m where m.business_id=calon_businesses.id and m.user_id=(select auth.uid()))));
create policy businesses_admin_insert on public.calon_businesses for insert to authenticated with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create policy businesses_admin_update on public.calon_businesses for update to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))) with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
commit;
