-- ============================================================================
-- KUMPULAN QUERY VERIFIKASI BACA-SAJA — SUPABASE SQL EDITOR
-- ============================================================================
-- Tujuan : Memastikan skema aktual proyek Supabase yang dipakai `apps/user`
--          sebelum menerapkan migrasi apa pun untuk `apps/admin`.
-- Sifat  : 100% BACA-SAJA (`SELECT` saja). Tidak mengubah data/skema dan
--          TIDAK menampilkan PII pengguna (email/telepon/metadata pribadi).
--
-- CARA MENJALANKAN & MENGEKSPOR HASIL DI SUPABASE DASHBOARD:
-- 1. Buka https://supabase.com/dashboard -> pilih proyek ZeroHungry.
-- 2. Buka menu "SQL Editor" -> klik "+ New query".
-- 3. Salin dan jalankan query satu per satu (blok 1 s/d 12 di bawah).
--    (Jika menjalankan sekaligus, SQL Editor hanya menampilkan tab hasil terakhir;
--    jalankan per nomor agar setiap hasil dapat diunduh).
-- 4. Pada panel "Results" di bagian bawah, klik tombol "Download CSV" atau
--    "Copy as JSON" / "Copy as Markdown", lalu tempelkan ke chat untuk
--    dicocokkan dengan `SKEMA-USER-REKONSTRUKSI.sql`.
-- ============================================================================


-- ============================================================================
-- QUERY 1: Daftar Tabel + Estimasi Baris + Ukuran Disk (public & storage)
-- Tujuan : Mengetahui seluruh tabel yang benar-benar ada di database saat ini.
-- ============================================================================
SELECT
  t.table_schema,
  t.table_name,
  t.table_type,
  COALESCE(s.n_live_tup, 0) AS estimated_rows,
  pg_size_pretty(pg_total_relation_size(format('%I.%I', t.table_schema, t.table_name)::regclass)) AS total_size
FROM information_schema.tables t
LEFT JOIN pg_stat_user_tables s
  ON s.schemaname = t.table_schema
 AND s.relname = t.table_name
WHERE t.table_schema IN ('public', 'storage')
ORDER BY t.table_schema, t.table_name;


-- ============================================================================
-- QUERY 2: Seluruh Kolom Berurut per Tabel (schema `public`)
-- Tujuan : Membandingkan nama kolom, tipe data, nullable, default, & panjang maks.
-- ============================================================================
SELECT
  c.table_schema,
  c.table_name,
  c.ordinal_position,
  c.column_name,
  c.data_type,
  c.udt_name,
  c.character_maximum_length,
  c.numeric_precision,
  c.numeric_scale,
  c.is_nullable,
  c.column_default,
  c.is_generated,
  c.generation_expression
FROM information_schema.columns c
WHERE c.table_schema = 'public'
ORDER BY c.table_name, c.ordinal_position;


-- ============================================================================
-- QUERY 3: Seluruh Constraint (PK, FK + ON DELETE/UPDATE, UNIQUE, CHECK)
-- Tujuan : Memastikan integritas referensial & aturan CHECK pada tiap tabel `public`.
-- ============================================================================
SELECT
  ns.nspname AS table_schema,
  cl.relname AS table_name,
  con.conname AS constraint_name,
  CASE con.contype
    WHEN 'p' THEN 'PRIMARY KEY'
    WHEN 'f' THEN 'FOREIGN KEY'
    WHEN 'u' THEN 'UNIQUE'
    WHEN 'c' THEN 'CHECK'
    WHEN 'x' THEN 'EXCLUDE'
    ELSE con.contype::text
  END AS constraint_type,
  pg_get_constraintdef(con.oid, true) AS constraint_definition
FROM pg_constraint con
JOIN pg_class cl ON cl.oid = con.conrelid
JOIN pg_namespace ns ON ns.oid = cl.relnamespace
WHERE ns.nspname = 'public'
ORDER BY cl.relname, constraint_type, con.conname;


-- ============================================================================
-- QUERY 4: Seluruh Indeks pada Schema `public`
-- Tujuan : Memeriksa indeks performa yang sudah terpasang (mis. `riwayat_user_waktu`).
-- ============================================================================
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;


-- ============================================================================
-- QUERY 5: Status Row Level Security (RLS) per Tabel di Schema `public`
-- Tujuan : Mendeteksi tabel publik yang lupa mengaktifkan RLS (`rls_enabled = false`).
-- ============================================================================
SELECT
  ns.nspname AS schema_name,
  cl.relname AS table_name,
  cl.relrowsecurity AS rls_enabled,
  cl.relforcerowsecurity AS rls_forced
