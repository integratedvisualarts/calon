-- Synthetic fixtures only; rollback after all checks.
begin;
create temporary table workspace_test_ids(admin uuid,a uuid,b uuid,shop_a uuid,shop_b uuid,draft uuid);
insert into workspace_test_ids values('REPLACE_FOUNDER_UUID'::uuid,'REPLACE_OWNER_A_UUID'::uuid,'REPLACE_OWNER_B_UUID'::uuid,gen_random_uuid(),gen_random_uuid(),gen_random_uuid());
do $$ begin
 if not exists(select 1 from public.calon_admins where user_id=(select admin from workspace_test_ids)) or exists(select 1 from public.calon_admins where user_id in (select a from workspace_test_ids union all select b from workspace_test_ids)) then raise exception 'Use founder and two non-admin test accounts';end if;
 if has_table_privilege('anon','public.calon_workspace_docs','SELECT') or has_any_column_privilege('anon','public.calon_workspace_docs','INSERT') or has_function_privilege('anon','public.calon_doc_access(uuid,text,text)','EXECUTE') then raise exception 'Anonymous workspace access';end if;
end $$;
insert into public.calon_businesses(id,name,sector,sales_enabled,dashboard_order) select shop_a,'Workspace test A','grocery',true,array['signals','local','rivals','visibility','reputation','campaigns','ask','sales'] from workspace_test_ids union all select shop_b,'Workspace test B','restaurant',false,array['signals','local','rivals','visibility','reputation','campaigns','ask'] from workspace_test_ids;
insert into public.calon_memberships(business_id,user_id) select shop_a,a from workspace_test_ids union all select shop_b,b from workspace_test_ids;
grant select on workspace_test_ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from workspace_test_ids;
do $$ begin
 if exists(select 1 from public.calon_pilot_limits) or exists(select 1 from public.calon_pilot_usage_summary()) then raise exception 'Owner can read founder usage';end if;
 update public.calon_pilot_limits set overall_limit=1000 where kind='image';if found then raise exception 'Owner can alter pilot allowances';end if;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'campaign',draft::text,'{"title":"Test A"}' from workspace_test_ids;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'campaign',draft::text,'{"title":"Updated A"}' from workspace_test_ids on conflict(business_id,kind,slot) do update set business_id=excluded.business_id,kind=excluded.kind,slot=excluded.slot,data=excluded.data,image=excluded.image;
 if not exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids) and data->>'title'='Updated A') then raise exception 'Upsert failed';end if;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'sales','2026-12-01','{"date":"2026-12-01","pence":1000,"confirmed":true}' from workspace_test_ids;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'chat',a::text,'{"messages":[]}' from workspace_test_ids;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'rivals','main','{"rivals":[]}' from workspace_test_ids;
 insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'research','main','{"sections":[]}' from workspace_test_ids;
 begin insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_b,'rivals','main','{}' from workspace_test_ids;raise exception 'Cross-tenant insert allowed';exception when insufficient_privilege then null;end;
 begin insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_a,'chat',b::text,'{}' from workspace_test_ids;raise exception 'Another user chat write allowed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from workspace_test_ids;
do $$ begin
 if exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids)) then raise exception 'Cross-tenant read allowed';end if;
 update public.calon_workspace_docs set data='{}' where business_id=(select shop_a from workspace_test_ids);if found then raise exception 'Cross-tenant update allowed';end if;
 delete from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids);if found then raise exception 'Cross-tenant delete allowed';end if;
 begin insert into public.calon_workspace_docs(business_id,kind,slot,data) select shop_b,'sales','2026-12-01','{}' from workspace_test_ids;raise exception 'Opted-out sales insert allowed';exception when insufficient_privilege then null;end;
 if public.calon_reserve_pilot_call((select shop_b from workspace_test_ids),'sales','text') then raise exception 'Opted-out sales extraction allowed';end if;
end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from workspace_test_ids;
do $$ begin
 if not exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids) and kind='campaign') then raise exception 'Founder workspace read failed';end if;
 if (select count(*) from public.calon_pilot_usage_summary())<>4 then raise exception 'Founder usage summary failed';end if;
 update public.calon_pilot_limits set overall_limit=500 where kind='image';if not found then raise exception 'Founder allowance update failed';end if;
 if exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids) and kind='chat') then raise exception 'Founder can read private owner chat';end if;
 insert into public.calon_memberships(business_id,user_id) select shop_a,b from workspace_test_ids;
 update public.calon_businesses set sales_enabled=false,dashboard_order=array_remove(dashboard_order,'sales') where id=(select shop_a from workspace_test_ids);
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from workspace_test_ids;
do $$ begin
 if not exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids) and kind='campaign') then raise exception 'Shared campaign access failed';end if;
 if exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids) and kind in ('chat','sales')) then raise exception 'Private chat or opted-out sales read allowed';end if;
end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from workspace_test_ids;
update public.calon_businesses set active=false where id=(select shop_a from workspace_test_ids);
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from workspace_test_ids;
do $$ begin if exists(select 1 from public.calon_workspace_docs where business_id=(select shop_a from workspace_test_ids)) then raise exception 'Suspended workspace data visible';end if;end $$;
reset role;
rollback;
select 'Workspace RLS checks passed' as result;
