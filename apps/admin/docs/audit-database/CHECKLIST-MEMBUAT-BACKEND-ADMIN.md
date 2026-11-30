# Checklist Praktis Membangun Backend Admin (`apps/admin`) yang Kompatibel dengan `apps/user`

Panduan langkah demi langkah ini disusun berdasarkan hasil audit baca-saja pada [LAPORAN-DATABASE-USER.md](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/LAPORAN-DATABASE-USER.md) agar integrasi backend `apps/admin` berjalan aman, bertahap, dan **100% tidak merusak aplikasi `apps/user`**.

---

## Tahap 1 — Pastikan Proyek Supabase & Siapkan Lingkungan Staging
- [ ] **1.1 Konfirmasi proyek Supabase `apps/user` bersama pemilik branch `dev-melvin`:**
  - Buka **Supabase Dashboard > Project Settings > General**, catat **Reference ID** (`<ref>`).
  - Putuskan menggunakan **SATU proyek Supabase bersama** untuk produksi (`apps/user` + `apps/admin`) agar `profiles`, `riwayat_analisis`, `recipes`, dan `konten_edukasi` berbagi satu sumber kebenaran tanpa duplikasi data.
- [ ] **1.2 Siapkan lingkungan uji (*Staging*):**
  - Buat proyek Supabase gratis terpisah khusus **Staging** (atau gunakan fitur *Supabase Branching* jika pada paket berbayar).
  - Pada proyek Staging, jalankan terlebih dahulu `supabase/schema.sql` lalu `supabase/riwayat.sql` agar kondisi awalnya identik dengan `apps/user`.
- [ ] **1.3 Siapkan `.env.local` khusus `apps/admin` (JANGAN pernah di-commit):**
  - Buat `apps/admin/.env.local` berisi nama variabel berikut (ambil nilainya dari **Project Settings > API** proyek Staging lebih dulu):
    - `NEXT_PUBLIC_SUPABASE_URL`
    - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    - `SUPABASE_SERVICE_ROLE_KEY` *(HANYA dipakai di `apps/admin/server/**`, jangan pernah diberi prefiks `NEXT_PUBLIC_` dan jangan ditaruh di `apps/user/.env.local`)*.
  - Pastikan `git status` tidak menampilkan `apps/admin/.env.local` (sudah diabaikan oleh `.gitignore:34-35`).

---

## Tahap 2 — Jalankan Query Verifikasi & Rekonsiliasi Skema
- [ ] **2.1 Jalankan [QUERY-VERIFIKASI-SUPABASE.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/QUERY-VERIFIKASI-SUPABASE.sql) (Query 1 s/d 12) pada SQL Editor proyek `apps/user`:**
  - Unduh hasil tiap query dalam format **CSV** atau **JSON** (Query 10 sudah dirancang tanpa menampilkan email/PII pengguna).
- [ ] **2.2 Cocokkan hasil aktual dengan [SKEMA-USER-REKONSTRUKSI.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/SKEMA-USER-REKONSTRUKSI.sql):**
  - Pastikan tabel `public.profiles` dan `public.riwayat_analisis` memiliki kolom dan constraint yang sama.
  - Periksa hasil **Query 10**: jika `orphan_users_without_profile > 0`, lakukan *backfill* baris `public.profiles` untuk akun lama sebelum mengaktifkan fitur manajemen pengguna admin.
  - Jika ditemukan tabel/kolom tambahan yang pernah dibuat manual di cloud, catat dan sesuaikan [MIGRASI-ADMIN-USULAN.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/MIGRASI-ADMIN-USULAN.sql) sebelum lanjut ke Tahap 3.

---

## Tahap 3 — Terapkan Migrasi Admin di Staging & Uji Regresi `apps/user`
- [ ] **3.1 Jalankan [MIGRASI-ADMIN-USULAN.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/MIGRASI-ADMIN-USULAN.sql) berurutan (Migrasi `001` s/d `010`) di SQL Editor proyek Staging:**
  - `001`: Ekstensi `pgcrypto`, `pg_trgm`, fungsi trigger `set_updated_at()`.
  - `002`: Penambahan kolom opsional/default pada `public.profiles` (wilayah, telepon, status akun, UU PDP).
  - `003`: Tabel `admin_users`, `admin_role_permissions` (seed 6 peran × 19 izin), `admin_recovery_codes`, `admin_security_settings`, fungsi `is_admin()`, `is_admin_mfa_ok()`, `has_admin_permission()`, serta policy baca/ubah admin.
  - `004`: Tabel `admin_audit_logs` (append-only trigger), `partner_verifications`, `user_admin_notes`.
  - `005`–`009`: Tabel kategori bahan, bahan pangan, peralatan dapur, wilayah Kemendagri & peta kuliner, resep & moderasi, konten & video edukasi, tantangan, lencana, notifikasi, laporan, AI guardrails, dan `news_cache`.
  - `010`: Pembuatan bucket Storage (`edukasi-video`, `dokumen-mitra`, `publik-media`) dan policy `storage.objects`.