FROM pg_class cl
JOIN pg_namespace ns ON ns.oid = cl.relnamespace
WHERE ns.nspname = 'public'
  AND cl.relkind IN ('r', 'p')
ORDER BY cl.relname;


-- ============================================================================
-- QUERY 6: Seluruh Policy RLS pada `public` dan `storage`
-- Tujuan : Memeriksa definisi lengkap `USING` dan `WITH CHECK` untuk setiap tabel.
-- ============================================================================
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd AS command,
  qual AS using_expression,
  with_check AS with_check_expression
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;


-- ============================================================================
-- QUERY 7A: Fungsi / RPC Kustom di Schema `public` beserta Definisi Lengkap
-- Tujuan : Memeriksa isi `handle_new_user()`, apakah `is_admin()` sudah ada,
--          serta apakah `SECURITY DEFINER` sudah mengunci `search_path`.
-- ============================================================================
SELECT
  ns.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS return_type,
  p.prosecdef AS is_security_definer,
  p.provolatile AS volatility,
  p.proconfig AS function_settings,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace ns ON ns.oid = p.pronamespace
WHERE ns.nspname = 'public'
ORDER BY p.proname;


-- ============================================================================
-- QUERY 7B: Trigger pada Schema `public` dan `auth.users`
-- Tujuan : Memastikan trigger `on_auth_user_created` aktif di `auth.users`
--          dan memeriksa trigger lain di `public`.
-- ============================================================================
SELECT
  ns.nspname AS table_schema,
  cl.relname AS table_name,
  tg.tgname AS trigger_name,
  CASE tg.tgenabled
    WHEN 'O' THEN 'ENABLED'
    WHEN 'D' THEN 'DISABLED'
    WHEN 'R' THEN 'REPLICA'
    WHEN 'A' THEN 'ALWAYS'
    ELSE tg.tgenabled::text
  END AS status,
  pg_get_triggerdef(tg.oid, true) AS trigger_definition
FROM pg_trigger tg
JOIN pg_class cl ON cl.oid = tg.tgrelid
JOIN pg_namespace ns ON ns.oid = cl.relnamespace
WHERE NOT tg.tgisinternal
  AND (ns.nspname = 'public' OR (ns.nspname = 'auth' AND cl.relname = 'users'))
ORDER BY ns.nspname, cl.relname, tg.tgname;


-- ============================================================================
-- QUERY 7C: View, Materialized View, dan Tipe ENUM Kustom di Schema `public`
-- Tujuan : Mendeteksi view pelaporan atau tipe enum yang sudah pernah dibuat.
-- ============================================================================
SELECT
  'VIEW' AS object_kind,
  schemaname AS schema_name,
  viewname AS object_name,
  definition AS details
FROM pg_views
WHERE schemaname = 'public'
UNION ALL
SELECT
  'MATVIEW' AS object_kind,
  schemaname AS schema_name,
  matviewname AS object_name,
  definition AS details
FROM pg_matviews
WHERE schemaname = 'public'
UNION ALL
SELECT
  'ENUM' AS object_kind,
  ns.nspname AS schema_name,
  t.typname AS object_name,
  string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) AS details
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
JOIN pg_namespace ns ON ns.oid = t.typnamespace
WHERE ns.nspname = 'public'
GROUP BY ns.nspname, t.typname
ORDER BY object_kind, object_name;


-- ============================================================================
-- QUERY 8: Ekstensi PostgreSQL yang Terpasang (dan Jadwal `pg_cron` bila ada)
-- Tujuan : Memeriksa ketersediaan `pgcrypto`, `uuid-ossp`, `postgis`, `pg_trgm`, `pg_cron`.
-- ============================================================================
SELECT
  e.extname AS extension_name,
  e.extversion AS version,
  ns.nspname AS installed_schema
FROM pg_extension e
JOIN pg_namespace ns ON ns.oid = e.extnamespace
ORDER BY e.extname;


-- ============================================================================
-- QUERY 9: Daftar Bucket Storage & Ringkasan Jumlah Objek (Tanpa Nama File Pribadi)
-- Tujuan : Memeriksa apakah bucket sudah dibuat, publik/privat, batas ukuran, & MIME.
-- ============================================================================
SELECT
  b.id,
  b.name,
  b.public AS is_public,
  b.file_size_limit,
  b.allowed_mime_types,
  b.created_at,
  COUNT(o.id) AS object_count
FROM storage.buckets b
LEFT JOIN storage.objects o ON o.bucket_id = b.id
GROUP BY b.id, b.name, b.public, b.file_size_limit, b.allowed_mime_types, b.created_at
ORDER BY b.name;


