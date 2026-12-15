-- Additive pilot tools: request inbox and atomic API attempt limits.
begin;
create table public.calon_pilot_requests (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null references public.calon_businesses(id) on delete cascade,
 kind text not null check(kind in ('team','collabs')),
 brief text not null check(char_length(trim(brief)) between 1 and 1600),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 status text not null default 'new' check(status in ('new','acknowledged','completed'))
);
create index calon_requests_business_idx on public.calon_pilot_requests(business_id,created_at desc);
alter table public.calon_pilot_requests enable row level security;
revoke all on public.calon_pilot_requests from public,anon,authenticated;
grant select on public.calon_pilot_requests to authenticated;
grant insert(business_id,kind,brief) on public.calon_pilot_requests to authenticated;
grant update(status) on public.calon_pilot_requests to authenticated;
create policy requests_read on public.calon_pilot_requests for select to authenticated using (
 exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())) or
 exists(select 1 from public.calon_businesses b where b.id=business_id and b.active and kind=any(b.dashboard_order) and exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=(select auth.uid())))
);
create policy requests_insert on public.calon_pilot_requests for insert to authenticated with check (
 created_by=(select auth.uid()) and status='new' and
 exists(select 1 from public.calon_businesses b where b.id=business_id and b.active and kind=any(b.dashboard_order) and (exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=(select auth.uid())) or exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))))
);
create policy requests_admin_update on public.calon_pilot_requests for update to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))) with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
-- No direct API access to counters. Counters track attempts, including provider failures.
create table public.calon_pilot_usage (
 id bigint generated always as identity primary key,
 business_id uuid not null references public.calon_businesses(id) on delete restrict,
 actor uuid not null,
 kind text not null check(kind in ('text','image','visibility','search')),
 created_at timestamptz not null default now()
);
alter table public.calon_pilot_usage enable row level security;
revoke all on public.calon_pilot_usage from public,anon,authenticated;
create index calon_pilot_usage_kind_idx on public.calon_pilot_usage(kind,created_at,business_id);
create function public.calon_reserve_pilot_call(p_business uuid,p_module text,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
declare day_start timestamptz := date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'; per_shop integer; per_day integer; overall integer;
begin
 if auth.uid() is null or p_kind is null or p_module is null or p_business is null then return false;end if;
 if not ((p_kind='text' and p_module in ('ask','campaigns','rivals','reputation','visibility')) or (p_kind='search' and p_module in ('rivals','visibility')) or (p_kind='image' and p_module='campaigns') or (p_kind='visibility' and p_module='visibility')) then return false;end if;
 if not exists(select 1 from public.calon_businesses b where b.id=p_business and b.active and p_module=any(b.dashboard_order) and (exists(select 1 from public.calon_admins a where a.user_id=auth.uid()) or exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=auth.uid()))) then return false;end if;
 -- Global transaction lock prevents parallel calls bypassing the cap.
 perform pg_catalog.pg_advisory_xact_lock(735052003);
 per_shop:=case p_kind when 'image' then 2 when 'visibility' then 2 when 'search' then 2 else 12 end;
 per_day:=case p_kind when 'image' then 10 when 'visibility' then 15 when 'search' then 10 else 60 end;
 overall:=case p_kind when 'image' then 20 when 'visibility' then 100 when 'search' then 30 else 150 end;
 if (select count(*) from public.calon_pilot_usage where kind=p_kind)>=overall or
 (select count(*) from public.calon_pilot_usage where kind=p_kind and created_at>=day_start)>=per_day or
 (select count(*) from public.calon_pilot_usage where kind=p_kind and created_at>=day_start and business_id=p_business)>=per_shop then return false;end if;
 insert into public.calon_pilot_usage(business_id,actor,kind) values(p_business,auth.uid(),p_kind);
 return true;
end $$;
revoke all on function public.calon_reserve_pilot_call(uuid,text,text) from public,anon,authenticated;
grant execute on function public.calon_reserve_pilot_call(uuid,text,text) to authenticated;
commit;
