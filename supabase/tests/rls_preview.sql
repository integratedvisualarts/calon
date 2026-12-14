-- Development only. Replace three UUIDs with existing synthetic auth users.
-- Run after migration and founder bootstrap. Does not persist test data.
begin;
create temporary table ids (admin uuid, a uuid, b uuid, shop_a uuid, shop_b uuid);
insert into ids values ('REPLACE_FOUNDER_UUID'::uuid,'REPLACE_OWNER_A_UUID'::uuid,'REPLACE_OWNER_B_UUID'::uuid,gen_random_uuid(),gen_random_uuid());
-- As SQL Editor postgres, create fixtures. Avoid privileges on real data.
insert into public.calon_businesses(id,name,sector) select shop_a,'RLS test A','grocery' from ids union all select shop_b,'RLS test B','restaurant' from ids;
insert into public.calon_memberships(business_id,user_id) select shop_a,a from ids union all select shop_b,b from ids;
grant select on ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin
 if (select count(*) from public.calon_businesses where id in (select shop_a from ids union all select shop_b from ids))<>1 then raise exception 'Owner A tenant isolation failed'; end if;
 if exists(select 1 from public.calon_businesses where id=(select shop_b from ids)) then raise exception 'Owner A can read B'; end if;
 if exists(select 1 from public.calon_admins) then raise exception 'Owner A has admin rights'; end if;
 update public.calon_businesses set name='unauthorised' where id=(select shop_a from ids);
 if found then raise exception 'Owner A can modify configuration'; end if;
 begin
  insert into public.calon_memberships(business_id,user_id) select shop_b,a from ids;
  raise exception 'Owner A can self-grant membership';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from ids;
do $$ begin
 if exists(select 1 from public.calon_businesses where id=(select shop_a from ids)) or not exists(select 1 from public.calon_businesses where id=(select shop_b from ids)) then raise exception 'Owner B isolation failed'; end if;
end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from ids;
do $$ begin
 if (select count(*) from public.calon_businesses where id in (select shop_a from ids union all select shop_b from ids))<>2 then raise exception 'Founder access failed'; end if;
 update public.calon_businesses set active=false where id=(select shop_b from ids);
 if not found then raise exception 'Founder update failed'; end if;
 delete from public.calon_memberships where business_id=(select shop_a from ids) and user_id=(select a from ids);
 if not found then raise exception 'Founder revoke failed'; end if;
end $$;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_businesses where id=(select shop_a from ids)) then raise exception 'Revocation failed'; end if; end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_businesses where id=(select shop_b from ids)) then raise exception 'Suspension failed'; end if; end $$;
reset role;
rollback;
select 'RLS preview checks passed (rolled back)' as result;
