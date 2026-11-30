-- ============================================================================
-- PERINGATAN — TINJAU SEBELUM MENJALANKAN DI SUPABASE SQL EDITOR!
-- ============================================================================
-- File       : 002_profiles_ekstensi.sql
-- Proyek     : Proyek Supabase bersama (`apps/user` + `apps/admin` Sirkula)
-- Sifat      : 100% ADITIF & IDEMPOTEN.
-- Keamanan   : Semua kolom baru pada `public.profiles` bersifat NULLABLE atau
--              memiliki DEFAULT sehingga trigger `public.handle_new_user()` dan
--              seluruh alur `apps/user` tetap berjalan tanpa perubahan.
-- Urutan     : Jalankan KEDUA setelah 001_utilitas.sql.
-- ============================================================================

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

-- ============================================================================
-- [ROLLBACK 002_profiles_ekstensi.sql]
-- ============================================================================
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
