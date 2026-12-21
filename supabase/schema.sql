-- Run once in a fresh Food-Ease project. Existing tables are never replaced.
begin;
create table public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  food_name varchar(120) not null check (food_name ~ '[^[:space:]]'),
  category varchar(80) not null check (category ~ '[^[:space:]]'),
  quantity integer not null check (quantity > 0),
  quantity_unit varchar(30) not null default 'portions' check (quantity_unit ~ '[^[:space:]]'),
  dietary_info text,
  pickup_location varchar(200) not null check (pickup_location ~ '[^[:space:]]'),
  collection_start timestamptz not null,
  collection_end timestamptz not null,
  prepared_at timestamptz,
  best_before timestamptz,
  description text,
  available boolean not null default true,
  created_at timestamptz not null default now(),
  check (collection_end > collection_start),
  check (best_before is null or best_before >= collection_end),
  check (prepared_at is null or prepared_at <= collection_start)
);
create index donations_donor_idx on public.donations(donor_id, created_at desc);
alter table public.donations enable row level security;
revoke all on public.donations from public, anon, authenticated;
grant select, insert, update, delete on public.donations to authenticated;
create policy read_own on public.donations for select to authenticated
  using ((select auth.uid()) = donor_id);
create policy add_own on public.donations for insert to authenticated
  with check ((select auth.uid()) = donor_id);
create policy edit_own on public.donations for update to authenticated
  using ((select auth.uid()) = donor_id) with check ((select auth.uid()) = donor_id);
create policy delete_own on public.donations for delete to authenticated
  using ((select auth.uid()) = donor_id);
commit;