- [ ] **3.2 Uji regresi wajib terhadap `apps/user` di Staging:**
  - Daftar akun baru *Rumah Tangga* dan *Pelaku Usaha (UMKM)* lewat `/daftar` di `apps/user` -> pastikan trigger `handle_new_user()` tetap sukses membuat baris `public.profiles`.
  - Simpan dan hapus 1 riwayat analisis di `/coba-cepat` & `/dashboard/riwayat` -> pastikan `POST` & `DELETE /api/riwayat` tetap berjalan normal.
- [ ] **3.3 Generate tipe TypeScript otomatis:**
  - Setelah skema terverifikasi, generate `database.types.ts` untuk `apps/admin` (mis. `npx supabase gen types typescript --project-id <ref> --schema public > apps/admin/lib/supabase/database.types.ts`).

---

## Tahap 4 — Promosikan Super Admin Pertama & Aktifkan MFA (TOTP)
- [ ] **4.1 Buat akun admin pertama melalui Supabase Auth** (lewat Dashboard **Authentication > Users > Add user** atau registrasi biasa), lalu jalankan SQL promosi satu kali di SQL Editor:
  ```sql
  -- Ganti email di bawah dengan email akun Super Admin pertama Anda
  WITH target_user AS (
    SELECT id FROM auth.users WHERE email = 'admin-pertama@domain-anda.id' LIMIT 1
  )
  UPDATE public.profiles
  SET role = 'admin', status_akun = 'aktif'
  WHERE id = (SELECT id FROM target_user);

  INSERT INTO public.admin_users (user_id, rbac_role, unit, is_active, require_2fa)
  SELECT id, 'Super Admin', 'Operasional & Kurasi Nasional', true, true
  FROM auth.users
  WHERE email = 'admin-pertama@domain-anda.id'
  ON CONFLICT (user_id) DO UPDATE
    SET rbac_role = 'Super Admin', is_active = true, require_2fa = true;
  ```
- [ ] **4.2 Verifikasi pengaturan MFA di Supabase Dashboard:**
  - Buka **Authentication > Multi-Factor** -> pastikan **TOTP (App Authenticator)** berstatus **Enabled**.
  - Atur batas *JWT Expiry* yang wajar (mis. `3600` detik) di **Authentication > Sessions**.

---

## Tahap 5 — Verifikasi Bucket Storage & Batas Kuota
- [ ] **5.1 Periksa halaman Storage di Supabase Dashboard** setelah menjalankan Migrasi `010`:
  - `edukasi-video`: **Private**, batas `50 MB`, MIME `video/mp4, video/webm, video/quicktime`.
  - `dokumen-mitra`: **Private**, batas `10 MB`, MIME `application/pdf, image/jpeg, image/png, image/webp`.
  - `publik-media`: **Public**, batas `5 MB`, MIME `image/jpeg, image/png, image/webp, text/vtt`.
- [ ] **5.2 Uji keamanan akses bucket:**
  - Pastikan URL publik langsung ke file di `dokumen-mitra` dan `edukasi-video` ditolak (`400/403`), dan hanya bisa diakses lewat `createSignedUrl()` oleh pengguna yang memenuhi policy RLS.

---

## Tahap 6 — Ganti Adapter Demo `apps/admin` Satu per Satu (Urutan yang Disarankan)

Pasang `@supabase/supabase-js`, `@supabase/ssr`, dan `server-only` pada `apps/admin` terlebih dahulu, buat `apps/admin/lib/supabase/client.ts`, `apps/admin/server/supabase/server.ts`, `apps/admin/server/supabase/admin.ts` (berpelindung `import "server-only"`), serta `apps/admin/proxy.ts`. Setelah itu ganti adapter sesuai urutan ketergantungan berikut:

