-- ============================================================================
-- PERINGATAN — TINJAU DULU; JALANKAN DI PROYEK STAGING / BRANCH SUPABASE!
-- ============================================================================
-- 1. File ini berisi USULAN MIGRASI ADMIN yang 100% BERSIFAT ADITIF & IDEMPOTEN:
--    - TIDAK menghapus atau mengubah kolom/constraint/trigger milik `apps/user`
--      (`public.profiles`, `public.riwayat_analisis`, `public.handle_new_user()`).
--    - Aman untuk arsitektur SATU PROYEK SUPABASE BERSAMA antara `apps/user` dan
--      `apps/admin`.
-- 2. JANGAN jalankan di produksi sebelum:
--    (a) Menjalankan `QUERY-VERIFIKASI-SUPABASE.sql` untuk memastikan skema aktual.
--    (b) Menguji seluruh blok migrasi + uji regresi `apps/user` di proyek staging
--        atau Supabase Branching.
-- 3. Setiap blok migrasi (001 s/d 010) dilengkapi panduan ROLLBACK terkomentar di
--    bawahnya bila perlu dibatalkan di staging.
-- ============================================================================


-- ============================================================================
-- MIGRASI 001: EKSTENSI & FUNGSI UTILITAS `updated_at`
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- [ROLLBACK 001]
-- DROP FUNCTION IF EXISTS public.set_updated_at();


-- ============================================================================
-- MIGRASI 002: PERLUASAN ADITIF `public.profiles` (KOMPATIBEL PENUH DENGAN USER)
-- ============================================================================
-- Catatan Kompatibilitas:
-- Semua kolom baru bersifat NULLABLE atau memiliki DEFAULT, sehingga fungsi
-- `public.handle_new_user()` dan query `apps/user/server/services/auth.ts`
-- tetap berjalan tanpa perubahan satu baris kode pun di `apps/user`.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS display_name text,
  ADD COLUMN IF NOT EXISTS telepon text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS tanggal_lahir date,
  ADD COLUMN IF NOT EXISTS jenis_kelamin text
    CHECK (jenis_kelamin IS NULL OR jenis_kelamin IN ('Laki-laki', 'Perempuan', 'Tidak disebutkan')),
  ADD COLUMN IF NOT EXISTS province_code text,
  ADD COLUMN IF NOT EXISTS regency_code text,
  ADD COLUMN IF NOT EXISTS district_code text,
  ADD COLUMN IF NOT EXISTS wilayah_label text,
  ADD COLUMN IF NOT EXISTS alamat_lengkap text,
  ADD COLUMN IF NOT EXISTS status_akun text NOT NULL DEFAULT 'aktif'
    CHECK (status_akun IN ('aktif', 'nonaktif', 'ditangguhkan', 'menunggu_verifikasi')),
  ADD COLUMN IF NOT EXISTS wajib_ganti_sandi boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pdp_status text NOT NULL DEFAULT 'none'
    CHECK (pdp_status IN ('none', 'requested', 'anonymized')),
  ADD COLUMN IF NOT EXISTS pdp_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS anonymized_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_active_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_profiles_role_status
  ON public.profiles (role, status_akun);
CREATE INDEX IF NOT EXISTS idx_profiles_province_code
  ON public.profiles (province_code);
CREATE INDEX IF NOT EXISTS idx_profiles_nama_trgm
  ON public.profiles USING gin (nama gin_trgm_ops);

-- [ROLLBACK 002]
-- DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
-- DROP INDEX IF EXISTS idx_profiles_nama_trgm;
-- DROP INDEX IF EXISTS idx_profiles_province_code;
-- DROP INDEX IF EXISTS idx_profiles_role_status;
-- ALTER TABLE public.profiles
--   DROP COLUMN IF EXISTS updated_at,
--   DROP COLUMN IF EXISTS last_active_at,
--   DROP COLUMN IF EXISTS anonymized_at,
--   DROP COLUMN IF EXISTS pdp_requested_at,
--   DROP COLUMN IF EXISTS pdp_status,
--   DROP COLUMN IF EXISTS wajib_ganti_sandi,
--   DROP COLUMN IF EXISTS status_akun,
--   DROP COLUMN IF EXISTS alamat_lengkap,
--   DROP COLUMN IF EXISTS wilayah_label,
--   DROP COLUMN IF EXISTS district_code,
--   DROP COLUMN IF EXISTS regency_code,
--   DROP COLUMN IF EXISTS province_code,
--   DROP COLUMN IF EXISTS jenis_kelamin,
--   DROP COLUMN IF EXISTS tanggal_lahir,
--   DROP COLUMN IF EXISTS bio,
--   DROP COLUMN IF EXISTS avatar_url,
--   DROP COLUMN IF EXISTS telepon,
--   DROP COLUMN IF EXISTS display_name;


-- ============================================================================
-- MIGRASI 003: RBAC ADMIN (6 PERAN x 19 IZIN), AKUN ADMIN, & HELPER RLS AMAN
-- Selaras dengan `apps/admin/lib/rbac/index.ts` & `apps/admin/lib/auth/types.ts`
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  rbac_role text NOT NULL
    CHECK (rbac_role IN (
      'Super Admin',
      'Kurator Resep',
      'Verifikator Mitra',
      'Editor Konten',
      'Analis',
      'Hanya-Lihat'
    )),
  unit text NOT NULL DEFAULT 'Operasional & Kurasi Nasional',
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  preferences jsonb NOT NULL DEFAULT '{"themePreference":"light","language":"id","dateFormat":"DD MMM YYYY","notifEmail":true,"notifPush":true,"notifDailyDigest":false,"density":"compact"}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  require_2fa boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  rbac_role text NOT NULL
    CHECK (rbac_role IN (
      'Super Admin',
      'Kurator Resep',
      'Verifikator Mitra',
      'Editor Konten',
      'Analis',
      'Hanya-Lihat'
    )),
  permission text NOT NULL,
  PRIMARY KEY (rbac_role, permission)
);

