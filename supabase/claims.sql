-- Run once after community.sql. One row represents the entire pickup.
begin;
alter table public.donations
  add column claimed_by uuid references auth.users(id) on delete set null,
  add column pickup_code text,
  add column collected_at timestamptz,
  add constraint pickup_state check (
    (claimed_by is null) = (pickup_code is null)
    and (claimed_by is null or (available and review='approved'))
    and (collected_at is null or not available)
  );

alter policy add_own on public.donations with check (
  (select public.account_role())='donor' and donor_id=(select auth.uid())
  and review='pending' and reason is null and version=1 and collected_at is null);
alter policy browse on public.donations using (
  (select public.account_role())='beneficiary' and available
  and review='approved' and collection_end>now()
  and (claimed_by is null or claimed_by=(select auth.uid())));
create policy reserve_pickup on public.donations for update to authenticated
  using ((select public.account_role())='beneficiary' and available
    and review='approved' and collection_end>now() and donor_id<>(select auth.uid())
    and (claimed_by is null or claimed_by=(select auth.uid())))
  with check ((select public.account_role())='beneficiary'
    and (claimed_by is null or claimed_by=(select auth.uid())));
alter policy delete_own on public.donations using (
  donor_id=(select auth.uid()) and (claimed_by is null or collection_end<=now()));

-- PostgreSQL rechecks the update predicate after a competing row lock releases.
create or replace function public.guard_review() returns trigger
language plpgsql security invoker set search_path='' as $$
declare actor text := public.account_role();
begin
  if pg_trigger_depth()>1 and old.claimed_by is not null and new.claimed_by is null
     and (to_jsonb(new)-'claimed_by')=(to_jsonb(old)-'claimed_by') then
    -- Deleting the claimant's auth account releases its reservation.
    new.pickup_code=null;
  elsif actor='beneficiary' then
    if (to_jsonb(new)-'claimed_by') is distinct from (to_jsonb(old)-'claimed_by')
       or old.collection_end<=clock_timestamp() or old.review<>'approved' or not old.available
       or old.donor_id=auth.uid() then
      raise exception 'Pickup unavailable' using errcode='42501';
    end if;
    if old.claimed_by is null and new.claimed_by=auth.uid() then
      new.pickup_code=upper(left(gen_random_uuid()::text,8));
    elsif old.claimed_by=auth.uid() and new.claimed_by is null then
      new.pickup_code=null;
    else
      raise exception 'Claim has changed' using errcode='42501';
    end if;
  elsif actor='admin' then
    if (to_jsonb(new)-'review'-'reason') is distinct from (to_jsonb(old)-'review'-'reason')
      then raise exception 'Only the review can be changed'; end if;
    if new.review in ('approved','pending') then new.reason=null; end if;
    if new.review<>'approved' then new.claimed_by=null; new.pickup_code=null; end if;
  else
    if (new.id,new.created_at,new.donor_id,new.review,new.reason,new.version,new.claimed_by,new.pickup_code)
       is distinct from (old.id,old.created_at,old.donor_id,old.review,old.reason,old.version,old.claimed_by,old.pickup_code)
       or old.collected_at is not null
      then raise exception 'Protected fields' using errcode='42501'; end if;
    if old.claimed_by is not null and old.collection_end>now() then
      if new.collected_at is null or new.available or (to_jsonb(new)-'available'-'collected_at') is distinct from (to_jsonb(old)-'available'-'collected_at')
        then raise exception 'Reserved pickup' using errcode='42501'; end if;
      new.collected_at=now();
    elsif new.collected_at is not null then
      raise exception 'No current pickup' using errcode='42501';
    end if;
    if new.collected_at is null and old.review='approved' and (to_jsonb(new)-'available') is distinct from (to_jsonb(old)-'available')
      then new.review='pending'; end if;
    new.claimed_by=null;
    new.pickup_code=null;
  end if;
  new.version=old.version+1;
  return new;
end $$;
commit;
