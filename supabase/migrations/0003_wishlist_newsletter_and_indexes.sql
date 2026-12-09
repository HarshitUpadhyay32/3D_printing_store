-- 0003_wishlist_newsletter_and_indexes.sql
-- Adds wishlist and newsletter_subscribers tables with RLS plus query indexes on slug, category, status, and created_at

-- =============================================================================
-- 1. wishlist
-- =============================================================================
create table public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.variants(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, product_id)
);

alter table public.wishlist enable row level security;

create policy "Users can view their own wishlist"
  on public.wishlist for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Users can add to their own wishlist"
  on public.wishlist for insert
  with check (auth.uid() = user_id);

create policy "Users can remove from their own wishlist"
  on public.wishlist for delete
  using (auth.uid() = user_id or public.is_admin());

-- =============================================================================
-- 2. newsletter_subscribers
-- =============================================================================
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'footer',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger newsletter_subscribers_set_updated_at
  before update on public.newsletter_subscribers
  for each row execute function public.set_updated_at();

alter table public.newsletter_subscribers enable row level security;

-- Only admins can read/manage subscriber lists via client; public signups go through POST /api/newsletter (service_role)
create policy "Admins can manage newsletter subscribers"
  on public.newsletter_subscribers for all
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- 3. Additional indexes on slug, category, status, created_at
-- =============================================================================
create index if not exists categories_created_at_idx
  on public.categories (created_at desc);

create index if not exists products_created_at_idx
  on public.products (created_at desc);

create index if not exists products_category_created_idx
  on public.products (category_id, created_at desc);

create index if not exists orders_status_idx
  on public.orders (status);

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

create index if not exists quotes_status_idx
  on public.quotes (status);

create index if not exists quotes_created_at_idx
  on public.quotes (created_at desc);

create index if not exists reviews_created_at_idx
  on public.reviews (created_at desc);

create index if not exists wishlist_user_created_idx
  on public.wishlist (user_id, created_at desc);

create index if not exists newsletter_subscribers_created_at_idx
  on public.newsletter_subscribers (created_at desc);