| Urutan | Adapter / Modul yang Diganti | Alasan Urutan Ini Didahulukan | Pengujian Wajib Sebelum Lanjut |
|---:|---|---|---|
| **1** | **Auth, MFA TOTP, Sesi Cookie, & RBAC Server** (`lib/auth/demo-adapter.ts`, `lib/rbac/index.ts`, `proxy.ts`) | Seluruh tabel dan Route Handler berikutnya bergantung pada `auth.uid()`, klaim `aal2`, dan `has_admin_permission()`. Menutup risiko tertinggi (`S-01`: RBAC/auth di `localStorage`). | Login akun non-admin ke `/admin/masuk` wajib ditolak (`403`); login admin tanpa verifikasi TOTP diarahkan ke langkah 2FA; setelah TOTP valid (`aal2`), sesi bertahan lewat refresh halaman dan tombol `Keluar` menghapus cookie SSR. |
| **2** | **Log Audit Immutable** (`userAuditAdapter` di `lib/users-data.ts` & `addAuditLog` di `lib/admin-store.tsx` -> `public.admin_audit_logs`) | Begitu fitur manajemen pengguna & konten aktif, setiap mutasi sudah wajib tercatat di log server yang append-only. | Lakukan 1 aksi admin -> baris baru muncul di `admin_audit_logs`; coba jalankan `UPDATE` atau `DELETE` pada baris tersebut di SQL Editor -> wajib gagal ditolak trigger `prevent_audit_log_mutation`. |
| **3** | **Wilayah Kemendagri, Kategori Bahan, & Peralatan Dapur** (`ingredientCategoriesAdapter`, `equipmentAdapter`, seed `wilayah_provinsi` & `wilayah_kabupaten`) | Merupakan tabel referensi master (induk FK) yang dibutuhkan oleh Profil Pengguna, Database Bahan, Resep, dan Peta Kuliner. | Seed 38 provinsi, 23 kategori bahan default, dan 28 peralatan dapur; uji tambah 1 kategori bahan & 1 peralatan kustom oleh `Editor Konten`, lalu pastikan `Hanya-Lihat` ditolak RLS saat mencoba menambah/menghapus. |
| **4** | **Manajemen Pengguna, Verifikasi Mitra, & UU PDP** (`managedUsersAdapter` -> `profiles` + `partner_verifications` + `user_admin_notes` + bucket `dokumen-mitra`) | Menghubungkan langsung data pengguna riil `apps/user` dengan panel verifikasi mitra & moderasi akun. Pemetaan peran wajib menerjemahkan `profiles.role` (`rumah_tangga`/`usaha`/`admin`) tanpa mengubah constraint `apps/user`. | Uji lihat daftar pengguna dengan masking email/telepon untuk peran tanpa `pengguna:lihat_kontak_penuh`; uji unggah PDF NIB ke `dokumen-mitra` & buka via Signed URL oleh `Verifikator Mitra`; uji alur anonimasi UU PDP + pencatatan di `admin_audit_logs`. |
| **5** | **Database Bahan Pangan** (`useAdminStore.ingredients` -> `public.ingredients` + `publik-media`) | Dibutuhkan sebagai referensi komoditas surplus dan faktor emisi CO₂e saat membuat/memoderasi resep serta mengaitkan video edukasi. | CRUD bahan pangan + unggah foto ke `publik-media/bahan/...`; pastikan bahan `is_active = true` dapat dibaca publik (`anon`). |
| **6** | **Resep & Moderasi Resep** (`recipes-store.ts`, `recipes-moderation-data.ts` -> `recipes`, `recipe_ingredients`, `recipe_steps`, `moderation_actions`) | Inti alur operasional kurator; juga membuka jalan bagi `apps/user` untuk membaca katalog resep dinamis (diawali seed 12 resep dari `apps/user/lib/katalog-data.ts`). | Buat draf resep baru di `/admin/resep/baru`, ajukan ke antrean `pending`, setujui menjadi `published` sebagai `Kurator Resep`, dan pastikan baris riwayat tercatat di `moderation_actions`. |
| **7** | **Konten Edukasi & Video Edukasi** (`education-content-data.ts` & `mediaAdapter` -> `konten_edukasi`, `video_edukasi`, bucket `edukasi-video`) | Menggantikan penyimpanan sementara IndexedDB browser dengan PostgreSQL + Supabase Storage sesuai kontrak `docs/kontrak/konten-edukasi.md`. | Uji simpan 1 video embed YouTube (`youtube-nocookie.com`) dan 1 unggahan MP4 `< 50 MB` ke `edukasi-video`; pastikan saat status `draft` user publik tidak dapat membaca baris/signed URL, dan saat `published` dapat diakses. |
| **8** | **Peta Kuliner 38 Provinsi & Dasbor KPI Riil** (`provincesAdapter`, `dishesAdapter`, kartu KPI & grafik di `app/page.tsx`) | Mengagregasi data nyata yang sudah masuk dari langkah 4–7 (`profiles`, `riwayat_analisis`, `recipes`, `partner_verifications`, `v_provinsi_kuliner_summary`). | Tambah olahan daerah hingga suatu provinsi memiliki `>= 3` olahan -> pastikan `v_provinsi_kuliner_summary.computed_status` otomatis berubah menjadi `'full'`; cocokkan angka KPI dasbor dengan hitungan SQL langsung. |
| **9** | **Modul Lanjutan & Layanan Email Transaksional** (`challenges`, `badges`, `notification_templates`, `user_reports`, `ai_guardrail_rules`, `news_cache`, + Resend/Postmark) | Menyelesaikan halaman bertanda `ComingSoon` (`/admin/gamification`, `/admin/notifications`, `/admin/reports`, `/admin/ai-monitoring`) serta pengiriman email undangan/reset sandi nyata. | Jalankan `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build` di seluruh workspace sebelum membuka PR ke produksi. |
