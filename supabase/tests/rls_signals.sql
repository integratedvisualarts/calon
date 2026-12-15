-- SQL Editor as postgres. Replace the three placeholders with EXISTING test users.
-- Synthetic fixtures only. Entire test is rolled back.
begin;
create temporary table ids (admin uuid,a uuid,b uuid,shop_a uuid,shop_b uuid,signal_a uuid,signal_b uuid,expired uuid);
insert into ids values ('REPLACE_FOUNDER_UUID'::uuid,'REPLACE_OWNER_A_UUID'::uuid,'REPLACE_OWNER_B_UUID'::uuid,gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid());
do $$ begin
 if (select count(distinct x) from ids cross join lateral unnest(array[admin,a,b]) as u(x))<>3 then raise exception 'Use three distinct users'; end if;
 if not exists(select 1 from public.calon_admins where user_id=(select admin from ids)) then raise exception 'Founder is not admin'; end if;
 if exists(select 1 from public.calon_admins where user_id in (select a from ids union all select b from ids)) then raise exception 'Test owners must not be admins'; end if;
 if has_table_privilege('anon','public.calon_signals','SELECT') or has_any_column_privilege('anon','public.calon_signals','SELECT') or has_any_column_privilege('anon','public.calon_signals','INSERT') or has_any_column_privilege('anon','public.calon_signals','UPDATE') then raise exception 'Anonymous signal privileges'; end if;
end $$;
insert into public.calon_businesses(id,name,sector) select shop_a,'Signal test A','grocery' from ids union all select shop_b,'Signal test B','restaurant' from ids;
insert into public.calon_memberships(business_id,user_id) select shop_a,a from ids union all select shop_b,b from ids;
-- SQL Editor fixtures include expired evidence that cannot be inserted through the app.
insert into public.calon_signals(id,business_id,category,title,evidence,relevance,source_name,confidence,limitations,observed_on,expires_on,verified_by)
select signal_a,shop_a,'local_event','Fixture A','Synthetic','Synthetic','Test','moderate','Synthetic',(now() at time zone 'UTC')::date,(now() at time zone 'UTC')::date+1,admin from ids union all
select signal_b,shop_b,'local_event','Fixture B','Synthetic','Synthetic','Test','moderate','Synthetic',(now() at time zone 'UTC')::date,(now() at time zone 'UTC')::date+1,admin from ids union all
select expired,shop_a,'weather','Expired fixture','Synthetic','Synthetic','Test','low','Synthetic',(now() at time zone 'UTC')::date-2,(now() at time zone 'UTC')::date-1,admin from ids;
grant select on ids to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin
 if not exists(select 1 from public.calon_signals where id=(select signal_a from ids)) or exists(select 1 from public.calon_signals where id in (select signal_b from ids union all select expired from ids)) then raise exception 'Owner A visibility failed'; end if;
 update public.calon_signals set withdrawn=true where id=(select signal_a from ids);if found then raise exception 'Owner A can withdraw';end if;
 begin
 insert into public.calon_signals(business_id,category,title,evidence,relevance,source_name,confidence,limitations,observed_on,expires_on) select shop_a,'weather','Forbidden','Synthetic','Synthetic','Test','low','Synthetic',(now() at time zone 'UTC')::date,(now() at time zone 'UTC')::date from ids;
 raise exception 'Owner A can insert';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from ids;
do $$ begin if not exists(select 1 from public.calon_signals where id=(select signal_b from ids)) or exists(select 1 from public.calon_signals where id=(select signal_a from ids)) then raise exception 'Owner B visibility failed';end if;end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from ids;
do $$ begin
 if (select count(*) from public.calon_signals where id in (select signal_a from ids union all select signal_b from ids union all select expired from ids))<>3 then raise exception 'Founder read failed';end if;
 insert into public.calon_signals(business_id,category,title,evidence,relevance,source_name,confidence,limitations,observed_on,expires_on) select shop_a,'weather','Founder insert fixture','Synthetic','Synthetic','Test','low','Synthetic',(now() at time zone 'UTC')::date,(now() at time zone 'UTC')::date from ids;
 if not found then raise exception 'Founder insert failed';end if;
 begin update public.calon_signals set title='Not allowed' where id=(select signal_a from ids);raise exception 'Founder could rewrite evidence';exception when insufficient_privilege then null;end;
 update public.calon_signals set withdrawn=true where id=(select signal_a from ids);if not found then raise exception 'Founder withdrawal failed';end if;
 update public.calon_signals set withdrawn=false where id=(select signal_a from ids);if found then raise exception 'Founder could restore withdrawn evidence';end if;
 update public.calon_businesses set active=false where id=(select shop_b from ids);
end $$;
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_signals where id=(select signal_a from ids)) then raise exception 'Withdrawn evidence visible';end if;end $$;
select set_config('request.jwt.claim.sub',b::text,true),set_config('request.jwt.claims',json_build_object('sub',b,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_signals where id=(select signal_b from ids)) then raise exception 'Suspended workspace evidence visible';end if;end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from ids;
update public.calon_businesses set active=true,dashboard_order=array['local'] where id=(select shop_a from ids);
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_signals where business_id=(select shop_a from ids)) then raise exception 'Disabled module evidence visible';end if;end $$;
select set_config('request.jwt.claim.sub',admin::text,true),set_config('request.jwt.claims',json_build_object('sub',admin,'role','authenticated')::text,true) from ids;
update public.calon_businesses set dashboard_order=array['signals'] where id=(select shop_a from ids);
delete from public.calon_memberships where business_id=(select shop_a from ids) and user_id=(select a from ids);
select set_config('request.jwt.claim.sub',a::text,true),set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true) from ids;
do $$ begin if exists(select 1 from public.calon_signals where business_id=(select shop_a from ids)) then raise exception 'Revoked owner evidence visible';end if;end $$;
reset role;
rollback;
select 'Signal registry RLS checks passed (rolled back)' as result;
