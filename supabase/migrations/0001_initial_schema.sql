-- 0001_initial_schema.sql
-- Initial schema for the 3D Printing Store (single-seller, INR paise pricing, Supabase RLS)

create extension if not exists "pgcrypto";

-- =============================================================================
-- Utility trigger function: keep updated_at current on row updates
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 1. users (profile synced with auth.users; single-seller customer/admin roles)
-- =============================================================================
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- Prevent non-privileged users from escalating their own role
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
       and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'Only privileged server contexts may modify user roles';
    end if;
  end if;
  return new;
end;
$$;

create trigger users_prevent_role_escalation
  before update on public.users
  for each row execute function public.prevent_role_self_escalation();

-- Automatically create a public.users row when a Supabase Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, phone, role)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    'customer'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function for RLS policies without recursive users table reads
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- =============================================================================
-- 2. categories
-- =============================================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index categories_sort_order_idx on public.categories (sort_order, name);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 3. products (money in integer paise)
-- =============================================================================
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  price_paise integer not null check (price_paise >= 0),
  compare_at_price_paise integer check (compare_at_price_paise is null or compare_at_price_paise >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text unique,
  material text,
  dimensions_mm jsonb,
  weight_grams integer not null default 150 check (weight_grams >= 0),
  images text[] not null default '{}',
  hero_image_url text,
  hero_theme jsonb,
  is_featured boolean not null default false,
  is_hero boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index products_category_idx on public.products (category_id) where is_active = true;
create index products_featured_idx on public.products (is_featured) where is_active = true;
create index products_hero_idx on public.products (is_hero) where is_active = true;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 4. variants (optional color/material/size SKUs under a product)
-- =============================================================================
create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  color text,
  material text,
  size text,
  sku text unique,
  price_paise integer not null check (price_paise >= 0),
  stock integer not null default 0 check (stock >= 0),
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index variants_product_idx on public.variants (product_id) where is_active = true;

create trigger variants_set_updated_at
  before update on public.variants
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 5. addresses (Indian shipping addresses)
-- =============================================================================
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null check (postal_code ~ '^[1-9][0-9]{5}$'),
  country text not null default 'IN',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index addresses_user_idx on public.addresses (user_id);

create trigger addresses_set_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 6. coupons
-- =============================================================================
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percentage', 'fixed_paise')),
  discount_value integer not null check (discount_value > 0),
  min_order_paise integer not null default 0 check (min_order_paise >= 0),
  max_discount_paise integer check (max_discount_paise is null or max_discount_paise >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 7. orders
-- =============================================================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.users(id) on delete set null,
  guest_email text,
  status text not null default 'pending' check (
    status in ('pending', 'paid', 'printing', 'shipped', 'delivered', 'cancelled', 'refunded')
  ),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  shipping_paise integer not null default 0 check (shipping_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  coupon_id uuid references public.coupons(id) on delete set null,
  coupon_code text,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  address_snapshot jsonb not null,
  shipping_provider text,
  shiprocket_order_id text,
  shiprocket_shipment_id text,
  tracking_number text,
  tracking_url text,
  notes text,
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Enforce payment idempotency at database level
create unique index orders_razorpay_payment_id_unique
  on public.orders (razorpay_payment_id)
  where razorpay_payment_id is not null;

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_status_created_idx on public.orders (status, created_at desc);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 8. order_items (price_at_purchase immutable snapshot in paise)
-- =============================================================================
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.variants(id) on delete set null,
  product_name text not null,
  variant_name text,
  sku text,
  quantity integer not null check (quantity > 0),
  price_at_purchase integer not null check (price_at_purchase >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index order_items_order_idx on public.order_items (order_id);

-- =============================================================================
-- 9. quotes (custom STL/OBJ/3MF print service requests)
-- =============================================================================
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  user_id uuid references public.users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  stl_file_path text not null,
  original_filename text not null,
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 52428800),
  material text not null,
  color text,
  infill_percent integer not null default 20 check (infill_percent between 5 and 100),
  layer_height_mm numeric(4,2) not null default 0.20,
  quantity integer not null default 1 check (quantity > 0),
  notes text,
  quoted_price_paise integer check (quoted_price_paise is null or quoted_price_paise >= 0),
  status text not null default 'requested' check (
    status in ('requested', 'reviewing', 'quoted', 'accepted', 'rejected', 'expired')
  ),
  admin_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index quotes_user_created_idx on public.quotes (user_id, created_at desc);
create index quotes_status_created_idx on public.quotes (status, created_at desc);

create trigger quotes_set_updated_at
  before update on public.quotes
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 10. reviews
-- =============================================================================
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (product_id, user_id)
);

create index reviews_product_idx on public.reviews (product_id, created_at desc) where is_approved = true;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.quotes enable row level security;
alter table public.reviews enable row level security;

-- users policies
create policy "Users can view their own profile"
  on public.users for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update their own profile"
  on public.users for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Admins can manage users"
  on public.users for all
  using (public.is_admin())
  with check (public.is_admin());

-- categories policies
create policy "Anyone can view active categories"
  on public.categories for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- products policies
create policy "Anyone can view active products"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "Admins can manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- variants policies
create policy "Anyone can view active variants of active products"
  on public.variants for select
  using (
    (
      is_active = true
      and exists (
        select 1 from public.products p
        where p.id = product_id and p.is_active = true
      )
    )
    or public.is_admin()
  );

create policy "Admins can manage variants"
  on public.variants for all
  using (public.is_admin())
  with check (public.is_admin());

-- addresses policies
create policy "Users can manage their own addresses"
  on public.addresses for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

-- coupons policies (only admins via client; server APIs validate via service_role)
create policy "Admins can manage coupons"
  on public.coupons for all
  using (public.is_admin())
  with check (public.is_admin());

-- orders policies (mutations happen strictly on server via service_role)
create policy "Users can view their own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins can update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- order_items policies
create policy "Users can view their own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- quotes policies
create policy "Users can view their own quotes"
  on public.quotes for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Authenticated users can submit their own quotes"
  on public.quotes for insert
  with check (auth.uid() = user_id);

create policy "Admins can manage quotes"
  on public.quotes for all
  using (public.is_admin())
  with check (public.is_admin());

-- reviews policies
create policy "Anyone can view approved reviews"
  on public.reviews for select
  using (is_approved = true or auth.uid() = user_id or public.is_admin());

create policy "Users can create their own reviews"
  on public.reviews for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own reviews"
  on public.reviews for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

create policy "Users and admins can delete reviews"
  on public.reviews for delete
  using (auth.uid() = user_id or public.is_admin());
