-- MSP FURNITURES Complete Database Schema, Seed Data & Row Level Security (RLS)
-- Run this SQL inside your Supabase Project -> SQL Editor

-- =========================================================
-- 1. PROFILES & USER ROLES (Customer / Admin)
-- =========================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  house_flat_no text not null default '',
  street_area text not null default '',
  landmark text not null default '',
  address text not null default '',
  city text not null default '',
  state text not null default '',
  pincode text not null default '',
  country text not null default 'India',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists house_flat_no text not null default '',
  add column if not exists street_area text not null default '',
  add column if not exists landmark text not null default '',
  add column if not exists state text not null default '',
  add column if not exists country text not null default 'India',
  add column if not exists role text not null default 'customer'
  check (role in ('customer', 'admin'));

alter table public.profiles enable row level security;

-- Helper function to safely check admin role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Prevent non-admin / client sessions from self-promoting to admin
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_user in ('authenticated', 'anon') and not public.is_admin() then
      raise exception 'Only an existing administrator or service role can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_escalation on public.profiles;
create trigger trg_prevent_role_self_escalation
  before update on public.profiles
  for each row execute procedure public.prevent_role_self_escalation();

drop policy if exists "Customers can view own profile" on public.profiles;
create policy "Customers can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Customers can insert own profile" on public.profiles;
create policy "Customers can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id and role = 'customer');

drop policy if exists "Customers can update own profile" on public.profiles;
create policy "Customers can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Automatically create a customer profile row (and initial address if provided) on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
  v_phone text := coalesce(new.raw_user_meta_data ->> 'phone', '');
  v_house text := coalesce(new.raw_user_meta_data ->> 'house_flat_no', '');
  v_street text := coalesce(new.raw_user_meta_data ->> 'street_area', '');
  v_landmark text := coalesce(new.raw_user_meta_data ->> 'landmark', '');
  v_address text := coalesce(
    nullif(new.raw_user_meta_data ->> 'address', ''),
    trim(both ', ' from concat_ws(', ', nullif(v_house, ''), nullif(v_street, ''), nullif(v_landmark, '')))
  );
  v_city text := coalesce(new.raw_user_meta_data ->> 'city', '');
  v_state text := coalesce(new.raw_user_meta_data ->> 'state', '');
  v_pincode text := coalesce(new.raw_user_meta_data ->> 'pincode', '');
  v_country text := coalesce(nullif(new.raw_user_meta_data ->> 'country', ''), 'India');
begin
  insert into public.profiles (
    id, full_name, email, phone, house_flat_no, street_area, landmark, address, city, state, pincode, country, role
  )
  values (
    new.id,
    v_full_name,
    coalesce(new.email, ''),
    v_phone,
    v_house,
    v_street,
    v_landmark,
    v_address,
    v_city,
    v_state,
    v_pincode,
    v_country,
    'customer'
  )
  on conflict (id) do nothing;

  if v_pincode <> '' and (v_house <> '' or v_street <> '' or v_address <> '') then
    insert into public.addresses (
      user_id, label, full_name, phone, house_flat_no, street_area, landmark, address_line, city, state, pincode, country, is_default
    )
    values (
      new.id,
      'Home',
      coalesce(nullif(v_full_name, ''), coalesce(new.email, 'Customer')),
      v_phone,
      v_house,
      v_street,
      v_landmark,
      v_address,
      v_city,
      v_state,
      v_pincode,
      v_country,
      true
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into public.profiles (id, full_name, email, phone, role)
select
  u.id,
  coalesce(u.raw_user_meta_data ->> 'full_name', ''),
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'phone', ''),
  'customer'
from auth.users u
on conflict (id) do nothing;

-- =========================================================
-- 2. CUSTOMER ADDRESSES
-- =========================================================
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  house_flat_no text not null default '',
  street_area text not null default '',
  landmark text not null default '',
  address_line text not null default '',
  city text not null,
  state text not null default '',
  pincode text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.addresses
  add column if not exists house_flat_no text not null default '',
  add column if not exists street_area text not null default '',
  add column if not exists landmark text not null default '',
  add column if not exists country text not null default 'India';

alter table public.addresses enable row level security;

drop policy if exists "Customers manage own addresses" on public.addresses;
create policy "Customers manage own addresses"
  on public.addresses
  for all
  to authenticated
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- =========================================================
-- 3. PRODUCT CATEGORIES & PRODUCTS
-- =========================================================
create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  tagline text not null default '',
  description text not null default '',
  image text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Anyone can view categories" on public.categories;
create policy "Anyone can view categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null,
  category_slug text not null,
  price numeric not null check (price >= 0),
  short_description text not null default '',
  full_description text not null default '',
  images jsonb not null default '[]'::jsonb,
  material text not null default '',
  dimensions text not null default '',
  colors jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  bestseller boolean not null default false,
  customizable boolean not null default true,
  stock_quantity integer not null default 5 check (stock_quantity >= 0),
  in_stock boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Anyone can view products" on public.products;
