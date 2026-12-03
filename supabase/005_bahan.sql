-- ============================================================================
-- Migrasi 005: Modul Database Bahan & Kategori (Idempotent)
-- Prasyarat: supabase/004_fondasi_admin.sql
-- ============================================================================

-- 1. Tabel Kategori Bahan
create table if not exists public.ingredient_categories (
  id text primary key,
  name text not null unique check (char_length(trim(name)) between 2 and 60),
  icon text not null default 'tag',
  color text not null default '#133E2B',
  parent_id text null references public.ingredient_categories(id) on delete set null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_ingredient_categories_parent_id
  on public.ingredient_categories (parent_id);

alter table public.ingredient_categories enable row level security;

drop policy if exists "ingredient_categories_select_auth" on public.ingredient_categories;
create policy "ingredient_categories_select_auth"
  on public.ingredient_categories
  for select
  to authenticated
  using (true);

drop policy if exists "ingredient_categories_insert_admin" on public.ingredient_categories;
create policy "ingredient_categories_insert_admin"
  on public.ingredient_categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "ingredient_categories_update_admin" on public.ingredient_categories;
create policy "ingredient_categories_update_admin"
  on public.ingredient_categories
  for update
  to authenticated
  using (public.is_admin() and is_default = false)
  with check (public.is_admin() and is_default = false);

drop policy if exists "ingredient_categories_delete_admin" on public.ingredient_categories;
create policy "ingredient_categories_delete_admin"
  on public.ingredient_categories
  for delete
  to authenticated
  using (public.is_admin() and is_default = false);

-- Trigger proteksi tambahan agar kategori bawaan (is_default = true) tidak bisa diubah/dihapus
create or replace function public.protect_default_ingredient_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_default = true then
    raise exception 'Kategori bawaan tidak dapat diubah atau dihapus.';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_ingredient_categories_protect_default on public.ingredient_categories;
create trigger trg_ingredient_categories_protect_default
  before update or delete on public.ingredient_categories
  for each row execute function public.protect_default_ingredient_category();

drop trigger if exists trg_ingredient_categories_audit on public.ingredient_categories;
create trigger trg_ingredient_categories_audit
  after insert or update or delete on public.ingredient_categories
  for each row execute function public.log_admin_change();

-- Seed 23 kategori bawaan (data master)
insert into public.ingredient_categories (id, name, icon, color, is_default)
values
  ('cat-buah', 'Buah Segar', 'apple', '#16A34A', true),
  ('cat-sayur-hijau', 'Sayuran Hijau', 'leaf', '#15803D', true),
  ('cat-sayur-umbi', 'Sayuran Umbi & Akar', 'carrot', '#EA580C', true),
  ('cat-kacang', 'Kacang-kacangan & Polong', 'bean', '#A16207', true),
  ('cat-serealia', 'Serealia & Beras', 'wheat', '#CA8A04', true),
  ('cat-umbi', 'Umbi-umbian', 'carrot', '#9A3412', true),
  ('cat-daging', 'Daging Sapi/Kambing', 'beef', '#B91C1C', true),
  ('cat-unggas', 'Unggas', 'drumstick', '#C2410C', true),
  ('cat-ikan', 'Ikan & Hasil Laut', 'fish', '#0284C7', true),
  ('cat-telur', 'Telur', 'egg', '#D97706', true),
  ('cat-susu', 'Susu & Produk Dairy', 'milk', '#2563EB', true),
  ('cat-kedelai', 'Tahu/Tempe/Olahan Kedelai', 'box', '#65A30D', true),
  ('cat-jamur', 'Jamur', 'leaf', '#78716C', true),
  ('cat-bumbu', 'Bumbu & Rempah', 'flame', '#DC2626', true),
  ('cat-minyak', 'Minyak & Lemak', 'droplet', '#EAB308', true),
  ('cat-gula', 'Gula & Pemanis', 'candy', '#DB2777', true),
  ('cat-roti', 'Roti & Bakery', 'croissant', '#B45309', true),
  ('cat-mi', 'Mi/Pasta', 'utensils', '#D97706', true),
  ('cat-kaleng', 'Makanan Kaleng/Kemasan', 'package', '#475569', true),
  ('cat-minuman', 'Minuman', 'cup', '#0D9488', true),
  ('cat-beku', 'Makanan Beku', 'snowflake', '#0369A1', true),
  ('cat-siap-saji', 'Olahan Siap Saji', 'soup', '#7C3AED', true),
  ('cat-lainnya', 'Lainnya', 'tag', '#6B7280', true)
on conflict (id) do nothing;

-- 2. Sequence SKU & Tabel Ingredients
create sequence if not exists public.ingredients_sku_seq start with 1 increment by 1;

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique default ('BHN-' || lpad(nextval('public.ingredients_sku_seq')::text, 3, '0')),
  name text not null check (char_length(trim(name)) between 2 and 120),
  category_id text not null references public.ingredient_categories(id) on delete restrict,
  shelf_life_value integer not null check (shelf_life_value between 1 and 3650),
  shelf_life_unit text not null check (shelf_life_unit in ('hari', 'minggu', 'bulan')),
  temperature text not null check (temperature in ('room', 'fridge', 'freezer')),
  portion_factor numeric(8,2) not null check (portion_factor > 0),
  carbon_factor numeric(8,2) not null check (carbon_factor >= 0),
  notes text not null default '' check (char_length(notes) <= 500),
  photo_url text check (photo_url is null or char_length(photo_url) <= 600),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ingredients_category_id
  on public.ingredients (category_id);
create index if not exists idx_ingredients_created_by
  on public.ingredients (created_by);
create index if not exists idx_ingredients_created_at
  on public.ingredients (created_at desc);

alter table public.ingredients enable row level security;

drop policy if exists "ingredients_select_auth" on public.ingredients;
create policy "ingredients_select_auth"
  on public.ingredients
  for select
  to authenticated
  using (true);

drop policy if exists "ingredients_insert_admin" on public.ingredients;
create policy "ingredients_insert_admin"
  on public.ingredients
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "ingredients_update_admin" on public.ingredients;
create policy "ingredients_update_admin"
  on public.ingredients
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "ingredients_delete_admin" on public.ingredients;
create policy "ingredients_delete_admin"
  on public.ingredients
  for delete
  to authenticated
  using (public.is_admin());

drop trigger if exists trg_ingredients_set_updated_at on public.ingredients;
create trigger trg_ingredients_set_updated_at
  before update on public.ingredients
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ingredients_audit on public.ingredients;
create trigger trg_ingredients_audit
  after insert or update or delete on public.ingredients
  for each row execute function public.log_admin_change();

-- 3. Bucket Storage ingredient-photos (publik baca, tulis hanya admin, maks 1 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ingredient-photos',
  'ingredient-photos',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 1048576,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "ingredient_photos_select_public" on storage.objects;
create policy "ingredient_photos_select_public"
  on storage.objects
  for select
  using (bucket_id = 'ingredient-photos');

drop policy if exists "ingredient_photos_insert_admin" on storage.objects;
create policy "ingredient_photos_insert_admin"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'ingredient-photos' and public.is_admin());

drop policy if exists "ingredient_photos_update_admin" on storage.objects;
create policy "ingredient_photos_update_admin"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'ingredient-photos' and public.is_admin())
  with check (bucket_id = 'ingredient-photos' and public.is_admin());

drop policy if exists "ingredient_photos_delete_admin" on storage.objects;
create policy "ingredient_photos_delete_admin"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'ingredient-photos' and public.is_admin());
