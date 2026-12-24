-- DevSelect schema. Run in a NEW Supabase project's SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null check (category in ('software','books','gadgets','accessories')),
  brand text,
  image_url text,
  short_description text not null,
  overview text,
  why_recommend text,
  features text,
  pros text,
  cons text,
  who_should_use text,
  use_cases text,
  compatibility text,
  final_thoughts text,
  network text,
  affiliate_url text not null,
  cta_text text default 'Check Latest Price',
  seo_title text,
  meta_description text,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.click_events (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists products_status_idx on public.products(status);
create index if not exists click_events_product_idx on public.click_events(product_id);
create or replace function public.is_devselect_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()); $$;
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.click_events enable row level security;
drop policy if exists "Admins read admin allowlist" on public.admin_users;
create policy "Admins read admin allowlist" on public.admin_users for select to authenticated using (public.is_devselect_admin());
drop policy if exists "Public read published products" on public.products;
create policy "Public read published products" on public.products for select to anon,authenticated using (status='published' or public.is_devselect_admin());
drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products" on public.products for insert to authenticated with check (public.is_devselect_admin());
drop policy if exists "Admins update products" on public.products;
create policy "Admins update products" on public.products for update to authenticated using (public.is_devselect_admin()) with check (public.is_devselect_admin());
drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products for delete to authenticated using (public.is_devselect_admin());
drop policy if exists "Public record clicks" on public.click_events;
create policy "Public record clicks" on public.click_events for insert to anon,authenticated with check (exists(select 1 from public.products p where p.id=product_id and p.status='published'));
drop policy if exists "Admins read clicks" on public.click_events;
create policy "Admins read clicks" on public.click_events for select to authenticated using (public.is_devselect_admin());
