-- Pilot only. Private, immutable versions; only explicit preference flag is mutable.
begin;
create table if not exists public.calon_chat_artwork (
 business_id uuid not null references public.calon_businesses(id) on delete cascade,
 actor uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id uuid not null,
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=24000),
 base_image text not null check(length(base_image) between 24 and 1800000 and base_image like 'data:image/jpeg;base64,%'),
 image text not null check(length(image) between 24 and 2200000 and image like 'data:image/jpeg;base64,%'),
 preferred boolean not null default false,
 created_at timestamptz not null default now(),
 primary key(business_id,actor,id)
);
alter table public.calon_chat_artwork enable row level security;
revoke all on public.calon_chat_artwork from public,anon,authenticated;
grant select,delete on public.calon_chat_artwork to authenticated;
grant insert(business_id,id,data,base_image,image),update(preferred) on public.calon_chat_artwork to authenticated;
drop policy if exists art_read on public.calon_chat_artwork;
drop policy if exists art_insert on public.calon_chat_artwork;
drop policy if exists art_update on public.calon_chat_artwork;
drop policy if exists art_delete on public.calon_chat_artwork;
create policy art_read on public.calon_chat_artwork for select to authenticated using (actor=(select auth.uid()) and public.calon_doc_access(business_id,'chat',actor::text) and public.calon_doc_access(business_id,'campaign',id::text));
create policy art_insert on public.calon_chat_artwork for insert to authenticated with check (actor=(select auth.uid()) and public.calon_doc_access(business_id,'chat',actor::text) and public.calon_doc_access(business_id,'campaign',id::text));
create policy art_update on public.calon_chat_artwork for update to authenticated using (actor=(select auth.uid()) and public.calon_doc_access(business_id,'chat',actor::text) and public.calon_doc_access(business_id,'campaign',id::text)) with check (actor=(select auth.uid()) and public.calon_doc_access(business_id,'chat',actor::text) and public.calon_doc_access(business_id,'campaign',id::text));
create policy art_delete on public.calon_chat_artwork for delete to authenticated using (actor=(select auth.uid()) and public.calon_doc_access(business_id,'chat',actor::text) and public.calon_doc_access(business_id,'campaign',id::text));
-- Bounded pilot storage, independent of shared campaign library limit.
create or replace function public.calon_chat_artwork_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.business_id::text||new.actor::text||'artwork',0));
 if (select count(*) from public.calon_chat_artwork a where a.business_id=new.business_id and a.actor=new.actor)>=300 then raise exception 'Private artwork history storage limit reached';end if;
 return new;
end $$;
revoke all on function public.calon_chat_artwork_limit() from public,anon,authenticated;
drop trigger if exists art_limit on public.calon_chat_artwork;
create trigger art_limit before insert on public.calon_chat_artwork for each row execute function public.calon_chat_artwork_limit();
commit;
