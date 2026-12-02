-- ============================================================================
-- PERINGATAN — TINJAU SEBELUM MENJALANKAN DI SUPABASE SQL EDITOR!
-- ============================================================================
-- File       : 003_rbac_admin.sql
-- Proyek     : Proyek Supabase bersama (`apps/user` + `apps/admin` Sirkula)
-- Sifat      : 100% ADITIF & IDEMPOTEN.
-- Cakupan    : Tabel `admin_users`, `admin_role_permissions` (seed 6 peran x
--              19 izin sesuai `apps/admin/lib/rbac/index.ts`, tanpa gamifikasi/
--              analitik), `admin_recovery_codes` (SHA-256 + salt, tanpa teks
--              asli), `admin_security_settings`, fungsi RLS `is_admin()`,
--              `is_admin_mfa_ok()`, `has_admin_permission(text)` (SECURITY
--              DEFINER, search_path dikunci, STABLE), serta policy aditif pada
--              `public.profiles` dan `public.riwayat_analisis`.
-- Urutan     : Jalankan KETIGA setelah 002_profiles_ekstensi.sql.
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

-- Seed 6 peran x 19 izin persis sesuai `apps/admin/lib/rbac/index.ts`
INSERT INTO public.admin_role_permissions (rbac_role, permission)
VALUES
  -- Super Admin (19 izin)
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

-- Tabel kode pemulihan 2FA: HANYA menyimpan salt + hash SHA-256 (tanpa plaintext)
CREATE TABLE IF NOT EXISTS public.admin_recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.admin_users(user_id) ON DELETE CASCADE,
  salt text NOT NULL DEFAULT '',
  code_hash text NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_recovery_codes
  ADD COLUMN IF NOT EXISTS salt text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_admin_recovery_codes_user
  ON public.admin_recovery_codes (user_id) WHERE used_at IS NULL;

-- Pengaturan keamanan global admin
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

-- Fungsi helper RLS: admin aktif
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

-- Fungsi helper RLS: admin aktif + klaim JWT AAL2 terpenuhi bila diwajibkan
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

-- Fungsi helper RLS: pemeriksaan izin granular RBAC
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
  USING (
    auth.uid() = user_id
    OR public.has_admin_permission('peran:kelola')
    OR public.has_admin_permission('pengguna:lihat')
  );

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

-- Policy ADITIF pada tabel milik `apps/user` (tanpa menyentuh policy eksisting user)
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

-- ============================================================================
-- [ROLLBACK 003_rbac_admin.sql]
-- ============================================================================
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
