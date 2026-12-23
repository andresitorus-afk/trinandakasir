-- TrinandaKasir — Supabase schema
-- Jalankan di Supabase Dashboard > SQL Editor > New query > Run.

create extension if not exists pgcrypto;

create table if not exists public.orders (
  order_id text primary key,
  plan_id text not null,
  variant text not null,
  store_name text not null,
  owner_name text not null,
  email text not null,
  whatsapp text not null,
  amount integer not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'expired')),
  license_key text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_email_idx on public.orders (lower(email));

create table if not exists public.licenses (
  key text primary key,
  plan_id text not null,
  variant text not null,
  email text not null,
  store_name text not null,
  expires_at timestamptz,
  max_devices integer not null default 1,
  reset_count integer not null default 0,
  device_hash text,
  device_name text,
  bound_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists licenses_email_idx on public.licenses (lower(email));

grant usage on schema public to anon, authenticated;
revoke all on public.orders from anon;
revoke all on public.licenses from anon;
grant select on public.orders to authenticated;
grant select on public.licenses to authenticated;

alter table public.orders enable row level security;
alter table public.licenses enable row level security;

drop policy if exists "owner reads own orders" on public.orders;
create policy "owner reads own orders"
  on public.orders for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "owner reads own licenses" on public.licenses;
create policy "owner reads own licenses"
  on public.licenses for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Catatan:
-- 1. Semua penulisan (insert/update) dilakukan server via SUPABASE_SERVICE_ROLE_KEY (bypass RLS).
-- 2. Di Supabase Dashboard > Authentication > Providers > Email, nonaktifkan "Confirm email"
--    agar pengguna bisa langsung masuk setelah daftar (opsional).
-- 3. Aktifkan RLS di atas; jangan pernah expose SUPABASE_SERVICE_ROLE_KEY ke browser.
