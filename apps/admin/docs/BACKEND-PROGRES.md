# Progres Integrasi Backend Supabase (`apps/admin`)

## Tahap B1 — Fondasi (Selesai · 2026-11-30)
- **Dependency ditambahkan ke `apps/admin/package.json`** (tanpa mengubah lockfile root): `@supabase/supabase-js@^2.119.2` (MIT), `@supabase/ssr@^0.12.7` (MIT), `server-only@^0.0.1` (MIT), `zod@^4.6.7` (MIT). Jalankan `npm install` di root repo bila ingin menyinkronkan `package-lock.json`.
- **Kerangka fondasi selesai**:
  - `lib/env.ts` (validasi Zod + fallback otomatis ke `demo` bila env Supabase kosong), `lib/data/index.ts` (pemilih tunggal `demo|supabase`), `lib/data/supabase/index.ts`, `lib/supabase/database.types.ts` (manual dari skema; dapat diganti hasil `supabase gen types`), `lib/supabase/client.ts` (browser, anon key saja).
  - `server/supabase/server.ts` (SSR cookie + anon key), `server/supabase/admin.ts` (`import "server-only"`, fungsi sempit tanpa ekspor klien mentah), `server/auth/guard.ts` (`requireAdmin`, `requirePermission`, `requireAal2`), `server/http.ts` (`withAdminHandler`, `parseJsonBody`, `{ok,data|error}` generik).
  - `proxy.ts` (Next.js 16: segarkan cookie & arahkan ke `/admin/masuk` hanya pada mode `supabase`, tidak mengunci mode `demo`), `eslint.config.mjs` (larangan akses service role di luar `server/**` dan import `server/**` dari klien), `next.config.ts` (CSP & header keamanan), `.env.example` (tanpa nilai; `.env*` sudah ter-gitignore).
- **File migrasi SQL untuk dijalankan di tahap ini**: Belum ada (Tahap B1 khusus fondasi kode; file migrasi `001`–`003` akan dibuat pada Tahap B2).
- **Uji manual untuk Anda**:
  1. Salin `apps/admin/.env.example` → `apps/admin/.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` dari proyek Supabase bersama (`apps/user`) — biarkan `NEXT_PUBLIC_DATA_MODE=demo` dulu.
  2. Buka `apps/admin` di browser: pastikan mode `demo`, Peta Kuliner (OpenFreeMap), Berita Kuliner (`rss2json`), dan video embed YouTube/Vimeo tetap berjalan normal di bawah header CSP baru.
- **Uji regresi `apps/user`**: Tidak ada perubahan pada `apps/user`, `packages/*`, maupun database jarak jauh; trigger `handle_new_user`, RLS, dan `/api/riwayat` tidak tersentuh.
- **Risiko & yang tidak bisa diverifikasi**: Koneksi live Supabase & penyegaran cookie sesi pada `NEXT_PUBLIC_DATA_MODE=supabase` belum diuji karena `.env.local` dan migrasi database belum diterapkan.


## Tahap B2 — Auth + MFA + RBAC (Selesai · 2026-11-30)
- **Kode selesai**:
  - `lib/auth/supabase-adapter.ts` + pemilih `lib/auth/index.ts` (login 3 langkah via server, cek `profiles.role='admin'` & `admin_users.is_active`, pendaftaran QR TOTP Supabase & challenge/verify AAL2, 10 kode pemulihan disimpan hash SHA-256+salt sekali tampil, step-up 5 menit lewat cookie `httpOnly` HMAC, cabut sesi perangkat lain `scope:'others'`, idle 30 menit).
  - `lib/rbac/use-rbac.ts` membaca peran & izin nyata dari `GET /api/admin/me` pada mode `supabase`; halaman `/admin/roles` mendukung ubah peran `admin_users` oleh Super Admin dengan step-up + audit (`GET/PATCH /api/admin/roles`).
  - Rate limiter percobaan masuk (`server/auth/rate-limit.ts`, per `email+IP` di memori; produksi serverless disarankan memakai Redis/Upstash terpusat).
- **File migrasi SQL untuk dijalankan berurutan di Supabase SQL Editor**:
  1. `apps/admin/supabase/migrations/001_utilitas.sql`
  2. `apps/admin/supabase/migrations/002_profiles_ekstensi.sql`
  3. `apps/admin/supabase/migrations/003_rbac_admin.sql`
  4. `apps/admin/supabase/migrations/003b_promosi_super_admin.sql` *(ganti placeholder `v_email` terlebih dahulu!)*
- **Tindakan wajib Anda sebelum uji live**: `apps/admin/.env.local` belum ditemukan — salin `.env.example` → `apps/admin/.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, jalankan migrasi `001`–`003b`, aktifkan TOTP di Supabase Auth Dashboard, lalu set `NEXT_PUBLIC_DATA_MODE=supabase`.
- **Uji manual untuk Anda**: (1) Akun non-admin ditolak di `/admin/masuk`; (2) Admin tanpa TOTP diminta daftar QR TOTP & simpan 10 kode pemulihan sebelum masuk Dasbor; (3) Refresh halaman mempertahankan sesi cookie; (4) Tombol `Keluar` menghapus sesi & mengarahkan ke `/admin/masuk`.
- **Checklist uji regresi `apps/user`**: (1) Daftar akun baru Rumah Tangga & UMKM di `/daftar` (`handle_new_user` sukses membuat `public.profiles`); (2) Simpan & hapus riwayat analisis di `/api/riwayat`.
- **Risiko & yang tidak bisa diverifikasi**: Rate-limiter in-memory bersifat per-instance; alur login/TOTP live terhadap proyek Supabase belum diverifikasi di sini karena `.env.local` dan migrasi SQL belum diterapkan.
