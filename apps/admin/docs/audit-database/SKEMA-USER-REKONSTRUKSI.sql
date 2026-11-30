-- ============================================================================
-- PERINGATAN KERAS — BACA SEBELUM MENGGUNAKAN FILE INI!
-- ============================================================================
-- 1. FILE INI ADALAH HASIL REKONSTRUKSI AUDIT BACA-SAJA DARI KODE REPOSITORI
--    (`supabase/schema.sql`, `supabase/riwayat.sql`, dan kode `apps/user/**`
--    pada branch `wahyu/itdev`).
-- 2. JANGAN JALANKAN FILE INI SECARA LANGSUNG DI DATABASE PRODUKSI SUPABASE!
--    Skema aktual di Supabase Cloud milik pengembang aplikasi user bisa saja
--    memiliki objek tambahan yang dibuat manual lewat Dashboard SQL Editor.
-- 3. JALANKAN TERLEBIH DAHULU `QUERY-VERIFIKASI-SUPABASE.sql` di SQL Editor
--    Supabase, lalu bandingkan hasilnya dengan file ini sebelum mengeksekusi
--    migrasi apa pun.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. EKSTENSI YANG DIGUNAKAN
-- ----------------------------------------------------------------------------
-- [INFERENSI DARI KODE - perlu dikonfirmasi]
-- `gen_random_uuid()` dipakai di `supabase/riwayat.sql:2`. Pada PostgreSQL 13+
-- (standar Supabase), `gen_random_uuid()` adalah fungsi bawaan core, walaupun
-- proyek Supabase biasanya juga memasang ekstensi `pgcrypto` & `uuid-ossp`.
-- Konfirmasi ekstensi aktual dengan Query #8 pada `QUERY-VERIFIKASI-SUPABASE.sql`.


-- ----------------------------------------------------------------------------
-- 1. TABEL `public.profiles`
-- Sumber utama:
--   [DARI MIGRASI] `supabase/schema.sql:1-8` (commit `3e94eca`, 2026-11-20)
--   [DARI TIPE TS] `apps/user/lib/auth-client.ts:1-10` (`Profil`, `RolePengguna`, `TipeUsaha`)
--   [INFERENSI DARI KODE] `apps/user/server/services/auth.ts:29-44`
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  -- [DARI MIGRASI: supabase/schema.sql:2] PK sekaligus FK 1:1 ke auth.users(id)
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- [DARI MIGRASI: supabase/schema.sql:3] Nama tampilan pengguna
  -- Catatan: di UI `AuthCard.tsx:130` divalidasi 2..60 karakter, tetapi belum ada CHECK di SQL
  nama text NOT NULL,

  -- [DARI MIGRASI: supabase/schema.sql:4] Peran tingkat aplikasi user
  role text NOT NULL DEFAULT 'rumah_tangga'
    CHECK (role IN ('rumah_tangga', 'usaha', 'admin')),

  -- [DARI MIGRASI: supabase/schema.sql:5] Sub-tipe khusus jika role = 'usaha'
  tipe_usaha text
    CHECK (tipe_usaha IN ('UMKM', 'Petani')),

  -- [DARI MIGRASI: supabase/schema.sql:6] Nama usaha (divalidasi 2..80 karakter di AuthCard.tsx:146-150)
  nama_usaha text,

  -- [DARI MIGRASI: supabase/schema.sql:7] Waktu pembuatan baris profil
  created_at timestamptz NOT NULL DEFAULT now()
);

-- [DARI MIGRASI: supabase/schema.sql:10] RLS diaktifkan
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- [DARI MIGRASI: supabase/schema.sql:12-14] Hanya boleh SELECT profil milik sendiri
-- Sengaja tanpa policy INSERT/UPDATE/DELETE untuk mencegah eskalasi role mandiri ke 'admin'
DROP POLICY IF EXISTS "Baca profil sendiri" ON public.profiles;
CREATE POLICY "Baca profil sendiri"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);


-- ----------------------------------------------------------------------------
-- 2. FUNGSI & TRIGGER OTOMATISASI PROFIL BARU (`auth.users` -> `public.profiles`)
-- Sumber utama:
--   [DARI MIGRASI] `supabase/schema.sql:18-42`
--   [INFERENSI DARI KODE] Dipicu saat `supabase.auth.signUp` di `apps/user/components/features/auth/AuthCard.tsx:171-182`
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r text;
  t text;
