-- Private workspace storage. Apply after 003, in the pilot database only.
begin;
create table public.calon_workspace_docs (
 business_id uuid not null references public.calon_businesses(id) on delete cascade,
 kind text not null check(kind in ('rivals','research','brand','campaign','chat','sales')),
 slot text not null check(char_length(slot) between 1 and 64),
 data jsonb not null default '{}' check(jsonb_typeof(data)='object' and octet_length(data::text)<=90000),
 image text not null default '' check(length(image)<=2200000 and (image='' or image like 'data:image/jpeg;base64,%')),
 updated_at timestamptz not null default now(),
 primary key(business_id,kind,slot),
 check((kind in ('rivals','research','brand') and slot='main') or (kind='sales' and slot ~ '^\d{4}-\d{2}-\d{2}$') or (kind in ('campaign','chat') and slot ~ '^[0-9a-f-]{36}$')),
 check(image='' or kind in ('brand','campaign'))
);
alter table public.calon_workspace_docs enable row level security;
revoke all on public.calon_workspace_docs from public,anon,authenticated;
grant select,delete on public.calon_workspace_docs to authenticated;
grant insert(business_id,kind,slot,data,image),update(business_id,kind,slot,data,image) on public.calon_workspace_docs to authenticated;
create function public.calon_doc_access(p_business uuid,p_kind text,p_slot text) returns boolean
language sql stable security invoker set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.calon_businesses b where b.id=p_business and b.active and (
 (p_kind='sales' and b.sales_enabled and 'sales'=any(b.dashboard_order)) or
 (p_kind='chat' and p_slot=auth.uid()::text and 'ask'=any(b.dashboard_order)) or
 (p_kind in ('brand','campaign') and 'campaigns'=any(b.dashboard_order)) or
 (p_kind='rivals' and 'rivals'=any(b.dashboard_order)) or
 (p_kind='research' and b.dashboard_order && array['signals','local','rivals','visibility','reputation']::text[])
 ) and (exists(select 1 from public.calon_admins a where a.user_id=auth.uid()) or exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=auth.uid())))
$$;
revoke all on function public.calon_doc_access(uuid,text,text) from public,anon,authenticated;
grant execute on function public.calon_doc_access(uuid,text,text) to authenticated;
create policy docs_read on public.calon_workspace_docs for select to authenticated using (public.calon_doc_access(business_id,kind,slot));
create policy docs_insert on public.calon_workspace_docs for insert to authenticated with check (public.calon_doc_access(business_id,kind,slot));
create policy docs_update on public.calon_workspace_docs for update to authenticated using (public.calon_doc_access(business_id,kind,slot)) with check (public.calon_doc_access(business_id,kind,slot));
create policy docs_delete on public.calon_workspace_docs for delete to authenticated using (public.calon_doc_access(business_id,kind,slot));
create function public.calon_doc_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.business_id,old.kind,old.slot) is distinct from (new.business_id,new.kind,new.slot) then raise exception 'Record identity cannot change';end if;
 if tg_op='INSERT' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.business_id::text||new.kind,0));
  if not exists(select 1 from public.calon_workspace_docs d where d.business_id=new.business_id and d.kind=new.kind and d.slot=new.slot) and (select count(*) from public.calon_workspace_docs d where d.business_id=new.business_id and d.kind=new.kind)>=(case new.kind when 'campaign' then 25 when 'sales' then 90 when 'chat' then 20 else 1 end) then raise exception 'Workspace storage limit reached';end if;
 end if;
 new.updated_at=now();return new;
end $$;
revoke all on function public.calon_doc_limit() from public,anon,authenticated;
create trigger calon_doc_limit_trigger before insert or update on public.calon_workspace_docs for each row execute function public.calon_doc_limit();
-- Founder-controlled lifetime attempt caps; keep the original conservative pilot defaults.
create table public.calon_pilot_limits (
 kind text primary key check(kind in ('text','image','visibility','search')),
 overall_limit integer not null check(overall_limit between 1 and 10000)
);
insert into public.calon_pilot_limits(kind,overall_limit) values ('text',150),('image',20),('visibility',100),('search',30);
alter table public.calon_pilot_limits enable row level security;
revoke all on public.calon_pilot_limits from public,anon,authenticated;
grant select on public.calon_pilot_limits to authenticated;
grant update(overall_limit) on public.calon_pilot_limits to authenticated;
create policy limits_admin_read on public.calon_pilot_limits for select to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create policy limits_admin_update on public.calon_pilot_limits for update to authenticated using (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid()))) with check (exists(select 1 from public.calon_admins a where a.user_id=(select auth.uid())));
create function public.calon_pilot_usage_summary() returns table(kind text,overall_limit integer,attempts bigint) language sql stable security definer set search_path='' as $$
 select l.kind,l.overall_limit,(select count(*) from public.calon_pilot_usage u where u.kind=l.kind) from public.calon_pilot_limits l where exists(select 1 from public.calon_admins a where a.user_id=auth.uid()) order by l.kind
$$;
revoke all on function public.calon_pilot_usage_summary() from public,anon,authenticated;
grant execute on function public.calon_pilot_usage_summary() to authenticated;
-- Permit vision extraction only for opted-in sales, and web research for enabled intelligence modules.
create or replace function public.calon_reserve_pilot_call(p_business uuid,p_module text,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
declare day_start timestamptz := date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'; per_shop integer; per_day integer; overall integer;
begin
 if auth.uid() is null or p_kind is null or p_module is null or p_business is null then return false;end if;
 if not ((p_kind='text' and p_module in ('ask','campaigns','rivals','reputation','visibility','sales')) or (p_kind='search' and p_module in ('rivals','visibility','signals','local','reputation')) or (p_kind='image' and p_module='campaigns') or (p_kind='visibility' and p_module='visibility')) then return false;end if;
 if not exists(select 1 from public.calon_businesses b where b.id=p_business and b.active and p_module=any(b.dashboard_order) and (p_module<>'sales' or b.sales_enabled) and (exists(select 1 from public.calon_admins a where a.user_id=auth.uid()) or exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=auth.uid()))) then return false;end if;
 perform pg_catalog.pg_advisory_xact_lock(735052003);
 per_shop:=case p_kind when 'image' then 2 when 'visibility' then 2 when 'search' then 2 else 12 end;
 per_day:=case p_kind when 'image' then 10 when 'visibility' then 15 when 'search' then 10 else 60 end;
 -- Preserve existing spend limits until founder explicitly authorises increases.
 select l.overall_limit into overall from public.calon_pilot_limits l where l.kind=p_kind;
 if overall is null then return false;end if;
 if (select count(*) from public.calon_pilot_usage where kind=p_kind)>=overall or (select count(*) from public.calon_pilot_usage where kind=p_kind and created_at>=day_start)>=per_day or (select count(*) from public.calon_pilot_usage where kind=p_kind and created_at>=day_start and business_id=p_business)>=per_shop then return false;end if;
 insert into public.calon_pilot_usage(business_id,actor,kind) values(p_business,auth.uid(),p_kind);return true;
end $$;
commit;
