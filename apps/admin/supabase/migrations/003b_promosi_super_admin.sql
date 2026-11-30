-- ============================================================================
-- PERINGATAN — GANTI PLACEHOLDER EMAIL SEBELUM MENJALANKAN DI SQL EDITOR!
-- ============================================================================
-- File       : 003b_promosi_super_admin.sql
-- Proyek     : Proyek Supabase bersama (`apps/user` + `apps/admin` Sirkula)
-- Prasyarat  :
--   1. Migrasi 001, 002, dan 003 sudah dijalankan.
--   2. Akun admin pertama sudah dibuat terlebih dahulu melalui Supabase Auth
--      (Dashboard > Authentication > Users > Add user, atau registrasi biasa).
--   3. Ganti 'GANTI_DENGAN_EMAIL_ADMIN_PERTAMA@domain.id' di bawah dengan email
--      akun Super Admin Anda yang sebenarnya.
-- ============================================================================

DO $$
DECLARE
  v_email constant text := 'GANTI_DENGAN_EMAIL_ADMIN_PERTAMA@domain.id';
  v_user_id uuid;
BEGIN
  IF v_email LIKE 'GANTI_DENGAN_%' THEN
    RAISE EXCEPTION 'Harap ganti placeholder v_email terlebih dahulu sebelum menjalankan skrip promosi ini.';
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(v_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Akun dengan email % belum ditemukan di auth.users. Buat akun terlebih dahulu di Supabase Auth.', v_email;
  END IF;

  UPDATE public.profiles
  SET role = 'admin',
      status_akun = 'aktif',
      updated_at = now()
  WHERE id = v_user_id;

  INSERT INTO public.admin_users (user_id, rbac_role, unit, is_active, require_2fa)
  VALUES (v_user_id, 'Super Admin', 'Operasional & Kurasi Nasional', true, true)
  ON CONFLICT (user_id) DO UPDATE
    SET rbac_role = 'Super Admin',
        is_active = true,
        require_2fa = true,
        updated_at = now();
END;
$$;

-- ============================================================================
-- [ROLLBACK 003b_promosi_super_admin.sql]
-- ============================================================================
-- DELETE FROM public.admin_users
-- WHERE user_id = (SELECT id FROM auth.users WHERE lower(email) = lower('GANTI_DENGAN_EMAIL_ADMIN_PERTAMA@domain.id'));
-- UPDATE public.profiles
-- SET role = 'rumah_tangga'
-- WHERE id = (SELECT id FROM auth.users WHERE lower(email) = lower('GANTI_DENGAN_EMAIL_ADMIN_PERTAMA@domain.id'));
