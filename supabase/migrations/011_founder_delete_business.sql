-- Allow founder-confirmed deletion while retaining aggregate API attempt counts.
-- Applying this migration alone does not delete any existing business or its data.
begin;

-- Only the founder-only RPC below nulls these identifiers on a deleted workspace's
-- accounting rows. Keep the restrictive FK, so an accidental direct table delete
-- cannot silently discard the usage ledger.
alter table public.calon_pilot_usage alter column business_id drop not null;
alter table public.calon_pilot_usage alter column actor drop not null;

create or replace function public.calon_delete_business(p_business uuid,p_confirmation text)
returns boolean
language plpgsql security definer set search_path='' as $$
declare current_name text;
begin
 if auth.uid() is null or not exists(
  select 1 from public.calon_admins a where a.user_id=auth.uid()
 ) then
  raise exception 'Founder access required' using errcode='42501';
 end if;
 if p_business is null or p_confirmation is null or char_length(p_confirmation)>120 then return false; end if;

 -- Serialize with the existing AI allowance reservation function. A concurrent
 -- request after deletion cannot create a new linked usage row because of the FK.
 perform pg_catalog.pg_advisory_xact_lock(735052003);
 select b.name into current_name from public.calon_businesses b
  where b.id=p_business for update;
 if not found or current_name is distinct from p_confirmation then return false; end if;

 -- Retain attempt kind/time (global limits count all rows); remove actor and
 -- business association from only the deleted business's usage records.
 update public.calon_pilot_usage set business_id=null,actor=null where business_id=p_business;

 -- Existing cascading FKs remove memberships, docs, artwork, feedback,
 -- visibility audits, product summaries, signals and requests atomically.
 -- Auth users and the founder table are never deleted.
 delete from public.calon_businesses where id=p_business;
 if not found then raise exception 'Business deletion did not complete'; end if;
 return true;
end $$;

revoke all on function public.calon_delete_business(uuid,text) from public,anon,authenticated;
grant execute on function public.calon_delete_business(uuid,text) to authenticated;
commit;