-- Seed idempoten matriks 6 peran x 19 izin sesuai `apps/admin/lib/rbac/index.ts`
INSERT INTO public.admin_role_permissions (rbac_role, permission)
VALUES
  -- Super Admin (19 izin penuh)
  ('Super Admin', 'dasbor:lihat'),
  ('Super Admin', 'pengguna:lihat'),
  ('Super Admin', 'pengguna:tambah'),
  ('Super Admin', 'pengguna:ubah'),
  ('Super Admin', 'pengguna:ubah_peran'),
  ('Super Admin', 'pengguna:reset_sandi'),
  ('Super Admin', 'pengguna:nonaktifkan'),
  ('Super Admin', 'pengguna:hapus_permanen'),
  ('Super Admin', 'pengguna:lihat_kontak_penuh'),
  ('Super Admin', 'pengguna:ekspor'),
  ('Super Admin', 'pengguna:pdp_hapus'),
  ('Super Admin', 'mitra:verifikasi'),
  ('Super Admin', 'resep:moderasi'),
  ('Super Admin', 'resep:buat'),
  ('Super Admin', 'edukasi:kelola'),
  ('Super Admin', 'peta:kelola'),
  ('Super Admin', 'peran:kelola'),
  ('Super Admin', 'audit:lihat'),
  ('Super Admin', 'audit:ekspor'),
  -- Kurator Resep
  ('Kurator Resep', 'dasbor:lihat'),
  ('Kurator Resep', 'pengguna:lihat'),
  ('Kurator Resep', 'resep:moderasi'),
  ('Kurator Resep', 'resep:buat'),
  ('Kurator Resep', 'peta:kelola'),
  ('Kurator Resep', 'audit:lihat'),
  -- Verifikator Mitra
  ('Verifikator Mitra', 'dasbor:lihat'),
  ('Verifikator Mitra', 'pengguna:lihat'),
  ('Verifikator Mitra', 'pengguna:ubah'),
  ('Verifikator Mitra', 'pengguna:lihat_kontak_penuh'),
  ('Verifikator Mitra', 'mitra:verifikasi'),
  ('Verifikator Mitra', 'audit:lihat'),
  -- Editor Konten
  ('Editor Konten', 'dasbor:lihat'),
  ('Editor Konten', 'resep:buat'),
  ('Editor Konten', 'edukasi:kelola'),
  ('Editor Konten', 'peta:kelola'),
  -- Analis
  ('Analis', 'dasbor:lihat'),
  ('Analis', 'pengguna:lihat'),
  ('Analis', 'pengguna:ekspor'),
  ('Analis', 'audit:lihat'),
  ('Analis', 'audit:ekspor'),
  -- Hanya-Lihat
  ('Hanya-Lihat', 'dasbor:lihat'),
  ('Hanya-Lihat', 'pengguna:lihat')
ON CONFLICT (rbac_role, permission) DO NOTHING;

-- Tabel kode pemulihan 2FA (HANYA menyimpan hash SHA-256/bcrypt, bukan plaintext!)
CREATE TABLE IF NOT EXISTS public.admin_recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.admin_users(user_id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_recovery_codes_user
  ON public.admin_recovery_codes (user_id) WHERE used_at IS NULL;

-- Tabel metadata sesi perangkat admin & kebijakan global keamanan admin
CREATE TABLE IF NOT EXISTS public.admin_security_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  require_2fa_for_all_admins boolean NOT NULL DEFAULT true,
  idle_timeout_minutes integer NOT NULL DEFAULT 30 CHECK (idle_timeout_minutes BETWEEN 5 AND 240),
  step_up_ttl_seconds integer NOT NULL DEFAULT 300 CHECK (step_up_ttl_seconds BETWEEN 60 AND 900),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.admin_security_settings (id, require_2fa_for_all_admins)
VALUES (1, true)
ON CONFLICT (id) DO NOTHING;

-- Fungsi helper RLS: memeriksa apakah pemanggil adalah admin aktif
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.admin_users au ON au.user_id = p.id
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.status_akun = 'aktif'
      AND au.is_active = true
  );
$$;

-- Fungsi helper RLS: memeriksa apakah JWT berstatus AAL2 (MFA terverifikasi) bila diwajibkan
CREATE OR REPLACE FUNCTION public.is_admin_mfa_ok()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.admin_users au ON au.user_id = p.id
    CROSS JOIN public.admin_security_settings s
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.status_akun = 'aktif'
      AND au.is_active = true
      AND (
        (NOT s.require_2fa_for_all_admins AND NOT au.require_2fa)
        OR COALESCE(auth.jwt()->>'aal', 'aal1') = 'aal2'
      )
  );
$$;

-- Fungsi helper RLS: memeriksa izin granular RBAC (mis. `public.has_admin_permission('resep:moderasi')`)
CREATE OR REPLACE FUNCTION public.has_admin_permission(required_perm text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.admin_users au ON au.user_id = p.id
    JOIN public.admin_role_permissions rp ON rp.rbac_role = au.rbac_role
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.status_akun = 'aktif'
      AND au.is_active = true
      AND rp.permission = required_perm
  );
$$;

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_recovery_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_security_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin lihat daftar admin" ON public.admin_users;
CREATE POLICY "Admin lihat daftar admin"
  ON public.admin_users FOR SELECT
  USING (auth.uid() = user_id OR public.has_admin_permission('peran:kelola') OR public.has_admin_permission('pengguna:lihat'));

DROP POLICY IF EXISTS "Super Admin kelola admin_users" ON public.admin_users;
CREATE POLICY "Super Admin kelola admin_users"
  ON public.admin_users FOR ALL
  USING (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok())
  WITH CHECK (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok());

DROP POLICY IF EXISTS "Admin baca matriks izin" ON public.admin_role_permissions;
CREATE POLICY "Admin baca matriks izin"
  ON public.admin_role_permissions FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Super Admin kelola matriks izin" ON public.admin_role_permissions;
CREATE POLICY "Super Admin kelola matriks izin"
  ON public.admin_role_permissions FOR ALL
  USING (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok())
  WITH CHECK (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok());

DROP POLICY IF EXISTS "Admin kelola recovery codes sendiri" ON public.admin_recovery_codes;
CREATE POLICY "Admin kelola recovery codes sendiri"
  ON public.admin_recovery_codes FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin baca pengaturan keamanan" ON public.admin_security_settings;
CREATE POLICY "Admin baca pengaturan keamanan"
  ON public.admin_security_settings FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Super Admin ubah pengaturan keamanan" ON public.admin_security_settings;
