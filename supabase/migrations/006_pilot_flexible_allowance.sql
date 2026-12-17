begin;
create or replace function public.calon_reserve_pilot_call(p_business uuid,p_module text,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
declare burst integer; overall integer;
begin
 if auth.uid() is null or p_kind is null or p_module is null or p_business is null then return false;end if;
 if not ((p_kind='text' and p_module in ('ask','campaigns','rivals','reputation','visibility','sales')) or (p_kind='search' and p_module in ('rivals','visibility','signals','local','reputation')) or (p_kind='image' and p_module='campaigns') or (p_kind='visibility' and p_module='visibility')) then return false;end if;
 if not exists(select 1 from public.calon_businesses b where b.id=p_business and b.active and p_module=any(b.dashboard_order) and (p_module<>'sales' or b.sales_enabled) and (exists(select 1 from public.calon_admins a where a.user_id=auth.uid()) or exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=auth.uid()))) then return false;end if;
 perform pg_catalog.pg_advisory_xact_lock(735052003);
 -- No per-day business caps. Keep a short abuse guard and founder overall cap.
 burst:=case p_kind when 'image' then 3 when 'visibility' then 4 when 'search' then 4 else 20 end;
 select l.overall_limit into overall from public.calon_pilot_limits l where l.kind=p_kind;
 if overall is null then return false;end if;
 if (select count(*) from public.calon_pilot_usage where kind=p_kind)>=overall or (select count(*) from public.calon_pilot_usage where kind=p_kind and created_at>=now()-interval '60 seconds' and business_id=p_business)>=burst then return false;end if;
 insert into public.calon_pilot_usage(business_id,actor,kind) values(p_business,auth.uid(),p_kind);return true;
end $$;
commit;
