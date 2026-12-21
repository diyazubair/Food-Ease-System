-- Apply after schema.sql. Only a trusted operator may assign admin.
begin;
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('donor','beneficiary','admin')),
  full_name varchar(100) not null check (length(trim(full_name))>=2),
  phone text not null check (phone ~ '^[+]?[0-9]{7,15}$'),
  location varchar(200) not null check (length(trim(location))>=2)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
grant select, insert, update(full_name,phone,location) on public.profiles to authenticated;
create policy view_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy join_self on public.profiles for insert to authenticated
  with check(id=(select auth.uid()) and role in ('donor','beneficiary'));
create policy edit_self on public.profiles for update to authenticated
  using(id=(select auth.uid())) with check(id=(select auth.uid()));

alter table public.donations
  add column latitude double precision check(latitude between -90 and 90),
  add column longitude double precision check(longitude between -180 and 180),
  add constraint coordinate_pair check ((latitude is null)=(longitude is null)),
  add column review text not null default 'pending' check(review in ('pending','approved','flagged','restricted','removed')),
  add column reason varchar(500),
  add column version integer not null default 1,
  add constraint reason_required check(review not in ('flagged','restricted','removed') or length(trim(coalesce(reason,'')))>0);

create function public.account_role() returns text language sql stable security invoker set search_path=''
as $$ select role from public.profiles where id=(select auth.uid()) $$;
revoke all on function public.account_role() from public,anon;
grant execute on function public.account_role() to authenticated;

alter policy add_own on public.donations with check(
  (select public.account_role())='donor' and donor_id=(select auth.uid()) and review='pending' and reason is null and version=1);
alter policy edit_own on public.donations using(
  (select public.account_role())='donor' and donor_id=(select auth.uid()) and review<>'removed')
  with check(donor_id=(select auth.uid()) and (select public.account_role())='donor');
create policy browse on public.donations for select to authenticated using(
  (select public.account_role())='beneficiary' and available and collection_end>now() and review='approved');
create policy moderate_read on public.donations for select to authenticated using((select public.account_role())='admin');
create policy moderate_update on public.donations for update to authenticated
  using((select public.account_role())='admin' and review<>'removed')
  with check((select public.account_role())='admin');

create function public.guard_review() returns trigger language plpgsql security invoker set search_path=''
as $$
begin
  if public.account_role()='admin' then
    if (to_jsonb(new)-'review'-'reason') is distinct from (to_jsonb(old)-'review'-'reason')
      then raise exception 'Only the review can be changed'; end if;
    if new.review in ('approved','pending') then new.reason=null; end if;
  else
    if (new.id,new.created_at,new.donor_id,new.review,new.reason,new.version)
       is distinct from (old.id,old.created_at,old.donor_id,old.review,old.reason,old.version)
      then raise exception 'Protected fields' using errcode='42501'; end if;
    if old.review='approved' and (to_jsonb(new)-'available') is distinct from (to_jsonb(old)-'available')
      then new.review='pending'; end if;
  end if;
  new.version=old.version+1;
  return new;
end $$;
create trigger protect_review before update on public.donations for each row execute function public.guard_review();
create index available_food on public.donations(collection_end) where available and review='approved';
commit;
