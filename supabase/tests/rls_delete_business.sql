-- Run AFTER 011 on a test database with at least one founder. Fixtures roll back.
begin;
create temporary table deletion_test_ids as
select user_id as founder, gen_random_uuid() as outsider, gen_random_uuid() as target, gen_random_uuid() as other_shop
from public.calon_admins limit 1;
do $$ begin
 if (select count(*) from deletion_test_ids)<>1 then raise exception 'Need one test founder'; end if;
 if has_function_privilege('anon','public.calon_delete_business(uuid,text)','EXECUTE')
  or has_table_privilege('authenticated','public.calon_businesses','DELETE') then
  raise exception 'Unexpected delete privilege';
 end if;
end $$;
insert into public.calon_businesses(id,name,sector) select target,'Deletion test target','grocery' from deletion_test_ids
union all select other_shop,'Deletion test keep','grocery' from deletion_test_ids;
insert into public.calon_memberships(business_id,user_id) select target,founder from deletion_test_ids
union all select other_shop,founder from deletion_test_ids;
insert into public.calon_workspace_docs(business_id,kind,slot,data)
 select target,'rivals','main','{}'::jsonb from deletion_test_ids
 union all select other_shop,'rivals','main','{}'::jsonb from deletion_test_ids;
insert into public.calon_feedback_reports(business_id,data)
 select target,'{}'::jsonb from deletion_test_ids;
create temporary table deletion_usage_ids as
 with attempts as (
  insert into public.calon_pilot_usage(business_id,actor,kind)
  select target,founder,'text' from deletion_test_ids union all
  select other_shop,founder,'text' from deletion_test_ids
  returning id,business_id
 )
 select id,business_id from attempts;
grant select on deletion_test_ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',outsider::text,true),
 set_config('request.jwt.claims',json_build_object('sub',outsider,'role','authenticated')::text,true)
from deletion_test_ids;
do $$ begin
 begin
  perform public.calon_delete_business((select target from deletion_test_ids),'Deletion test target');
  raise exception 'Non-founder delete allowed';
 exception when insufficient_privilege then null;
 end;
end $$;
select set_config('request.jwt.claim.sub',founder::text,true),
 set_config('request.jwt.claims',json_build_object('sub',founder,'role','authenticated')::text,true)
from deletion_test_ids;
do $$ begin
 if public.calon_delete_business((select target from deletion_test_ids),'wrong name') then raise exception 'Incorrect confirmation accepted'; end if;
 if not exists(select 1 from public.calon_businesses where id=(select target from deletion_test_ids)) then raise exception 'Wrong confirmation deleted business'; end if;
 if not public.calon_delete_business((select target from deletion_test_ids),'Deletion test target') then raise exception 'Confirmed founder deletion failed'; end if;
 if public.calon_delete_business((select target from deletion_test_ids),'Deletion test target') then raise exception 'Missing business accepted'; end if;
end $$;
reset role;
do $$ begin
 if exists(select 1 from public.calon_businesses where id=(select target from deletion_test_ids))
 or exists(select 1 from public.calon_memberships where business_id=(select target from deletion_test_ids))
 or exists(select 1 from public.calon_workspace_docs where business_id=(select target from deletion_test_ids))
 or exists(select 1 from public.calon_feedback_reports where business_id=(select target from deletion_test_ids)) then
  raise exception 'Dependent records retained';
 end if;
 if not exists(select 1 from public.calon_businesses where id=(select other_shop from deletion_test_ids))
 or not exists(select 1 from public.calon_memberships where business_id=(select other_shop from deletion_test_ids))
 or not exists(select 1 from public.calon_workspace_docs where business_id=(select other_shop from deletion_test_ids)) then
  raise exception 'Unrelated workspace affected';
 end if;
 if not exists(select 1 from public.calon_pilot_usage u join deletion_usage_ids t on u.id=t.id
 where t.business_id=(select target from deletion_test_ids) and u.business_id is null and u.actor is null and u.kind='text') then
  raise exception 'Usage counter removed or identifiers retained';
 end if;
 if not exists(select 1 from public.calon_pilot_usage u join deletion_usage_ids t on u.id=t.id
 where t.business_id=(select other_shop from deletion_test_ids) and u.business_id=t.business_id and u.actor=(select founder from deletion_test_ids)) then
  raise exception 'Unrelated usage affected';
 end if;
 if not exists(select 1 from public.calon_admins where user_id=(select founder from deletion_test_ids)) then raise exception 'Founder lost'; end if;
end $$;
rollback;
select 'Founder deletion RLS checks passed' as result;
