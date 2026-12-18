begin;
-- Fix the original 009 regex bound for both new and already repaired databases.
alter table public.calon_businesses drop constraint if exists calon_businesses_google_place_id_check;
alter table public.calon_businesses add constraint calon_businesses_google_place_id_check
 check(google_place_id is null or (char_length(google_place_id) between 1 and 512 and google_place_id ~ '^[A-Za-z0-9_-]+$'));
create table public.calon_feedback_reports(
 business_id uuid primary key references public.calon_businesses(id) on delete cascade,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=32000)
);
alter table public.calon_feedback_reports enable row level security;
revoke all on public.calon_feedback_reports from public,anon,authenticated;
grant select,insert,update,delete on public.calon_feedback_reports to authenticated;
create policy feedback_admin on public.calon_feedback_reports for all to authenticated
 using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())))
 with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))
 and exists(select 1 from public.calon_businesses b where b.id=calon_feedback_reports.business_id and b.active and 'reputation'=any(b.dashboard_order)));
create policy feedback_member on public.calon_feedback_reports for select to authenticated
 using (exists(select 1 from public.calon_memberships m join public.calon_businesses b on b.id=m.business_id
 where m.user_id=(select auth.uid()) and b.id=calon_feedback_reports.business_id and b.active and 'reputation'=any(b.dashboard_order)));
commit;