CREATE POLICY "Super Admin ubah pengaturan keamanan"
  ON public.admin_security_settings FOR UPDATE
  USING (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok())
  WITH CHECK (public.has_admin_permission('peran:kelola') AND public.is_admin_mfa_ok());

-- Policy ADITIF pada tabel eksisting `profiles` & `riwayat_analisis` untuk akses admin
DROP POLICY IF EXISTS "Admin lihat semua profil" ON public.profiles;
CREATE POLICY "Admin lihat semua profil"
  ON public.profiles FOR SELECT
  USING (public.has_admin_permission('pengguna:lihat'));

DROP POLICY IF EXISTS "Admin ubah profil pengguna" ON public.profiles;
CREATE POLICY "Admin ubah profil pengguna"
  ON public.profiles FOR UPDATE
  USING (public.has_admin_permission('pengguna:ubah'))
  WITH CHECK (public.has_admin_permission('pengguna:ubah'));

DROP POLICY IF EXISTS "Admin lihat semua riwayat analisis" ON public.riwayat_analisis;
CREATE POLICY "Admin lihat semua riwayat analisis"
  ON public.riwayat_analisis FOR SELECT
  USING (public.has_admin_permission('dasbor:lihat'));

-- [ROLLBACK 003]
-- DROP POLICY IF EXISTS "Admin lihat semua riwayat analisis" ON public.riwayat_analisis;
-- DROP POLICY IF EXISTS "Admin ubah profil pengguna" ON public.profiles;
-- DROP POLICY IF EXISTS "Admin lihat semua profil" ON public.profiles;
-- DROP FUNCTION IF EXISTS public.has_admin_permission(text);
-- DROP FUNCTION IF EXISTS public.is_admin_mfa_ok();
-- DROP FUNCTION IF EXISTS public.is_admin();
-- DROP TABLE IF EXISTS public.admin_security_settings;
-- DROP TABLE IF EXISTS public.admin_recovery_codes;
-- DROP TABLE IF EXISTS public.admin_role_permissions;
-- DROP TABLE IF EXISTS public.admin_users;


-- ============================================================================
-- MIGRASI 004: LOG AUDIT IMMUTABLE (APPEND-ONLY) & VERIFIKASI MITRA & CATATAN USER
-- Selaras dengan `userAuditAdapter`, `auditLogs`, `partner_verifications`, `catatanAdmin`
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name text NOT NULL,
  actor_role text,
  category text NOT NULL
    CHECK (category IN ('auth', 'profile', 'user', 'partner', 'recipe', 'ingredient', 'education', 'map', 'rbac', 'pdp', 'system')),
  action text NOT NULL,
  target_type text,
  target_id text,
  target_label text NOT NULL,
  before_state jsonb,
  after_state jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_category_created
  ON public.admin_audit_logs (category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_id, created_at DESC);

-- Trigger penegak sifat APPEND-ONLY (menolak UPDATE dan DELETE bahkan oleh pemilik tabel)
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Tabel admin_audit_logs bersifat immutable (append-only): operasi % dilarang.', TG_OP;
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_logs_immutable ON public.admin_audit_logs;
CREATE TRIGGER trg_admin_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin baca log audit" ON public.admin_audit_logs;
CREATE POLICY "Admin baca log audit"
  ON public.admin_audit_logs FOR SELECT
  USING (public.has_admin_permission('audit:lihat'));

DROP POLICY IF EXISTS "Admin tambah log audit" ON public.admin_audit_logs;
CREATE POLICY "Admin tambah log audit"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (public.is_admin() AND (actor_id IS NULL OR actor_id = auth.uid()));

-- Tabel verifikasi legalitas Mitra Usaha (`UMKM` / `Petani`)
CREATE TABLE IF NOT EXISTS public.partner_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  pic_nama text,
  organisasi text NOT NULL,
  nib text,
  sertifikat_nomor text,
  kapasitas_produksi text,
  potensi_kg_hari numeric CHECK (potensi_kg_hari IS NULL OR potensi_kg_hari >= 0),
  dokumen_storage_path text,
  dokumen_nama text,
  status text NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu', 'disetujui', 'butuh_klarifikasi', 'ditolak')),
  catatan_verifikator text NOT NULL DEFAULT '',
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_partner_verifications_updated_at ON public.partner_verifications;
CREATE TRIGGER trg_partner_verifications_updated_at
  BEFORE UPDATE ON public.partner_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.partner_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Mitra lihat verifikasi sendiri" ON public.partner_verifications;
CREATE POLICY "Mitra lihat verifikasi sendiri"
  ON public.partner_verifications FOR SELECT
  USING (auth.uid() = user_id OR public.has_admin_permission('pengguna:lihat'));

DROP POLICY IF EXISTS "Verifikator kelola verifikasi mitra" ON public.partner_verifications;
CREATE POLICY "Verifikator kelola verifikasi mitra"
  ON public.partner_verifications FOR ALL
  USING (public.has_admin_permission('mitra:verifikasi'))
  WITH CHECK (public.has_admin_permission('mitra:verifikasi'));

