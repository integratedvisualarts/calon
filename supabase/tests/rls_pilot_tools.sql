-- Run with synthetic users, immediately after migration 003. Rolls back all fixtures.
begin;
create temporary table pilot_tool_ids(admin uuid,a uuid,b uuid,shop_a uuid,shop_b uuid,req_a uuid,req_b uuid);
insert into pilot_tool_ids values('REPLACE_FOUNDER_UUID'::uuid,'REPLACE_OWNER_A_UUID'::uuid,'REPLACE_OWNER_B_UUID'::uuid,gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid());
do $$ begin
 if (select count(distinct x) from pilot_tool_ids cross join lateral unnest(array[admin,a,b]) as u(x))<>3 then raise exception 'Use three distinct test users';end if;
 if not exists(select 1 from public.calon_admins where user_id=(select admin from pilot_tool_ids)) then raise exception 'Founder must be an admin';end if;
 if exists(select 1 from public.calon_admins where user_id in (select a from pilot_tool_ids union all select b from pilot_tool_ids)) then raise exception 'Test owners must not be admins';end if;
 if has_function_privilege('anon','public.calon_reserve_pilot_call(uuid,text,text)','EXECUTE') or has_any_column_privilege('anon','public.calon_pilot_requests','SELECT') or has_any_column_privilege('anon','public.calon_pilot_requests','INSERT') or has_any_column_privilege('authenticated','public.calon_pilot_usage','SELECT') or has_any_column_privilege('authenticated','public.calon_pilot_usage','INSERT') then raise exception 'Unexpected API privileges';end if;
end $$;
insert into public.calon_businesses(id,name,sector) select shop_a,'Tool test A','grocery' from pilot_tool_ids union all select shop_b,'Tool test B','restaurant' from pilot_tool_ids;
insert into public.calon_memberships(business_id,user_id) select shop_a,a from pilot_tool_ids union all select shop_b,b from pilot_tool_ids;
insert into public.calon_pilot_requests(id,business_id,kind,brief,created_by) select req_a,shop_a,'team','Fixture A',a from pilot_tool_ids union all select req_b,shop_b,'collabs','Fixture B',b from pilot_tool_ids;
grant select on pilot_tool_ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin
 if not exists(select 1 from public.calon_pilot_requests where id=(select req_a from pilot_tool_ids)) or exists(select 1 from public.calon_pilot_requests where id=(select req_b from pilot_tool_ids)) then raise exception 'Request tenant isolation failed';end if;
 insert into public.calon_pilot_requests(business_id,kind,brief) select shop_a,'collabs','Own request fixture' from pilot_tool_ids;
 begin insert into public.calon_pilot_requests(business_id,kind,brief) select shop_b,'team','Forbidden' from pilot_tool_ids;raise exception 'Owner wrote to another tenant';exception when insufficient_privilege then null;end;
 update public.calon_pilot_requests set status='completed' where id=(select req_a from pilot_tool_ids);if found then raise exception 'Owner changed status';end if;
 if public.calon_reserve_pilot_call((select shop_b from pilot_tool_ids),'ask','text') then raise exception 'Cross-tenant AI allowance';end if;
 if public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'ask','image') then raise exception 'Invalid action allowance';end if;
 if not public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'campaigns','image') or not public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'campaigns','image') then raise exception 'Own allowance rejected';end if;
 if public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'campaigns','image') then raise exception 'Daily per-business image cap failed';end if;
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin if exists(select 1 from public.calon_pilot_requests where id=(select req_a from pilot_tool_ids)) or not exists(select 1 from public.calon_pilot_requests where id=(select req_b from pilot_tool_ids)) then raise exception 'Owner B isolation failed';end if;end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin
 if (select count(*) from public.calon_pilot_requests where id in(select req_a from pilot_tool_ids union all select req_b from pilot_tool_ids))<>2 then raise exception 'Founder inbox access failed';end if;
 update public.calon_pilot_requests set status='acknowledged' where id=(select req_a from pilot_tool_ids);if not found then raise exception 'Founder status update failed';end if;
 update public.calon_businesses set dashboard_order=array['signals'] where id=(select shop_a from pilot_tool_ids);
 update public.calon_businesses set active=false where id=(select shop_b from pilot_tool_ids);
end $$;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin
 if exists(select 1 from public.calon_pilot_requests where business_id=(select shop_a from pilot_tool_ids)) or public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'ask','text') then raise exception 'Disabled module access';end if;
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin if exists(select 1 from public.calon_pilot_requests where id=(select req_b from pilot_tool_ids)) or public.calon_reserve_pilot_call((select shop_b from pilot_tool_ids),'ask','text') then raise exception 'Suspended workspace access';end if;end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from pilot_tool_ids;
update public.calon_businesses set dashboard_order=array['signals','ask','team'] where id=(select shop_a from pilot_tool_ids);
delete from public.calon_memberships where business_id=(select shop_a from pilot_tool_ids) and user_id=(select a from pilot_tool_ids);
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from pilot_tool_ids;
do $$ begin if exists(select 1 from public.calon_pilot_requests where business_id=(select shop_a from pilot_tool_ids)) or public.calon_reserve_pilot_call((select shop_a from pilot_tool_ids),'ask','text') then raise exception 'Revoked owner access';end if;end $$;
reset role;
rollback;
select 'Pilot tools RLS and allowance checks passed (rolled back)' as result;
