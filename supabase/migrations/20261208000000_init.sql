-- ============================================================================
-- Snsnodetable — initial schema
-- Tables: admin_users, site_settings, site_sections, services,
--         portfolio_projects, social_links, contact_inquiries
-- Storage: site-assets (public read, admin write)
-- ============================================================================

create extension if not exists pgcrypto;

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── admin_users ────────────────────────────────────────────────────────────
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER so RLS policies can call it without recursive RLS checks.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ── site_settings (single row, id = 1) ─────────────────────────────────────
create table if not exists public.site_settings (
  id                      smallint primary key default 1 check (id = 1),
  brand_name              text not null default 'Snsnodetable' check (char_length(brand_name) between 1 and 60),
  logo_url                text,
  tagline                 text,
  operator_name           text,
  contact_email           text,
  copyright_text          text,
  -- SEO
  seo_title               text not null default '소셜 매시업 전문 웹 제작 | Snsnodetable',
  seo_description         text not null default '',
  seo_keywords            text[] not null default '{}',
  og_image_url            text,
  google_site_verification text,
  naver_site_verification  text,
  -- publish tracking (written by the deploy function)
  deploy_requested_at     timestamptz,
  deploy_request_status   text check (deploy_request_status in ('requested', 'failed')),
  deploy_request_error    text,
  updated_at              timestamptz not null default now()
);

-- ── site_sections (hero, about, social, benefits, workflow, faq, contact) ──
create table if not exists public.site_sections (
  key          text primary key check (key ~ '^[a-z_]{2,32}$'),
  content      jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  updated_at   timestamptz not null default now()
);

-- ── services ───────────────────────────────────────────────────────────────
create table if not exists public.services (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 80),
  subtitle     text,
  description  text not null default '',
  icon         text not null default 'mashup',
  image_url    text,
  is_published boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists services_sort_idx on public.services (sort_order);

-- ── portfolio_projects ─────────────────────────────────────────────────────
create table if not exists public.portfolio_projects (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 120),
  category     text,
  summary      text not null default '',
  description  text not null default '',
  tech_stack   text[] not null default '{}',
  tags         text[] not null default '{}',
  image_url    text,
  image_alt    text,
  service_url  text check (service_url is null or service_url ~* '^https?://'),
  cta_label    text not null default '서비스 방문',
  is_featured  boolean not null default false,
  is_published boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists portfolio_sort_idx on public.portfolio_projects (sort_order);

-- ── social_links ───────────────────────────────────────────────────────────
create table if not exists public.social_links (
  id           uuid primary key default gen_random_uuid(),
  platform     text not null,
  label        text not null,
  url          text not null check (url ~* '^(https?://|mailto:)'),
  is_published boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ── contact_inquiries (written only by the server function w/ service role) ─
create table if not exists public.contact_inquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  company     text,
  service     text,
  message     text not null,
  ip_hash     text not null,
  dedupe_hash text not null,
  status      text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'answered', 'archived')),
  error       text,
  created_at  timestamptz not null default now()
);
create index if not exists inquiries_ip_idx on public.contact_inquiries (ip_hash, created_at desc);
create index if not exists inquiries_dedupe_idx on public.contact_inquiries (dedupe_hash, created_at desc);

-- ── updated_at triggers ────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['site_settings','site_sections','services','portfolio_projects','social_links'] loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.admin_users        enable row level security;
alter table public.site_settings      enable row level security;
alter table public.site_sections      enable row level security;
alter table public.services           enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.social_links       enable row level security;
alter table public.contact_inquiries  enable row level security;

-- admin_users: an admin can see the admin list; nobody can write through the API
-- (admins are added with SQL / service role — see docs/SUPABASE_SETUP.md).
drop policy if exists admin_users_select on public.admin_users;
create policy admin_users_select on public.admin_users
  for select to authenticated using (public.is_admin() or user_id = auth.uid());

-- site_settings: public read, admin update.
-- Columns with private data do not exist here; verification tokens are public by design (meta tags).
drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select to anon, authenticated using (true);
drop policy if exists settings_admin_write on public.site_settings;
create policy settings_admin_write on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Generic pattern for content tables: public reads published rows, admin does everything.
do $$
declare t text;
begin
  foreach t in array array['site_sections','services','portfolio_projects','social_links'] loop
    execute format('drop policy if exists %1$s_public_read on public.%1$s', t);
    execute format('create policy %1$s_public_read on public.%1$s for select to anon, authenticated using (is_published or public.is_admin())', t);
    execute format('drop policy if exists %1$s_admin_insert on public.%1$s', t);
    execute format('create policy %1$s_admin_insert on public.%1$s for insert to authenticated with check (public.is_admin())', t);
    execute format('drop policy if exists %1$s_admin_update on public.%1$s', t);
    execute format('create policy %1$s_admin_update on public.%1$s for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('drop policy if exists %1$s_admin_delete on public.%1$s', t);
    execute format('create policy %1$s_admin_delete on public.%1$s for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- contact_inquiries: no anon access at all. Admin may read / update status / delete.
drop policy if exists inquiries_admin_read on public.contact_inquiries;
create policy inquiries_admin_read on public.contact_inquiries
  for select to authenticated using (public.is_admin());
drop policy if exists inquiries_admin_update on public.contact_inquiries;
create policy inquiries_admin_update on public.contact_inquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists inquiries_admin_delete on public.contact_inquiries;
create policy inquiries_admin_delete on public.contact_inquiries
  for delete to authenticated using (public.is_admin());

-- Table privileges (RLS still applies on top of these)
revoke all on public.contact_inquiries from anon;
revoke insert, update, delete on public.admin_users from anon, authenticated;

-- ============================================================================
-- Storage: site-assets bucket (public read, admin write, images only, 5 MB)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880,
        array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml','image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists site_assets_public_read on storage.objects;
create policy site_assets_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-assets');
drop policy if exists site_assets_admin_insert on storage.objects;
create policy site_assets_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'site-assets' and public.is_admin());
drop policy if exists site_assets_admin_update on storage.objects;
create policy site_assets_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'site-assets' and public.is_admin());
drop policy if exists site_assets_admin_delete on storage.objects;
create policy site_assets_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'site-assets' and public.is_admin());
