-- ============================================================================
-- PERINGATAN — TINJAU SEBELUM MENJALANKAN DI SUPABASE SQL EDITOR!
-- ============================================================================
-- File       : 001_utilitas.sql
-- Proyek     : Proyek Supabase bersama (`apps/user` + `apps/admin` Sirkula)
-- Sifat      : 100% ADITIF & IDEMPOTEN (aman dijalankan ulang).
-- Larangan   : TIDAK mengubah/menghapus objek milik `apps/user`.
-- Urutan     : Jalankan PERTAMA sebelum 002_profiles_ekstensi.sql.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- [ROLLBACK 001_utilitas.sql] (Hanya jalankan di staging bila perlu membatalkan)
-- ============================================================================
-- DROP FUNCTION IF EXISTS public.set_updated_at();