-- ============================================================================
-- QUERY 10: Statistik Agregat `auth.users` & `public.profiles` (TANPA PII/EMAIL!)
-- Tujuan : Mengetahui penyedia login aktif, status konfirmasi email, MFA,
--          distribusi `profiles.role`, dan apakah ada akun `auth.users` yatim
--          tanpa baris di `public.profiles`.
-- ============================================================================
WITH user_stats AS (
  SELECT
    COALESCE(u.raw_app_meta_data->>'provider', 'unknown') AS auth_provider,
    COUNT(*) AS total_users,
    COUNT(*) FILTER (WHERE u.email_confirmed_at IS NOT NULL) AS confirmed_email_users,
    COUNT(*) FILTER (WHERE u.email_confirmed_at IS NULL) AS unconfirmed_email_users,
    COUNT(p.id) AS users_with_profile,
    COUNT(*) FILTER (WHERE p.id IS NULL) AS orphan_users_without_profile
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  GROUP BY COALESCE(u.raw_app_meta_data->>'provider', 'unknown')
),
role_stats AS (
  SELECT
    p.role,
    COALESCE(p.tipe_usaha, '-') AS tipe_usaha,
    COUNT(*) AS jumlah_profil
  FROM public.profiles p
  GROUP BY p.role, COALESCE(p.tipe_usaha, '-')
),
mfa_stats AS (
  SELECT
    f.factor_type::text AS factor_type,
    f.status::text AS factor_status,
    COUNT(*) AS factor_count
  FROM auth.mfa_factors f
  GROUP BY f.factor_type, f.status
)
SELECT 'AUTH_PROVIDER' AS section, auth_provider AS key_1,
       format('confirmed=%s, unconfirmed=%s, with_profile=%s, orphan=%s',
              confirmed_email_users, unconfirmed_email_users, users_with_profile, orphan_users_without_profile) AS key_2,
       total_users AS total
FROM user_stats
UNION ALL
SELECT 'PROFILE_ROLE' AS section, role AS key_1, tipe_usaha AS key_2, jumlah_profil AS total
FROM role_stats
UNION ALL
SELECT 'MFA_FACTORS' AS section, factor_type AS key_1, factor_status AS key_2, factor_count AS total
FROM mfa_stats;


-- ============================================================================
-- QUERY 11: Publikasi Realtime (`supabase_realtime`)
-- Tujuan : Memeriksa tabel mana saja yang disiarkan ke klien melalui WebSocket Realtime.
-- ============================================================================
SELECT
  pubname AS publication_name,
  schemaname AS schema_name,
  tablename AS table_name
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
ORDER BY schemaname, tablename;


-- ============================================================================
-- QUERY 12: Satu-Tembakan Generator Ringkasan DDL Katalog (`public`)
-- Tujuan : Menghasilkan potongan `CREATE TABLE` aktual langsung dari katalog
--          PostgreSQL tanpa perlu menginstal `pg_dump` lokal.
--
-- Alternatif via Supabase CLI lokal (HANYA JALANKAN SENDIRI JIKA SUDAH LOGIN,
-- bersifat baca-saja ke file lokal):
--   npx supabase db dump --schema public --linked -f skema-aktual-public.sql
-- ============================================================================
WITH cols AS (
  SELECT
    c.table_name,
    c.ordinal_position,
    format(
      '  %I %s%s%s',
      c.column_name,
      CASE
        WHEN c.data_type = 'ARRAY' THEN ltrim(c.udt_name, '_') || '[]'
        WHEN c.data_type = 'USER-DEFINED' THEN c.udt_name
        WHEN c.character_maximum_length IS NOT NULL
          THEN c.data_type || '(' || c.character_maximum_length || ')'
        ELSE c.data_type
      END,
      CASE WHEN c.column_default IS NOT NULL THEN ' DEFAULT ' || c.column_default ELSE '' END,
      CASE WHEN c.is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END
    ) AS col_ddl
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
),
cons AS (
  SELECT
    cl.relname AS table_name,
    9000 + row_number() OVER (PARTITION BY cl.relname ORDER BY con.contype, con.conname) AS ordinal_position,
    format('  CONSTRAINT %I %s', con.conname, pg_get_constraintdef(con.oid, true)) AS col_ddl
  FROM pg_constraint con
  JOIN pg_class cl ON cl.oid = con.conrelid
  JOIN pg_namespace ns ON ns.oid = cl.relnamespace
  WHERE ns.nspname = 'public'
),
combined AS (
  SELECT * FROM cols
  UNION ALL
  SELECT * FROM cons
)
SELECT
  table_name,
  format(
    E'CREATE TABLE public.%I (\n%s\n);',
    table_name,
    string_agg(col_ddl, E',\n' ORDER BY ordinal_position)
  ) AS reconstructed_ddl
FROM combined
GROUP BY table_name
ORDER BY table_name;