BEGIN
  -- [DARI MIGRASI: supabase/schema.sql:24] Mencegah injeksi role = 'admin' dari raw_user_meta_data
  r := CASE
         WHEN new.raw_user_meta_data->>'role' = 'usaha' THEN 'usaha'
         ELSE 'rumah_tangga'
       END;

  -- [DARI MIGRASI: supabase/schema.sql:25-26] Hanya menerima 'UMKM' atau 'Petani' bila role = 'usaha'
  t := CASE
         WHEN r = 'usaha' AND new.raw_user_meta_data->>'tipe_usaha' IN ('UMKM', 'Petani')
           THEN new.raw_user_meta_data->>'tipe_usaha'
         ELSE NULL
       END;

  INSERT INTO public.profiles (id, nama, role, tipe_usaha, nama_usaha)
  VALUES (
    new.id,
    COALESCE(NULLIF(TRIM(new.raw_user_meta_data->>'nama'), ''), 'Pengguna'),
    r,
    t,
    CASE
      WHEN r = 'usaha' THEN NULLIF(TRIM(new.raw_user_meta_data->>'nama_usaha'), '')
      ELSE NULL
    END
  );

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ----------------------------------------------------------------------------
-- 3. TABEL `public.riwayat_analisis`
-- Sumber utama:
--   [DARI MIGRASI] `supabase/riwayat.sql:1-22` (commit `3ddd920`, 2026-11-22)
--   [DARI TIPE TS] `apps/user/lib/riwayat-types.ts:3-18` (`RiwayatItem`)
--   [DARI TIPE TS] `apps/user/lib/schemas.ts:49-121` (`HasilAnalisisSchema` untuk struktur kolom JSONB `hasil`)
--   [INFERENSI DARI KODE] `apps/user/app/api/riwayat/route.ts:68-85, 138-142`
--                         `apps/user/server/services/riwayat.ts:40-56, 89-94, 167-170`
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.riwayat_analisis (
  -- [DARI MIGRASI: supabase/riwayat.sql:2]
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- [DARI MIGRASI: supabase/riwayat.sql:3] FK ke auth.users(id), bukan ke public.profiles(id)
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- [DARI MIGRASI: supabase/riwayat.sql:4]
  -- [DARI TIPE TS: schemas.ts:8] Zod membatasi panjang 2..80 karakter di API
  nama_bahan text NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:5]
  -- [DARI TIPE TS: schemas.ts:11] Angka positif (> 0) di API
  jumlah numeric NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:6]
  -- [INFERENSI DARI KODE - perlu dikonfirmasi: schemas.ts:14 & skor.ts:7]
  -- Nilai yang dikirim API: 'kg' | 'gram' | 'buah' | 'porsi' | 'liter' | 'ikat' (belum ada CHECK di SQL)
  satuan text NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:7]
  -- [DARI TIPE TS: schemas.ts:17] Zod membatasi panjang 3..300 karakter di API
  kondisi text NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:8]
  -- [INFERENSI DARI KODE - perlu dikonfirmasi: schemas.ts:53-61 & skor.ts:9-16]
  -- Nilai yang dikirim API: 'sayur' | 'buah' | 'protein_hewani' | 'protein_nabati' | 'karbohidrat' | 'bumbu' | 'lainnya'
  kategori text NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:9]
  keamanan text NOT NULL
    CHECK (keamanan IN ('aman', 'waspada', 'tidak_aman')),

  -- [DARI MIGRASI: supabase/riwayat.sql:10]
  -- [DARI TIPE TS: schemas.ts:49-119] Menyimpan objek JSON `HasilAnalisis`:
  --   { bahan, keamanan, umur_simpan, pengawetan[], ide_olahan[], estimasi_dampak }
  hasil jsonb NOT NULL,

  -- [DARI MIGRASI: supabase/riwayat.sql:11-13]
  -- Dihitung di server oleh `hitungSkor()` (`apps/user/server/services/skor.ts:77-106`)
  kg_diselamatkan numeric NOT NULL DEFAULT 0,
  rupiah_dihemat numeric NOT NULL DEFAULT 0,
  porsi numeric NOT NULL DEFAULT 0,

  -- [DARI MIGRASI: supabase/riwayat.sql:14]
  -- [INFERENSI DARI KODE - perlu dikonfirmasi: app/api/riwayat/route.ts:11]
  -- Nilai yang dikirim API: 'live' | 'fallback' (belum ada CHECK di SQL)
  source text NOT NULL DEFAULT 'fallback',

  -- [DARI MIGRASI: supabase/riwayat.sql:15]
  created_at timestamptz NOT NULL DEFAULT now()
);

-- [DARI MIGRASI: supabase/riwayat.sql:17] Indeks komposit untuk daftar riwayat per user urut terbaru
CREATE INDEX IF NOT EXISTS riwayat_user_waktu
  ON public.riwayat_analisis (user_id, created_at DESC);

-- [DARI MIGRASI: supabase/riwayat.sql:18] RLS diaktifkan
ALTER TABLE public.riwayat_analisis ENABLE ROW LEVEL SECURITY;

-- [DARI MIGRASI: supabase/riwayat.sql:19-22]
-- Catatan temuan: di file asli `supabase/riwayat.sql` belum ada `DROP POLICY IF EXISTS`,
-- sehingga di sini ditambahkan agar dokumentasi skema bersifat idempoten bila ditinjau.
DROP POLICY IF EXISTS "riwayat_select_own" ON public.riwayat_analisis;
CREATE POLICY "riwayat_select_own"
  ON public.riwayat_analisis
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "riwayat_insert_own" ON public.riwayat_analisis;
CREATE POLICY "riwayat_insert_own"
  ON public.riwayat_analisis
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "riwayat_delete_own" ON public.riwayat_analisis;
CREATE POLICY "riwayat_delete_own"
  ON public.riwayat_analisis
  FOR DELETE
  USING (auth.uid() = user_id);

-- Sengaja tanpa policy UPDATE (`supabase/riwayat.sql:22`) agar skor dampak historis tidak dimanipulasi.


-- ----------------------------------------------------------------------------
-- 4. CATATAN OBJEK YANG TIDAK DITEMUKAN DI KODE USER (PERLU DIVERIFIKASI DI DB)
-- ----------------------------------------------------------------------------
-- * View / Materialized View : TIDAK ADA di kode/SQL repo (`supabase/`).
-- * RPC tambahan             : TIDAK ADA panggilan `.rpc()` di `apps/user`.
--                              Fungsi `public.is_admin()` hanya berupa draft komentar di `docs/DATABASE.md:83-94`.
-- * Storage Buckets          : TIDAK ADA panggilan `.storage` di `apps/user`
--                              (seluruh gambar katalog memakai aset statis `public/images/katalog/*.jpg`).
-- * Realtime Publications    : TIDAK ADA panggilan `.channel()` di `apps/user`.
-- * Scheduled Jobs / Webhook : TIDAK ADA `pg_cron` atau `supabase/functions/` di repo.
