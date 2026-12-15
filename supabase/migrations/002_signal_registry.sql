-- Phase 5.2B: additive, non-sales, founder-verified pilot evidence.
-- Run once in the existing DEVELOPMENT project after migration 001.
begin;
create table public.calon_signals (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.calon_businesses(id) on delete cascade,
  category text not null check (category in ('local_event','weather','rival','visibility','reputation','business_observation')),
  title text not null check (char_length(trim(title)) between 1 and 120),
  evidence text not null check (char_length(trim(evidence)) between 1 and 1200),
  relevance text not null check (char_length(trim(relevance)) between 1 and 600),
  source_name text not null check (char_length(trim(source_name)) between 1 and 120),
  source_url text not null default '' check (char_length(source_url)<=500 and (source_url='' or source_url ~ '^https?://[^[:space:]]+$')),
  confidence text not null check (confidence in ('low','moderate','high')),
  limitations text not null check (char_length(trim(limitations)) between 1 and 600),
  observed_on date not null,
  expires_on date not null check (expires_on>=observed_on and expires_on<=observed_on+90),
  verified_by uuid not null default auth.uid() references auth.users(id),
  verified_at timestamptz not null default now(),
  withdrawn boolean not null default false
);
create index calon_signals_business_expiry_idx on public.calon_signals(business_id,expires_on,verified_at desc);
alter table public.calon_signals enable row level security;
revoke all on public.calon_signals from public, anon, authenticated;
grant select on public.calon_signals to authenticated;
grant insert (business_id,category,title,evidence,relevance,source_name,source_url,confidence,limitations,observed_on,expires_on) on public.calon_signals to authenticated;
grant update (withdrawn) on public.calon_signals to authenticated;
-- The existing businesses RLS also applies to the nested workspace check.
create policy signals_read on public.calon_signals for select to authenticated using (
  exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))
  or (not withdrawn and observed_on<=((now() at time zone 'UTC')::date) and expires_on>=((now() at time zone 'UTC')::date)
    and exists(select 1 from public.calon_businesses b where b.id=calon_signals.business_id and b.active and 'signals'=any(b.dashboard_order)
      and exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=(select auth.uid()))))
);
create policy signals_admin_insert on public.calon_signals for insert to authenticated with check (
  exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())) and verified_by=(select auth.uid()) and not withdrawn
  and observed_on<=((now() at time zone 'UTC')::date) and expires_on>=((now() at time zone 'UTC')::date)
  and exists(select 1 from public.calon_businesses b where b.id=calon_signals.business_id and b.active and 'signals'=any(b.dashboard_order))
);
-- Corrections are new evidence records; withdrawal is one-way. No delete grant.
create policy signals_admin_withdraw on public.calon_signals for update to authenticated using (
  not withdrawn and exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))
) with check (withdrawn and exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
commit;