-- Catatan internal admin terhadap pengguna (`ManagedUserRecord.catatanAdmin`)
CREATE TABLE IF NOT EXISTS public.user_admin_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  isi text NOT NULL CHECK (char_length(trim(isi)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_admin_notes_user
  ON public.user_admin_notes (user_id, created_at DESC);

ALTER TABLE public.user_admin_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin lihat catatan internal" ON public.user_admin_notes;
CREATE POLICY "Admin lihat catatan internal"
  ON public.user_admin_notes FOR SELECT
  USING (public.has_admin_permission('pengguna:lihat'));

DROP POLICY IF EXISTS "Admin tambah catatan internal" ON public.user_admin_notes;
CREATE POLICY "Admin tambah catatan internal"
  ON public.user_admin_notes FOR INSERT
  WITH CHECK (public.has_admin_permission('pengguna:ubah'));

-- [ROLLBACK 004]
-- DROP TABLE IF EXISTS public.user_admin_notes;
-- DROP TABLE IF EXISTS public.partner_verifications;
-- DROP TRIGGER IF EXISTS trg_admin_audit_logs_immutable ON public.admin_audit_logs;
-- DROP FUNCTION IF EXISTS public.prevent_audit_log_mutation();
-- DROP TABLE IF EXISTS public.admin_audit_logs;


-- ============================================================================
-- MIGRASI 005: KATEGORI BAHAN, DATABASE BAHAN PANGAN, & PERALATAN DAPUR
-- Selaras dengan `ingredientCategoriesAdapter`, `IngredientItem`/`BahanPangan`,
-- dan `equipmentAdapter` (`apps/admin/lib/kitchen-equipment.ts`)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ingredient_categories (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 3 AND 40),
  user_kategori_key text NOT NULL DEFAULT 'lainnya'
    CHECK (user_kategori_key IN (
      'sayur', 'buah', 'protein_hewani', 'protein_nabati', 'karbohidrat', 'bumbu', 'lainnya'
    )),
  icon text NOT NULL DEFAULT 'tag',
  color text NOT NULL DEFAULT '#1E6B43',
  parent_id text REFERENCES public.ingredient_categories(id) ON DELETE SET NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text UNIQUE NOT NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  category_id text REFERENCES public.ingredient_categories(id) ON DELETE SET NULL,
  category_name text NOT NULL,
  user_kategori_key text NOT NULL DEFAULT 'lainnya'
    CHECK (user_kategori_key IN (
      'sayur', 'buah', 'protein_hewani', 'protein_nabati', 'karbohidrat', 'bumbu', 'lainnya'
    )),
  shelf_life_label text NOT NULL,
  suhu_ruang_min integer DEFAULT 1,
  suhu_ruang_maks integer DEFAULT 3,
  kulkas_min integer DEFAULT 3,
  kulkas_maks integer DEFAULT 7,
  freezer_min integer DEFAULT 30,
  freezer_maks integer DEFAULT 90,
  recommended_temp text NOT NULL DEFAULT 'fridge'
    CHECK (recommended_temp IN ('room', 'fridge', 'freezer')),
  portion_factor numeric NOT NULL DEFAULT 4 CHECK (portion_factor >= 0),
  carbon_factor numeric NOT NULL DEFAULT 2.5 CHECK (carbon_factor >= 0),
  mold_risk text NOT NULL DEFAULT 'sedang'
    CHECK (mold_risk IN ('rendah', 'sedang', 'tinggi')),
  storage_tips text NOT NULL DEFAULT '',
  sop_notes text NOT NULL DEFAULT '',
  photo_url text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_ingredients_updated_at ON public.ingredients;
CREATE TRIGGER trg_ingredients_updated_at
  BEFORE UPDATE ON public.ingredients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.kitchen_equipment (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (char_length(trim(name)) BETWEEN 2 AND 40),
  category text NOT NULL CHECK (category IN ('Memasak', 'Persiapan', 'Penyimpanan')),
  icon_id text NOT NULL DEFAULT 'wajan',
  user_alat_key text
    CHECK (user_alat_key IS NULL OR user_alat_key IN (
      'kompor', 'oven', 'air_fryer', 'blender', 'kukusan', 'freezer', 'tanpa_alat'
    )),
  is_custom boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ingredient_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_equipment ENABLE ROW LEVEL SECURITY;

-- Publik & aplikasi user boleh membaca referensi bahan, kategori, & peralatan
DROP POLICY IF EXISTS "Publik baca kategori bahan" ON public.ingredient_categories;
CREATE POLICY "Publik baca kategori bahan"
  ON public.ingredient_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin kelola kategori bahan" ON public.ingredient_categories;
CREATE POLICY "Admin kelola kategori bahan"
  ON public.ingredient_categories FOR ALL
  USING (public.has_admin_permission('resep:buat') OR public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('resep:buat') OR public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "Publik baca bahan aktif" ON public.ingredients;
CREATE POLICY "Publik baca bahan aktif"
  ON public.ingredients FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin kelola bahan" ON public.ingredients;
CREATE POLICY "Admin kelola bahan"
  ON public.ingredients FOR ALL
  USING (public.has_admin_permission('resep:buat') OR public.has_admin_permission('resep:moderasi'))
  WITH CHECK (public.has_admin_permission('resep:buat') OR public.has_admin_permission('resep:moderasi'));

DROP POLICY IF EXISTS "Publik baca peralatan dapur" ON public.kitchen_equipment;
CREATE POLICY "Publik baca peralatan dapur"
  ON public.kitchen_equipment FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin kelola peralatan dapur" ON public.kitchen_equipment;
CREATE POLICY "Admin kelola peralatan dapur"
  ON public.kitchen_equipment FOR ALL
  USING (public.has_admin_permission('resep:buat'))
  WITH CHECK (public.has_admin_permission('resep:buat'));

-- [ROLLBACK 005]
-- DROP TABLE IF EXISTS public.kitchen_equipment;
-- DROP TABLE IF EXISTS public.ingredients;
-- DROP TABLE IF EXISTS public.ingredient_categories;


-- ============================================================================
-- MIGRASI 006: WILAYAH KEMENDAGRI (38 PROVINSI) & PETA KULINER DAERAH
-- Selaras dengan `provincesAdapter`, `dishesAdapter`, dan `lib/data/wilayah`
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.wilayah_provinsi (
  code text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  capital text NOT NULL,
  region text NOT NULL
    CHECK (region IN (
      'Sumatra', 'Jawa & Madura', 'Bali & Nusa Tenggara',
      'Kalimantan', 'Sulawesi', 'Maluku & Papua'
    )),
  center_lng double precision NOT NULL,
  center_lat double precision NOT NULL,
  bounds double precision[4] NOT NULL,
  surplus_tons_per_month numeric NOT NULL DEFAULT 0 CHECK (surplus_tons_per_month >= 0),
  surplus_focus text NOT NULL DEFAULT 'Belum Terdata',
  sop_compliance_percent numeric NOT NULL DEFAULT 0 CHECK (sop_compliance_percent BETWEEN 0 AND 100),
  description text NOT NULL DEFAULT '',
  is_popular boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wilayah_kabupaten (
  code text PRIMARY KEY,
  province_code text NOT NULL REFERENCES public.wilayah_provinsi(code) ON DELETE CASCADE,
  name text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wilayah_kabupaten_prov
  ON public.wilayah_kabupaten (province_code);

CREATE TABLE IF NOT EXISTS public.culinary_dishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  province_code text NOT NULL REFERENCES public.wilayah_provinsi(code) ON DELETE RESTRICT,
  province_slug text NOT NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  city text NOT NULL,
  lng double precision NOT NULL,
  lat double precision NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  category text NOT NULL DEFAULT 'Sayur & Buah'
    CHECK (category IN ('Sayur & Buah', 'Umbi & Serealia', 'Protein & Laut', 'Roti & Kue')),
  description text NOT NULL DEFAULT '',
  surplus_ingredients text[] NOT NULL DEFAULT '{}',
  photo_url text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_culinary_dishes_updated_at ON public.culinary_dishes;
CREATE TRIGGER trg_culinary_dishes_updated_at
  BEFORE UPDATE ON public.culinary_dishes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_culinary_dishes_province
  ON public.culinary_dishes (province_code);

-- View status provinsi otomatis (`full` >= 3 olahan, `partial` 1..2, `empty` = 0)
-- sesuai konstanta `VERIFIED_PROVINCE_MIN_DISHES = 3` di `culinary-map-data.ts:20`
CREATE OR REPLACE VIEW public.v_provinsi_kuliner_summary
WITH (security_invoker = true) AS
SELECT
  p.*,
  COUNT(d.id) FILTER (WHERE d.is_published) AS dish_count,
  CASE
    WHEN COUNT(d.id) FILTER (WHERE d.is_published) >= 3 THEN 'full'
    WHEN COUNT(d.id) FILTER (WHERE d.is_published) >= 1 THEN 'partial'
    ELSE 'empty'
  END AS computed_status
FROM public.wilayah_provinsi p
LEFT JOIN public.culinary_dishes d ON d.province_code = p.code
GROUP BY p.code;

ALTER TABLE public.wilayah_provinsi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilayah_kabupaten ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.culinary_dishes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca provinsi" ON public.wilayah_provinsi;
CREATE POLICY "Publik baca provinsi"
  ON public.wilayah_provinsi FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin kelola provinsi" ON public.wilayah_provinsi;
CREATE POLICY "Admin kelola provinsi"
  ON public.wilayah_provinsi FOR ALL
  USING (public.has_admin_permission('peta:kelola'))
  WITH CHECK (public.has_admin_permission('peta:kelola'));

DROP POLICY IF EXISTS "Publik baca kabupaten" ON public.wilayah_kabupaten;
CREATE POLICY "Publik baca kabupaten"
  ON public.wilayah_kabupaten FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin kelola kabupaten" ON public.wilayah_kabupaten;
CREATE POLICY "Admin kelola kabupaten"
  ON public.wilayah_kabupaten FOR ALL
  USING (public.has_admin_permission('peta:kelola'))
  WITH CHECK (public.has_admin_permission('peta:kelola'));

DROP POLICY IF EXISTS "Publik baca olahan daerah terbit" ON public.culinary_dishes;
CREATE POLICY "Publik baca olahan daerah terbit"
  ON public.culinary_dishes FOR SELECT
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin kelola olahan daerah" ON public.culinary_dishes;
CREATE POLICY "Admin kelola olahan daerah"
  ON public.culinary_dishes FOR ALL
  USING (public.has_admin_permission('peta:kelola'))
  WITH CHECK (public.has_admin_permission('peta:kelola'));

-- [ROLLBACK 006]
-- DROP VIEW IF EXISTS public.v_provinsi_kuliner_summary;
-- DROP TABLE IF EXISTS public.culinary_dishes;
-- DROP TABLE IF EXISTS public.wilayah_kabupaten;
-- DROP TABLE IF EXISTS public.wilayah_provinsi;


-- ============================================================================
-- MIGRASI 007: KATALOG RESEP OLAHAN & ANTREAN MODERASI RESEP
-- Selaras dengan `apps/user/lib/katalog-data.ts` (`Olahan`),
-- `apps/admin/lib/recipes-store.ts`, `recipe-create-utils.ts`, & `recipes-moderation-data.ts`
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE,
  slug text NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 140),
  description text NOT NULL DEFAULT '',
  surplus_ingredient text NOT NULL,
  surplus_grams numeric DEFAULT 0 CHECK (surplus_grams >= 0),
  surplus_category text,
  user_katalog_kategori text
    CHECK (user_katalog_kategori IS NULL OR user_katalog_kategori IN ('pisang', 'nasi', 'tempe', 'singkong', 'sayur', 'buah', 'lainnya')),
  kategori_bahan text NOT NULL DEFAULT 'lainnya'
    CHECK (kategori_bahan IN (
      'sayur', 'buah', 'protein_hewani', 'protein_nabati', 'karbohidrat', 'bumbu', 'lainnya'
    )),
  origin_province_code text REFERENCES public.wilayah_provinsi(code) ON DELETE SET NULL,
  origin_label text,
  difficulty text NOT NULL DEFAULT 'Mudah'
    CHECK (difficulty IN ('Sangat Mudah', 'Mudah', 'Sedang', 'Sulit', 'Mahir')),
  duration_minutes integer NOT NULL DEFAULT 30 CHECK (duration_minutes > 0),
  portions integer NOT NULL DEFAULT 4 CHECK (portions > 0),
  portions_label text,
  estimated_cost_rp numeric NOT NULL DEFAULT 0 CHECK (estimated_cost_rp >= 0),
  potential_sale_rp numeric CHECK (potential_sale_rp IS NULL OR potential_sale_rp >= 0),
  shelf_life_days integer NOT NULL DEFAULT 1 CHECK (shelf_life_days >= 0),
  savings_percent numeric DEFAULT 80 CHECK (savings_percent BETWEEN 0 AND 100),
  carbon_saved_kg numeric NOT NULL DEFAULT 0 CHECK (carbon_saved_kg >= 0),
  spoilage_priority smallint NOT NULL DEFAULT 5 CHECK (spoilage_priority BETWEEN 1 AND 10),
  sanitation_complete boolean NOT NULL DEFAULT false,
  sanitation_note text NOT NULL DEFAULT '',
  needs_pesticide_check boolean NOT NULL DEFAULT false,
  equipment_names text[] NOT NULL DEFAULT '{}',
  photo_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'pending', 'revision', 'rejected', 'published', 'archived')),
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name text NOT NULL DEFAULT 'Tim Kurator ZeroHungry',
  curator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  curator_note text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_recipes_updated_at ON public.recipes;
CREATE TRIGGER trg_recipes_updated_at
  BEFORE UPDATE ON public.recipes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_recipes_status_priority
  ON public.recipes (status, spoilage_priority DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recipes_katalog_kategori
  ON public.recipes (user_katalog_kategori) WHERE status = 'published';

CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  sort_order smallint NOT NULL DEFAULT 0,
  ingredient_id uuid REFERENCES public.ingredients(id) ON DELETE SET NULL,
  name text NOT NULL,
  amount text NOT NULL,
  unit text,
  is_surplus boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe
  ON public.recipe_ingredients (recipe_id, sort_order);

CREATE TABLE IF NOT EXISTS public.recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  step_number smallint NOT NULL,
  title text NOT NULL DEFAULT '',
  instruction text NOT NULL,
  duration_minutes integer,
  safety_note text NOT NULL DEFAULT '',
  photo_url text
);

CREATE INDEX IF NOT EXISTS idx_recipe_steps_recipe
  ON public.recipe_steps (recipe_id, step_number);

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  moderator_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  moderator_name text NOT NULL,
  previous_status text NOT NULL,
  new_status text NOT NULL
    CHECK (new_status IN ('pending', 'revision', 'rejected', 'published', 'archived')),
  reason_template text,
  note text NOT NULL DEFAULT '',
  checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_recipe
  ON public.moderation_actions (recipe_id, created_at DESC);

ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;

-- Publik & `apps/user` boleh membaca resep yang sudah `published`; pengirim boleh melihat resepnya sendiri
DROP POLICY IF EXISTS "Publik baca resep terbit" ON public.recipes;
CREATE POLICY "Publik baca resep terbit"
  ON public.recipes FOR SELECT
  USING (status = 'published' OR auth.uid() = author_id OR public.is_admin());

DROP POLICY IF EXISTS "Pengguna ajukan resep komunitas" ON public.recipes;
CREATE POLICY "Pengguna ajukan resep komunitas"
  ON public.recipes FOR INSERT
  WITH CHECK (
    (auth.uid() = author_id AND status IN ('draft', 'pending'))
    OR public.has_admin_permission('resep:buat')
  );

DROP POLICY IF EXISTS "Kurator dan pembuat kelola resep" ON public.recipes;
CREATE POLICY "Kurator dan pembuat kelola resep"
  ON public.recipes FOR UPDATE
  USING (
    (auth.uid() = author_id AND status IN ('draft', 'revision'))
    OR public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
  )
  WITH CHECK (
    (auth.uid() = author_id AND status IN ('draft', 'pending', 'revision'))
    OR public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
  );

DROP POLICY IF EXISTS "Admin hapus resep" ON public.recipes;
CREATE POLICY "Admin hapus resep"
  ON public.recipes FOR DELETE
  USING (public.has_admin_permission('resep:moderasi'));

DROP POLICY IF EXISTS "Baca bahan resep mengikuti induk" ON public.recipe_ingredients;
CREATE POLICY "Baca bahan resep mengikuti induk"
  ON public.recipe_ingredients FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_ingredients.recipe_id
        AND (r.status = 'published' OR r.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Kelola bahan resep" ON public.recipe_ingredients;
CREATE POLICY "Kelola bahan resep"
  ON public.recipe_ingredients FOR ALL
  USING (
    public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
    OR EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_ingredients.recipe_id
        AND r.author_id = auth.uid()
        AND r.status IN ('draft', 'revision')
    )
  )
  WITH CHECK (
    public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
    OR EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_ingredients.recipe_id
        AND r.author_id = auth.uid()
        AND r.status IN ('draft', 'pending', 'revision')
    )
  );

DROP POLICY IF EXISTS "Baca langkah resep mengikuti induk" ON public.recipe_steps;
CREATE POLICY "Baca langkah resep mengikuti induk"
  ON public.recipe_steps FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_steps.recipe_id
        AND (r.status = 'published' OR r.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Kelola langkah resep" ON public.recipe_steps;
CREATE POLICY "Kelola langkah resep"
  ON public.recipe_steps FOR ALL
  USING (
    public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
    OR EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_steps.recipe_id
        AND r.author_id = auth.uid()
        AND r.status IN ('draft', 'revision')
    )
  )
  WITH CHECK (
    public.has_admin_permission('resep:buat')
    OR public.has_admin_permission('resep:moderasi')
    OR EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = recipe_steps.recipe_id
        AND r.author_id = auth.uid()
        AND r.status IN ('draft', 'pending', 'revision')
    )
  );

DROP POLICY IF EXISTS "Baca riwayat moderasi" ON public.moderation_actions;
CREATE POLICY "Baca riwayat moderasi"
  ON public.moderation_actions FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.recipes r
      WHERE r.id = moderation_actions.recipe_id AND r.author_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Kurator catat keputusan moderasi" ON public.moderation_actions;
CREATE POLICY "Kurator catat keputusan moderasi"
  ON public.moderation_actions FOR INSERT
  WITH CHECK (public.has_admin_permission('resep:moderasi'));

-- [ROLLBACK 007]
-- DROP TABLE IF EXISTS public.moderation_actions;
-- DROP TABLE IF EXISTS public.recipe_steps;
-- DROP TABLE IF EXISTS public.recipe_ingredients;
-- DROP TABLE IF EXISTS public.recipes;


-- ============================================================================
-- MIGRASI 008: KONTEN EDUKASI & VIDEO EDUKASI
-- 100% selaras dengan kontrak resmi `apps/admin/docs/kontrak/konten-edukasi.md`
-- ============================================================================
DO $$
BEGIN
  CREATE TYPE public.education_content_type AS ENUM (
    'Artikel', 'Panduan', 'Infografis', 'Tabel Umur Simpan', 'Video'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.education_status AS ENUM (
    'draft', 'pending_review', 'scheduled', 'published', 'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.konten_edukasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  type public.education_content_type NOT NULL,
  category text NOT NULL,
  audience text NOT NULL DEFAULT 'Semua Segmen',
  tags text[] NOT NULL DEFAULT '{}',
  summary text NOT NULL DEFAULT '',
  body_html text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  is_highlighted boolean NOT NULL DEFAULT false,
  status public.education_status NOT NULL DEFAULT 'draft',
  scheduled_at_wib timestamptz,
  published_at timestamptz,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_konten_edukasi_updated_at ON public.konten_edukasi;
CREATE TRIGGER trg_konten_edukasi_updated_at
  BEFORE UPDATE ON public.konten_edukasi
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.video_edukasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  konten_id uuid NOT NULL UNIQUE REFERENCES public.konten_edukasi(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('upload', 'embed')),
  storage_path text,
  external_url text,
  embed_url text,
  mime_type text CHECK (mime_type IS NULL OR mime_type IN ('video/mp4', 'video/webm', 'video/quicktime')),
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR (file_size_bytes > 0 AND file_size_bytes <= 52428800)),
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  thumbnail_url text,
  vtt_subtitle_text text,
  language text NOT NULL DEFAULT 'id' CHECK (language IN ('id', 'en')),
  transcript text,
  audience text NOT NULL DEFAULT 'Umum',
  related_recipe_title text,
  related_ingredient_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.konten_edukasi_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  konten_id uuid NOT NULL REFERENCES public.konten_edukasi(id) ON DELETE CASCADE,
  status public.education_status NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_name text NOT NULL,
  note text,
  changed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.konten_edukasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_edukasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.konten_edukasi_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "User baca konten terbit" ON public.konten_edukasi;
CREATE POLICY "User baca konten terbit"
  ON public.konten_edukasi FOR SELECT
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Editor kelola konten edukasi" ON public.konten_edukasi;
CREATE POLICY "Editor kelola konten edukasi"
  ON public.konten_edukasi FOR ALL
  USING (public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "User baca video terbit" ON public.video_edukasi;
CREATE POLICY "User baca video terbit"
  ON public.video_edukasi FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.konten_edukasi k
      WHERE k.id = video_edukasi.konten_id AND k.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Editor kelola video edukasi" ON public.video_edukasi;
CREATE POLICY "Editor kelola video edukasi"
  ON public.video_edukasi FOR ALL
  USING (public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "Admin baca riwayat edukasi" ON public.konten_edukasi_history;
CREATE POLICY "Admin baca riwayat edukasi"
  ON public.konten_edukasi_history FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Editor tambah riwayat edukasi" ON public.konten_edukasi_history;
CREATE POLICY "Editor tambah riwayat edukasi"
  ON public.konten_edukasi_history FOR INSERT
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

-- [ROLLBACK 008]
-- DROP TABLE IF EXISTS public.konten_edukasi_history;
-- DROP TABLE IF EXISTS public.video_edukasi;
-- DROP TABLE IF EXISTS public.konten_edukasi;
-- DROP TYPE IF EXISTS public.education_status;
-- DROP TYPE IF EXISTS public.education_content_type;


-- ============================================================================
-- MIGRASI 009: MODUL LANJUTAN (TANTANGAN, LENCANA, NOTIFIKASI, LAPORAN, AI, NEWS)
-- Selaras dengan `TantanganItem`, `LencanaItem`, `NotifikasiTemplate`,
-- `NotificationItemData`, `LaporanPengguna`, `GuardrailRule`, & `news_cache`
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  target_kg numeric NOT NULL CHECK (target_kg > 0),
  reward_points integer NOT NULL DEFAULT 100 CHECK (reward_points >= 0),
  period_label text NOT NULL,
  starts_at timestamptz,
  ends_at timestamptz,
  status text NOT NULL DEFAULT 'terjadwal'
    CHECK (status IN ('aktif', 'terjadwal', 'selesai')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  requirement text NOT NULL,
  color text NOT NULL DEFAULT 'emerald'
    CHECK (color IN ('emerald', 'amber', 'sky', 'rose')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  awarded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS public.notification_templates (
  id text PRIMARY KEY,
  title text NOT NULL,
  subject text NOT NULL DEFAULT '',
  body text NOT NULL,
  target_audience text NOT NULL DEFAULT 'Semua Pengguna',
  channels text[] NOT NULL DEFAULT ARRAY['In-App'],
  urgency_trigger text CHECK (urgency_trigger IS NULL OR urgency_trigger IN ('segar', 'segera_olah', 'kritis')),
  schedule_label text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_admin_id uuid REFERENCES public.admin_users(user_id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  target_route text NOT NULL DEFAULT 'dashboard',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_name text NOT NULL,
  category text NOT NULL
    CHECK (category IN ('Keamanan Pangan', 'Kesalahan AI', 'Pelanggaran Usaha', 'Spam Komentar')),
  priority text NOT NULL DEFAULT 'sedang'
    CHECK (priority IN ('kritis', 'tinggi', 'sedang')),
  status text NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu', 'investigasi', 'selesai', 'ditolak')),
  title text NOT NULL,
  body text NOT NULL,
  riwayat_analisis_id uuid REFERENCES public.riwayat_analisis(id) ON DELETE SET NULL,
  expected_safety text CHECK (expected_safety IS NULL OR expected_safety IN ('aman', 'waspada', 'tidak_aman')),
  moderator_note text NOT NULL DEFAULT '',
  trail jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_guardrail_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  rule_expression text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.news_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name text NOT NULL,
  external_url text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  thumbnail_url text,
  published_at timestamptz,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '6 hours')
);

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_guardrail_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publik baca tantangan" ON public.challenges;
CREATE POLICY "Publik baca tantangan" ON public.challenges FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin kelola tantangan" ON public.challenges;
CREATE POLICY "Admin kelola tantangan" ON public.challenges FOR ALL
  USING (public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "Publik baca lencana" ON public.badges;
CREATE POLICY "Publik baca lencana" ON public.badges FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin kelola lencana" ON public.badges;
CREATE POLICY "Admin kelola lencana" ON public.badges FOR ALL
  USING (public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "Baca lencana pengguna" ON public.user_badges;
CREATE POLICY "Baca lencana pengguna" ON public.user_badges FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Admin berikan lencana" ON public.user_badges;
CREATE POLICY "Admin berikan lencana" ON public.user_badges FOR ALL
  USING (public.has_admin_permission('pengguna:ubah'))
  WITH CHECK (public.has_admin_permission('pengguna:ubah'));

DROP POLICY IF EXISTS "Admin baca templat notifikasi" ON public.notification_templates;
CREATE POLICY "Admin baca templat notifikasi" ON public.notification_templates FOR SELECT
  USING (public.is_admin());
DROP POLICY IF EXISTS "Super Admin kelola templat notifikasi" ON public.notification_templates;
CREATE POLICY "Super Admin kelola templat notifikasi" ON public.notification_templates FOR ALL
  USING (public.has_admin_permission('peran:kelola'))
  WITH CHECK (public.has_admin_permission('peran:kelola'));

DROP POLICY IF EXISTS "Admin kelola notifikasi in-app sendiri" ON public.admin_notifications;
CREATE POLICY "Admin kelola notifikasi in-app sendiri" ON public.admin_notifications FOR ALL
  USING (public.is_admin() AND (recipient_admin_id IS NULL OR recipient_admin_id = auth.uid()))
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Pelapor dan admin lihat laporan" ON public.user_reports;
CREATE POLICY "Pelapor dan admin lihat laporan" ON public.user_reports FOR SELECT
  USING (auth.uid() = reporter_id OR public.is_admin());
DROP POLICY IF EXISTS "Pengguna kirim laporan" ON public.user_reports;
CREATE POLICY "Pengguna kirim laporan" ON public.user_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id OR public.is_admin());
DROP POLICY IF EXISTS "Moderator tindak lanjuti laporan" ON public.user_reports;
CREATE POLICY "Moderator tindak lanjuti laporan" ON public.user_reports FOR UPDATE
  USING (public.has_admin_permission('resep:moderasi') OR public.has_admin_permission('mitra:verifikasi'))
  WITH CHECK (public.has_admin_permission('resep:moderasi') OR public.has_admin_permission('mitra:verifikasi'));

DROP POLICY IF EXISTS "Admin baca AI guardrails" ON public.ai_guardrail_rules;
CREATE POLICY "Admin baca AI guardrails" ON public.ai_guardrail_rules FOR SELECT
  USING (public.is_admin());
DROP POLICY IF EXISTS "Super Admin kelola AI guardrails" ON public.ai_guardrail_rules;
CREATE POLICY "Super Admin kelola AI guardrails" ON public.ai_guardrail_rules FOR ALL
  USING (public.has_admin_permission('peran:kelola'))
  WITH CHECK (public.has_admin_permission('peran:kelola'));

DROP POLICY IF EXISTS "Publik baca news cache" ON public.news_cache;
CREATE POLICY "Publik baca news cache" ON public.news_cache FOR SELECT USING (true);
DROP POLICY IF EXISTS "Editor kelola news cache" ON public.news_cache;
CREATE POLICY "Editor kelola news cache" ON public.news_cache FOR ALL
  USING (public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (public.has_admin_permission('edukasi:kelola'));

-- [ROLLBACK 009]
-- DROP TABLE IF EXISTS public.news_cache;
-- DROP TABLE IF EXISTS public.ai_guardrail_rules;
-- DROP TABLE IF EXISTS public.user_reports;
-- DROP TABLE IF EXISTS public.admin_notifications;
-- DROP TABLE IF EXISTS public.notification_templates;
-- DROP TABLE IF EXISTS public.user_badges;
-- DROP TABLE IF EXISTS public.badges;
-- DROP TABLE IF EXISTS public.challenges;


-- ============================================================================
-- MIGRASI 010: STORAGE BUCKETS & KEBIJAKAN `storage.objects` (TIER GRATIS AMAN)
-- Batas per file disesuaikan dengan Supabase Free Tier (maks 50 MB/berkas)
-- ============================================================================
-- 1. `edukasi-video` (PRIVAT, maks 50 MB, MP4/WebM/MOV — diakses via Signed URL)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'edukasi-video',
  'edukasi-video',
  false,
  52428800,
  ARRAY['video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO NOTHING;

-- 2. `dokumen-mitra` (PRIVAT, maks 10 MB, PDF/JPEG/PNG/WebP — NIB & sertifikat higiene)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'dokumen-mitra',
  'dokumen-mitra',
  false,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- 3. `publik-media` (PUBLIK, maks 5 MB, gambar WebP/JPEG/PNG & takarir VTT untuk sampul resep/edukasi/bahan/avatar)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'publik-media',
  'publik-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'text/vtt']
)
ON CONFLICT (id) DO NOTHING;

-- Kebijakan `storage.objects`
DROP POLICY IF EXISTS "Editor kelola bucket edukasi-video" ON storage.objects;
CREATE POLICY "Editor kelola bucket edukasi-video"
  ON storage.objects FOR ALL
  USING (bucket_id = 'edukasi-video' AND public.has_admin_permission('edukasi:kelola'))
  WITH CHECK (bucket_id = 'edukasi-video' AND public.has_admin_permission('edukasi:kelola'));

DROP POLICY IF EXISTS "Mitra unggah dokumen sendiri di folder user_id" ON storage.objects;
CREATE POLICY "Mitra unggah dokumen sendiri di folder user_id"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'dokumen-mitra'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Mitra dan verifikator baca dokumen-mitra" ON storage.objects;
CREATE POLICY "Mitra dan verifikator baca dokumen-mitra"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'dokumen-mitra'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_admin_permission('mitra:verifikasi')
    )
  );

DROP POLICY IF EXISTS "Publik baca aset publik-media" ON storage.objects;
CREATE POLICY "Publik baca aset publik-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'publik-media');

DROP POLICY IF EXISTS "Admin unggah ke publik-media" ON storage.objects;
CREATE POLICY "Admin unggah ke publik-media"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'publik-media'
    AND (
      public.has_admin_permission('resep:buat')
      OR public.has_admin_permission('resep:moderasi')
      OR public.has_admin_permission('edukasi:kelola')
      OR public.has_admin_permission('peta:kelola')
    )
  )
  WITH CHECK (
    bucket_id = 'publik-media'
    AND (
      public.has_admin_permission('resep:buat')
      OR public.has_admin_permission('resep:moderasi')
      OR public.has_admin_permission('edukasi:kelola')
      OR public.has_admin_permission('peta:kelola')
    )
  );

-- [ROLLBACK 010]
-- DROP POLICY IF EXISTS "Admin unggah ke publik-media" ON storage.objects;
-- DROP POLICY IF EXISTS "Publik baca aset publik-media" ON storage.objects;
-- DROP POLICY IF EXISTS "Mitra dan verifikator baca dokumen-mitra" ON storage.objects;
-- DROP POLICY IF EXISTS "Mitra unggah dokumen sendiri di folder user_id" ON storage.objects;
-- DROP POLICY IF EXISTS "Editor kelola bucket edukasi-video" ON storage.objects;
-- DELETE FROM storage.buckets WHERE id IN ('edukasi-video', 'dokumen-mitra', 'publik-media');