create policy "Anyone can view products"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =========================================================
-- 4. CUSTOMER CART ITEMS (Persistent Account Cart)
-- =========================================================
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cart_key text not null,
  product_id text not null,
  product_snapshot jsonb not null,
  quantity integer not null check (quantity > 0),
  selected_color text not null default '',
  customization jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, cart_key)
);

alter table public.cart_items enable row level security;

drop policy if exists "Customers manage own cart items" on public.cart_items;
create policy "Customers manage own cart items"
  on public.cart_items
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =========================================================
-- 5. ORDERS, ORDER ITEMS & PAYMENT TRANSACTIONS
-- =========================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_number text not null unique,
  status text not null default 'Pending',
  payment_status text not null default 'Unpaid',
  payment_method text not null default 'razorpay',
  subtotal_amount numeric not null default 0,
  shipping_amount numeric not null default 0,
  total_amount numeric not null default 0,
  shipping_address jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  notes text not null default '',
  razorpay_order_id text,
  razorpay_payment_id text,
  payment_transaction_id text,
  upi_uri text,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely upgrade existing orders table if created from earlier schema
alter table public.orders
  add column if not exists payment_status text not null default 'Unpaid',
  add column if not exists payment_method text not null default 'razorpay',
  add column if not exists subtotal_amount numeric not null default 0,
  add column if not exists shipping_amount numeric not null default 0,
  add column if not exists shipping_address jsonb not null default '{}'::jsonb,
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text,
  add column if not exists payment_transaction_id text,
  add column if not exists upi_uri text,
  add column if not exists idempotency_key text,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists idx_orders_user_idempotency
  on public.orders (user_id, idempotency_key)
  where idempotency_key is not null and idempotency_key <> '';

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Enquiry Submitted', 'Quotation Shared', 'In Crafting'));

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('Unpaid', 'Pending', 'Pending Verification', 'Paid', 'Failed', 'Cancelled', 'Refunded'));

alter table public.orders enable row level security;

drop policy if exists "Customers can view own orders" on public.orders;
create policy "Customers can view own orders"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers can create own orders" on public.orders;
create policy "Customers can create own orders"
  on public.orders
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and payment_status in ('Unpaid', 'Pending', 'Pending Verification')
    and status in ('Pending', 'Enquiry Submitted')
  );

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  product_name text not null,
  category text not null default '',
  unit_price numeric not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  selected_color text not null default '',
  customization jsonb,
  image_url text not null default '',
  line_total numeric not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

alter table public.order_items enable row level security;

drop policy if exists "Customers view own order items" on public.order_items;
create policy "Customers view own order items"
  on public.order_items
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers insert own order items" on public.order_items;
create policy "Customers insert own order items"
  on public.order_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  gateway text not null default 'razorpay',
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  amount numeric not null default 0,
  amount_paise bigint not null default 0,
  currency text not null default 'INR',
  status text not null default 'created'
    check (status in ('created', 'authorized', 'pending_verification', 'captured', 'failed', 'cancelled')),
  utr_reference text not null default '',
  method text not null default '',
  failure_reason text not null default '',
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.payment_transactions
  add column if not exists utr_reference text not null default '';

alter table public.payment_transactions drop constraint if exists payment_transactions_status_check;
alter table public.payment_transactions
  add constraint payment_transactions_status_check
  check (status in ('created', 'authorized', 'pending_verification', 'captured', 'failed', 'cancelled'));

create unique index if not exists idx_payment_tx_razorpay_payment_id
  on public.payment_transactions (razorpay_payment_id)
  where razorpay_payment_id is not null and razorpay_payment_id <> '';

alter table public.payment_transactions enable row level security;

drop policy if exists "Customers view own transactions" on public.payment_transactions;
create policy "Customers view own transactions"
  on public.payment_transactions
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins view all transactions" on public.payment_transactions;
create policy "Admins view all transactions"
  on public.payment_transactions
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =========================================================
-- 6. CUSTOM FURNITURE ENQUIRIES
-- =========================================================
create table if not exists public.custom_enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  phone_number text not null,
  email text not null default '',
  furniture_type text not null,
  wood_type text not null,
  dimensions text not null,
  color_finish text not null,
  budget text not null,
  description text not null,
  status text not null default 'Submitted'
    check (status in ('Submitted', 'Under Review', 'Quoted', 'In Progress', 'Completed')),
  created_at timestamptz not null default now()
);

alter table public.custom_enquiries enable row level security;

drop policy if exists "Customers can view own custom enquiries" on public.custom_enquiries;
create policy "Customers can view own custom enquiries"
  on public.custom_enquiries
  for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Customers can create own custom enquiries" on public.custom_enquiries;
create policy "Customers can create own custom enquiries"
  on public.custom_enquiries
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Admins can update custom enquiries" on public.custom_enquiries;
create policy "Admins can update custom enquiries"
  on public.custom_enquiries
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =========================================================
-- 7. STORAGE BUCKET FOR PRODUCT IMAGES (Admin Upload)
-- =========================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
