begin;
-- Only the founder-confirmed ID is retained. Existing business RLS applies.
alter table public.calon_businesses add column if not exists google_place_id text
 check (google_place_id ~ '^[A-Za-z0-9_-]{1,512}$');
create or replace function public.calon_places_clear_link() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.name is distinct from old.name or new.location is distinct from old.location then
   new.google_place_id:=null;
 end if;
 return new;
end $$;
drop trigger if exists calon_places_clear_link on public.calon_businesses;
create trigger calon_places_clear_link before update of name,location on public.calon_businesses
 for each row execute function public.calon_places_clear_link();
create table if not exists public.calon_places_attempts(
 method text not null check(method in ('details','text','nearby')),
 requested_at timestamptz not null default clock_timestamp()
);
alter table public.calon_places_attempts enable row level security;
revoke all on public.calon_places_attempts from public,anon,authenticated;
create index if not exists calon_places_attempts_time on public.calon_places_attempts(method,requested_at);
create or replace function public.calon_places_usage() returns table(method text, attempts bigint)
language sql security definer set search_path='' as $$
 select a.method,count(*) from public.calon_places_attempts a
 where a.requested_at>=date_trunc('day',now(),'UTC')
 and exists(select 1 from public.calon_admins where user_id=auth.uid()) group by a.method;
$$;
create or replace function public.calon_places_reserve(p_business uuid,p_method text,p_module text)
returns boolean language plpgsql security definer set search_path='' as $$
declare t timestamptz; founder boolean;
begin
 if auth.uid() is null or p_method is null or p_module is null or
 not ((p_module='founder' and p_method='text') or (p_module='rivals' and p_method in ('details','nearby','text')) or
 (p_module='reputation' and p_method='details')) then return false; end if;
 founder:=exists(select 1 from public.calon_admins where user_id=auth.uid());
 if not exists(select 1 from public.calon_businesses b where b.id=p_business and b.active
 and ((p_module='founder' and founder) or (p_module=any(b.dashboard_order) and
 (founder or exists(select 1 from public.calon_memberships m where m.business_id=b.id and m.user_id=auth.uid())))))
 then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(735052009);
 t:=clock_timestamp();
 if (select count(*) from public.calon_places_attempts where method=p_method and requested_at>=date_trunc('day',t,'UTC')) >=
 (case when p_method='details' then 100 else 30 end)
 or (select count(*) from public.calon_places_attempts where method=p_method and requested_at>=t-interval '60 seconds') >=
 (case when p_method='details' then 20 else 10 end) then return false; end if;
 insert into public.calon_places_attempts values(p_method,t);
 return true;
end $$;
revoke all on function public.calon_places_reserve(uuid,text,text), public.calon_places_usage() from public,anon;
grant execute on function public.calon_places_reserve(uuid,text,text), public.calon_places_usage() to authenticated;
commit;
