# Laporan Audit Database & Keamanan Aplikasi User (`apps/user`) untuk Integrasi Backend Admin (`apps/admin`)

## Ringkasan Eksekutif
Aplikasi `@zerohungry/user` menggunakan **PostgreSQL melalui Supabase** dengan SDK `@supabase/supabase-js` (`^2.119.2`) dan `@supabase/ssr` (`^0.12.7`) tanpa ORM pihak ketiga (`apps/user/package.json:13-14`). **Proyek Supabase tidak dapat dipastikan dari kode** (tingkat keyakinan skema kode **Tinggi**, keyakinan kesesuaian skema cloud aktual ** belum terverifikasi / perlu Query Verifikasi**) karena `.env.local` tidak ada di repositori, `supabase/config.toml` tidak ada, dan satu-satunya URL di kode/riwayat Git hanyalah fallback `https://placeholder.supabase.co` (`apps/user/lib/supabase/client.ts:5`). Skema SQL di repositori hanya memiliki **2 tabel** (`public.profiles`, `public.riwayat_analisis`), **1 fungsi trigger** (`public.handle_new_user`), **4 policy RLS**, serta **0 bucket Storage / 0 RPC / 0 Realtime**. Lima temuan terpenting: (1) tidak ada kebocoran kunci rahasia di riwayat Git; (2) `profiles` dan `riwayat_analisis` sudah mengaktifkan RLS ketat dan menghitung skor dampak di server; (3) sebagian besar fitur UI `apps/admin` (resep, bahan, peralatan, edukasi+video, peta kuliner, verifikasi mitra, audit log, RBAC 6 peran) **belum memiliki tabel di database user** karena katalog user masih statis di `apps/user/lib/katalog-data.ts`; (4) `apps/admin` saat ini murni berjalan di mode demo klien (`localStorage` + `IndexedDB`) tanpa dependensi Supabase (`apps/admin/package.json:16-24`); dan (5) skrip `supabase/riwayat.sql:19-21` tidak memakai `DROP POLICY IF EXISTS` serta beberapa kolom teks/status belum memiliki `CHECK` di level database.

---

## 1. Deteksi Jenis Database, SDK, & Konfigurasi (Langkah 1)

### 1.1 Hasil Pemeriksaan Dependensi Database & Klien per Workspace
Pemeriksaan dilakukan pada `package.json` root, `apps/user/package.json`, `apps/admin/package.json`, `package-lock.json`, serta `git grep` pada seluruh kode sumber (`packages/` belum ada di repositori; dibuktikan dengan `Test-Path packages` = `False` dan `docs/ARCHITECTURE.md:52`).

| Paket / Teknologi yang Diperiksa | Root (`package.json`) | `apps/user` (`@zerohungry/user`) | `apps/admin` (`@zerohungry/admin`) | `package-lock.json` | Bukti |
|---|---|---|---|---|---|
| `@supabase/supabase-js` | Tidak ada | **Ada (`^2.119.2`)** | Tidak ada | **Ada** | `apps/user/package.json:14` |
| `@supabase/ssr` | Tidak ada | **Ada (`^0.12.7`)** | Tidak ada | **Ada** | `apps/user/package.json:13` |
| `@supabase/auth-helpers-*` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `apps/user/package.json:12-20` |
| `firebase` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `prisma` / `@prisma/client` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `drizzle-orm` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `knex` / `typeorm` / `sequelize` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `mongoose` / `mongodb` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `pg` / `postgres` / `mysql2` / `better-sqlite3` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `@libsql/client` / `@vercel/postgres` / `@neondatabase/serverless` / `@planetscale/*` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `convex` / `appwrite` / `pocketbase` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `axios` | Tidak ada | Tidak ada | Tidak ada | Tidak ada | `package-lock.json` |
| `fetch` ke API eksternal | Tidak ada | **Google Gemini REST API (`generativelanguage.googleapis.com`)** | OpenFreeMap tiles + JSON wilayah statis lokal | Native Node/Web `fetch` | `apps/user/server/ai/gemini.ts:60,89`; `apps/admin/lib/data/wilayah/index.ts:85` |

### 1.2 Ringkasan Arsitektur Akses Data & Konfigurasi

| Komponen | Teknologi / Status | File Bukti |
|---|---|---|
| Database Utama | **PostgreSQL (Supabase)** tanpa ORM (query builder PostgREST via `@supabase/supabase-js`) | `apps/user/package.json:13-14`, `supabase/schema.sql:1-45`, `supabase/riwayat.sql:1-22` |
| Inisialisasi Klien Browser (`apps/user`) | `createBrowserClient` dari `@supabase/ssr` (dipakai untuk `signInWithPassword`, `signUp`, `signOut`) | `apps/user/lib/supabase/client.ts:1-10` |
| Inisialisasi Klien Server (`apps/user`) | `createServerClient` dari `@supabase/ssr` dengan Next.js `cookies()` | `apps/user/server/supabase/server.ts:1-27` |
| Middleware / Proxy Sesi SSR (`apps/user`) | `createServerClient` pada Next.js 16 `proxy.ts` (`supabase.auth.getUser()` + proteksi `/dashboard`) | `apps/user/proxy.ts:1-86` |
| Lapisan Baca Server (`apps/user`) | Server Components memanggil service `getCurrentUserProfile()`, `getRiwayat()`, `getRiwayatById()`, `getRingkasan()` | `apps/user/server/services/auth.ts:12-72`, `apps/user/server/services/riwayat.ts:22-246` |
| Lapisan Tulis Server (`apps/user`) | Next.js Route Handler `POST` & `DELETE /api/riwayat` (validasi Zod + `hitungSkor` di server); **tidak ada Server Actions (`"use server"`)** | `apps/user/app/api/riwayat/route.ts:14-160` |
| Lapisan AI Eksternal (`apps/user`) | Route Handlers `/api/analisis`, `/api/analisis-multi`, `/api/chef` ke Google Gemini (`v1beta/models/*:generateContent`) dengan fallback deterministik lokal | `apps/user/server/ai/gemini.ts:60-89`, `apps/user/server/ai/fallback.ts` |
| Lapisan Data `apps/admin` Saat Ini | **Mode Demo Klien murni**: `localStorage` (`createLocalStorageAdapter`) + `IndexedDB` (`mediaAdapter` untuk blob video); folder `apps/admin/server/` sengaja dihapus sementara pada commit `31cc0c4` | `apps/admin/lib/data/local-adapter.ts:11-36`, `apps/admin/lib/data/media.ts:134-185`, `apps/admin/docs/BACKEND-DITUNDA.md:1-19` |
| Folder Konfigurasi `supabase/` | Hanya berisi 2 file SQL lepas (`supabase/schema.sql`, `supabase/riwayat.sql`). **Tidak ada** `supabase/config.toml`, `supabase/migrations/`, `supabase/seed.sql`, maupun `supabase/functions/` | `supabase/schema.sql`, `supabase/riwayat.sql` |
| Konfigurasi Monorepo & Env | `turbo.json` mendeklarasikan `globalEnv` & `globalPassThroughEnv`; `.env.example` tersedia di root; tidak ada `.env.local` di workspace | `turbo.json:3-13`, `.env.example:1-11`, `docs/ENVIRONMENT.md:1-34` |
| Konfigurasi Next.js | Turbopack CSS loader di `apps/user` & `apps/admin`; redirect 308 konsolidasi rute di `apps/admin/next.config.ts` | `apps/user/next.config.ts:1-15`, `apps/admin/next.config.ts:1-44` |

---

## 2. Identifikasi Akun / Proyek Supabase & Audit Lingkungan (Langkah 2)

### 2.1 Daftar Variabel Lingkungan di Seluruh Repositori (Tanpa Nilai Rahasia)

| Nama Variabel | Sifat | Ada di `.env.example`? | Ada di `turbo.json`? | Lokasi Pemakaian di Kode / Dokumen |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Publik (`NEXT_PUBLIC_`) | Ya (`<EMPTY>`, baris 10) | Ya (`globalEnv`, baris 4) | `apps/user/lib/supabase/config.ts:2`, `apps/user/lib/supabase/client.ts:5`, `apps/user/server/supabase/server.ts:7`, `apps/user/proxy.ts:24` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publik (`NEXT_PUBLIC_`, dibatasi RLS) | Ya (`<EMPTY>`, baris 11) | Ya (`globalEnv`, baris 5) | `apps/user/lib/supabase/config.ts:3`, `apps/user/lib/supabase/client.ts:7`, `apps/user/server/supabase/server.ts:9`, `apps/user/proxy.ts:25` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Sangat Rahasia (Server-Only)** | **Tidak** | Ya (`globalPassThroughEnv`, baris 12) | **0 pemakaian aktif di kode**; hanya dideklarasikan untuk rencana `apps/admin` di `turbo.json:12`, `docs/ENVIRONMENT.md:17`, `docs/DATABASE.md:76-78` |
| `GEMINI_API_KEY` | Rahasia (Server-Only) | Ya (placeholder `ISI_API_KEY_...`, baris 2) | Ya (`globalPassThroughEnv`, baris 8) | `apps/user/server/ai/gemini.ts:18`, `apps/user/app/api/analisis/route.ts:59`, `apps/user/app/api/analisis-multi/route.ts:87`, `apps/user/app/api/chef/route.ts:130`, `scripts/test-gemini.ts:9`, `scripts/verify-chef.ts:86-108` |
| `GEMINI_MODEL` | Konfigurasi Server | Ya (baris 4) | Ya (`globalPassThroughEnv`, baris 9) | `apps/user/server/ai/gemini.ts:26` |
| `GEMINI_MODELS` | Konfigurasi Server | Ya (baris 6) | Ya (`globalPassThroughEnv`, baris 10) | `apps/user/server/ai/gemini.ts:25` |
| `FORCE_FALLBACK` | Konfigurasi Server | Ya (baris 8) | Ya (`globalPassThroughEnv`, baris 11) | `apps/user/app/api/analisis/route.ts:60`, `apps/user/app/api/analisis-multi/route.ts:88`, `apps/user/app/api/chef/route.ts:131` |
| `ADMIN_URL` | Konfigurasi Skrip Uji Lokal | Tidak | Tidak | `apps/admin/scripts/audit-overflow.ts:5`, `apps/admin/scripts/visual-verify.ts:5` |
| `DATABASE_URL` / `DIRECT_URL` | Rahasia (Koneksi TCP Postgres) | Tidak | Tidak | **Tidak digunakan** di mana pun dalam repositori (akses murni via HTTPS REST/Auth Supabase) |

### 2.2 Identifikasi Reference ID Proyek Supabase
- **Status:** **Proyek Supabase tidak dapat dipastikan dari kode** (**TIDAK TERVERIFIKASI**).
- **Bukti Pemeriksaan:**
  1. Satu-satunya file `.env*` di seluruh pohon direktori kerja adalah `.env.example`, di mana `NEXT_PUBLIC_SUPABASE_URL=` kosong (`.env.example:10`). Tidak ditemukan `.env` maupun `.env.local` di root, `apps/user/`, atau `apps/admin/`.
  2. Pencarian seluruh riwayat Git (`git grep -h "supabase\.co" $(git rev-list --all)`) hanya mengembalikan satu nilai host: `https://placeholder.supabase.co` (nilai fallback pada `apps/user/lib/supabase/client.ts:5` dan `apps/user/server/supabase/server.ts:7`).
  3. Folder `supabase/config.toml` dan `.supabase/` tidak ada (`Test-Path supabase/config.toml` = `False`).
  4. CLI `supabase` belum terpasang di mesin ini (`Get-Command supabase` = kosong), serta koneksi langsung TCP (`5432` direct maupun `6543` Supavisor pooler) dan region AWS/GCP tidak tercantum di repositori.
- **Cara Memverifikasi Sendiri:**
  1. Masuk ke [Supabase Dashboard](https://supabase.com/dashboard) akun pemilik proyek `apps/user` (atau tanyakan ke pemilik branch `dev-melvin` sesuai `docs/WORKFLOW.md:7`), buka **Project Settings > General > Reference ID** (kode 20 karakter alfabet kecil, sekaligus subdomain `https://<ref>.supabase.co`).
  2. Untuk mengetahui region proyek, buka **Project Settings > Database > Connection string** (terlihat host seperti `aws-0-ap-southeast-1.pooler.supabase.com`).

### 2.3 Indikasi Satu Proyek Bersama vs Banyak Proyek
- Seluruh bukti arsitektur monorepo merancang **SATU proyek Supabase dipakai bersama** oleh `apps/user` dan `apps/admin` (dengan pemisahan proyek/branch terpisah khusus untuk lingkungan *staging* vs *production*):
  - `turbo.json:3-6` menetapkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` di `globalEnv` untuk seluruh workspace.
  - `docs/DATABASE.md:19,59-65` sudah menyiapkan nilai `'admin'` di `CHECK (role IN ('rumah_tangga','usaha','admin'))` pada tabel `public.profiles` dan memetakan pemakaian bersama tabel `profiles` serta `riwayat_analisis` antara `apps/user` dan `apps/admin`.
  - `apps/admin/docs/kontrak/konten-edukasi.md:78-115` merancang tabel `public.konten_edukasi` dan `public.video_edukasi` yang dikelola `apps/admin` dan dibaca langsung oleh `apps/user` melalui RLS.

### 2.4 Pemeriksaan Keamanan Kunci & Riwayat Git
- **Pemakaian `service_role` di klien:** **Aman (Tidak ada).** `SUPABASE_SERVICE_ROLE_KEY` tidak pernah direferensikan di `apps/user` maupun dengan prefiks `NEXT_PUBLIC_`.
- **Rahasia ter-commit di Git history:** **Aman (0 temuan).** Pemindaian `git log --all -G` untuk pola JWT Supabase, kunci `sb_secret_` / `sbp_`, URL koneksi Postgres berkredensial, kunci Google `AIza...`, serta riwayat perubahan `.env*` menunjukkan hanya `.env.example` yang pernah di-commit (`eaaeec9`, `3e94eca`, `c6deae6`, `8b67269`) tanpa nilai rahasia.
- **Perlindungan `.gitignore`:** Root `.gitignore:34-36` sudah mengabaikan `.env*.local` dan `.env*` (kecuali `!.env.example`) yang berlaku rekursif untuk seluruh sub-workspace (`apps/user` dan `apps/admin`).

---

## 3. Rekonstruksi Skema SQL Lengkap (Langkah 3)

### 3.1 Ketersediaan Sumber Skema (Diurutkan dari Paling Tepercaya)
1. **File SQL di `supabase/`:** Tersedia 2 file SQL: `supabase/schema.sql` (commit `3e94eca`, 2026-11-20) dan `supabase/riwayat.sql` (commit `3ddd920`, 2026-11-22). Tidak ada subfolder `supabase/migrations/` bernomor timestamp dan tidak ada `supabase/seed.sql`.
2. **Dokumentasi Skema & Kontrak di Repo:** `docs/DATABASE.md:1-99` (mendokumentasikan `profiles` & `riwayat_analisis`) dan `apps/admin/docs/kontrak/konten-edukasi.md:9-103` (kontrak rancangan tabel edukasi yang **belum** dimasukkan ke `supabase/`).
3. **Tipe Hasil Generate (`database.types.ts`):** **Tidak tersedia** di repositori; tipe ditulis manual di `apps/user/lib/auth-client.ts:1-10` dan `apps/user/lib/riwayat-types.ts:3-18`.
4. **Pemakaian Langsung di Kode `apps/user`:** Hanya mengakses `.from("profiles")`, `.from("riwayat_analisis")`, dan `.auth.*` (`getUser`, `signInWithPassword`, `signUp`, `signOut`).

### 3.2 Daftar Tabel Teridentifikasi

| Schema & Nama Tabel | Status di Kode `apps/user` | Tujuan Fungsional | File Bukti |
|---|---|---|---|
| `auth.users` | Aktif dipakai (bawaan Supabase Auth) | Menyimpan kredensial autentikasi email/sandi dan `raw_user_meta_data` saat registrasi | `supabase/schema.sql:2,40-42`, `apps/user/components/features/auth/AuthCard.tsx:104,171` |
| `public.profiles` | **Aktif dipakai** | Menyimpan profil pengguna 1:1 dengan `auth.users` (`nama`, `role`, `tipe_usaha`, `nama_usaha`) | `supabase/schema.sql:1-8`, `apps/user/server/services/auth.ts:29-33` |
| `public.riwayat_analisis` | **Aktif dipakai** | Menyimpan riwayat analisis kelayakan bahan pangan, JSONB hasil rekomendasi AI/fallback, dan skor dampak (`kg`, `rupiah`, `porsi`) | `supabase/riwayat.sql:1-16`, `apps/user/app/api/riwayat/route.ts:68-85,138-142`, `apps/user/server/services/riwayat.ts:40-44,89-94,167-170` |
| `storage.objects` / `storage.buckets` | **Tidak dipakai** di `apps/user` | Belum ada unggahan file pengguna; seluruh gambar katalog memakai file statis `apps/user/public/images/**` | Pencarian `.storage` = 0 hasil di `apps/user`; `apps/user/lib/katalog-data.ts:55` |

### 3.3 Rekonstruksi Detail per Tabel dengan Label Sumber
*(DDL siap baca lengkap juga tersedia di [SKEMA-USER-REKONSTRUKSI.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/SKEMA-USER-REKONSTRUKSI.sql)).*

#### A. Tabel `public.profiles`
| Elemen | Definisi | Label Sumber & Catatan |
|---|---|---|
| `id` | `uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | `[DARI MIGRASI]` `supabase/schema.sql:2` |
| `nama` | `text NOT NULL` | `[DARI MIGRASI]` `supabase/schema.sql:3`; `[INFERENSI DARI KODE - perlu dikonfirmasi]` UI membatasi 2–60 karakter (`AuthCard.tsx:130`), belum ada `CHECK` panjang di SQL |
| `role` | `text NOT NULL DEFAULT 'rumah_tangga' CHECK (role IN ('rumah_tangga','usaha','admin'))` | `[DARI MIGRASI]` `supabase/schema.sql:4`; `[DARI TIPE TS]` `RolePengguna` (`apps/user/lib/auth-client.ts:1`) |
| `tipe_usaha` | `text NULL CHECK (tipe_usaha IN ('UMKM','Petani'))` | `[DARI MIGRASI]` `supabase/schema.sql:5`; `[DARI TIPE TS]` `TipeUsaha` (`apps/user/lib/auth-client.ts:2`) |
| `nama_usaha` | `text NULL` | `[DARI MIGRASI]` `supabase/schema.sql:6`; `[INFERENSI DARI KODE - perlu dikonfirmasi]` UI membatasi 2–80 karakter saat `role='usaha'` (`AuthCard.tsx:146-150`) |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | `[DARI MIGRASI]` `supabase/schema.sql:7` (catatan: kolom ini tidak diambil oleh `select("id, nama, role, tipe_usaha, nama_usaha")` di `auth.ts:31`) |
| Indeks tambahan | Tidak ada (hanya indeks PK `profiles_pkey` pada `id`) | `[DARI MIGRASI]` `supabase/schema.sql:1-8` |

#### B. Tabel `public.riwayat_analisis`
| Elemen | Definisi | Label Sumber & Catatan |
|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | `[DARI MIGRASI]` `supabase/riwayat.sql:2` |
| `user_id` | `uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | `[DARI MIGRASI]` `supabase/riwayat.sql:3` (catatan: merujuk ke `auth.users(id)`, bukan `public.profiles(id)`) |
| `nama_bahan` | `text NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:4`; `[DARI TIPE TS]` Zod `min(2).max(80)` (`schemas.ts:8`); dipakai filter `.ilike("nama_bahan", "%...%")` (`riwayat.ts:55`) |
| `jumlah` | `numeric NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:5`; `[DARI TIPE TS]` Zod `.positive()` (`schemas.ts:11`) |
| `satuan` | `text NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:6`; `[INFERENSI DARI KODE - perlu dikonfirmasi]` API hanya mengirim `'kg' \| 'gram' \| 'buah' \| 'porsi' \| 'liter' \| 'ikat'` (`schemas.ts:14`) |
| `kondisi` | `text NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:7`; `[DARI TIPE TS]` Zod `min(3).max(300)` (`schemas.ts:17`) |
| `kategori` | `text NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:8`; `[INFERENSI DARI KODE - perlu dikonfirmasi]` API hanya mengirim `'sayur' \| 'buah' \| 'protein_hewani' \| 'protein_nabati' \| 'karbohidrat' \| 'bumbu' \| 'lainnya'` (`schemas.ts:53-61`) |
| `keamanan` | `text NOT NULL CHECK (keamanan IN ('aman','waspada','tidak_aman'))` | `[DARI MIGRASI]` `supabase/riwayat.sql:9`; `[DARI TIPE TS]` `riwayat-types.ts:11` |
| `hasil` | `jsonb NOT NULL` | `[DARI MIGRASI]` `supabase/riwayat.sql:10`; `[DARI TIPE TS]` objek `HasilAnalisis` (`schemas.ts:49-121`: `bahan`, `keamanan`, `umur_simpan`, `pengawetan[]`, `ide_olahan[]`, `estimasi_dampak`) |
| `kg_diselamatkan` | `numeric NOT NULL DEFAULT 0` | `[DARI MIGRASI]` `supabase/riwayat.sql:11`; dihitung di server oleh `hitungSkor()` (`app/api/riwayat/route.ts:60-66`) |
| `rupiah_dihemat` | `numeric NOT NULL DEFAULT 0` | `[DARI MIGRASI]` `supabase/riwayat.sql:12`; dihitung di server (`skor.ts:98`) |
| `porsi` | `numeric NOT NULL DEFAULT 0` | `[DARI MIGRASI]` `supabase/riwayat.sql:13`; dihitung di server (`skor.ts:99`) |
| `source` | `text NOT NULL DEFAULT 'fallback'` | `[DARI MIGRASI]` `supabase/riwayat.sql:14`; `[INFERENSI DARI KODE - perlu dikonfirmasi]` API membatasi `'live' \| 'fallback'` (`app/api/riwayat/route.ts:11`), belum ada `CHECK` di SQL |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | `[DARI MIGRASI]` `supabase/riwayat.sql:15` |
| Indeks | `riwayat_user_waktu ON (user_id, created_at DESC)` | `[DARI MIGRASI]` `supabase/riwayat.sql:17` |

### 3.4 Fungsi, Trigger, View, Edge Function, & Job Terjadwal
- **Fungsi & Trigger Aktif:**
  - `public.handle_new_user()` (`RETURNS trigger`, `LANGUAGE plpgsql`, `SECURITY DEFINER SET search_path = public`) dipasang pada trigger `on_auth_user_created` (`AFTER INSERT ON auth.users FOR EACH ROW`, `supabase/schema.sql:18-42`). Fungsi ini menyalin `nama`, memaksa `role` hanya `'usaha'` atau `'rumah_tangga'` (menolak eskalasi `'admin'` dari metadata registrasi), serta memvalidasi `tipe_usaha IN ('UMKM','Petani')`.
- **Fungsi Draft (Belum Aktif di `supabase/`):** `public.is_admin()` tertulis sebagai draft usulan di `docs/DATABASE.md:83-94`, tetapi belum ada di `supabase/*.sql` (**TIDAK TERVERIFIKASI** apakah sudah dijalankan manual di SQL Editor proyek cloud).
- **RPC, View, Materialized View, Edge Function, `pg_cron`, Webhook:** **0 (Tidak ada)** di kode maupun folder `supabase/`.

### 3.5 Diagram Relasi Entitas (ERD Skema User Saat Ini)

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        text email
        jsonb raw_user_meta_data
        timestamptz email_confirmed_at
        timestamptz created_at
    }

    PUBLIC_PROFILES {
        uuid id PK, FK
        text nama
        text role "rumah_tangga | usaha | admin"
        text tipe_usaha "UMKM | Petani | null"
        text nama_usaha
        timestamptz created_at
    }

    PUBLIC_RIWAYAT_ANALISIS {
        uuid id PK
        uuid user_id FK
        text nama_bahan
        numeric jumlah
        text satuan
        text kondisi
        text kategori
        text keamanan "aman | waspada | tidak_aman"
        jsonb hasil
        numeric kg_diselamatkan
        numeric rupiah_dihemat
        numeric porsi
        text source "live | fallback"
        timestamptz created_at
    }

    AUTH_USERS ||--|| PUBLIC_PROFILES : "id (ON DELETE CASCADE + trigger handle_new_user)"
    AUTH_USERS ||--o{ PUBLIC_RIWAYAT_ANALISIS : "user_id (ON DELETE CASCADE)"
```

### 3.6 Data Referensi / Konstanta Penting di Kode `apps/user`
Karena tidak ada `seed.sql`, data referensi `apps/user` didefinisikan secara statis di kode TypeScript dan wajib dijaga keselarasan nilainya oleh `apps/admin`:
1. **Kategori Pangan & Harga Acuan (`apps/user/server/services/skor.ts:9-16, 59-67`):** `sayur` (Rp15.000/kg), `buah` (Rp20.000/kg), `protein_hewani` (Rp60.000/kg), `protein_nabati` (Rp20.000/kg), `karbohidrat` (Rp12.000/kg), `bumbu` (Rp40.000/kg), `lainnya` (Rp15.000/kg).
2. **Satuan & Faktor Konversi ke Kg (`apps/user/server/services/skor.ts:37-44`):** `kg` (`1`), `gram` (`0.001`), `liter` (`1`), `porsi` (`0.25`), `buah` (`0.2`), `ikat` (`0.3`).
3. **Alat Masak (`apps/user/lib/schemas.ts:25-33`):** `kompor`, `oven`, `air_fryer`, `blender`, `kukusan`, `freezer`, `tanpa_alat`.
4. **Katalog Olahan Publik (`apps/user/lib/katalog-data.ts:29-359`):** 12 resep olahan statis pada 4 kategori filter (`pisang`, `nasi`, `tempe`, `singkong`).

---

## 4. Autentikasi, Peran, RLS, Storage, & Realtime (Langkah 4)

### 4.1 Autentikasi (`apps/user`)
- **Penyedia Login:** Hanya **Email + Kata Sandi** (`supabase.auth.signInWithPassword` di `AuthCard.tsx:104` dan `supabase.auth.signUp` di `AuthCard.tsx:171`). Tidak ada OAuth (Google/GitHub), Magic Link/OTP, atau tombol lupa kata sandi di UI `apps/user`.
- **Manajemen Sesi & Cookie:** Menggunakan `@supabase/ssr` berbasis cookie SSR yang di-refresh pada setiap request melalui `supabase.auth.getUser()` di `apps/user/proxy.ts:47-57`. Sanitasi redirect `sanitizeNext()` di `apps/user/lib/auth-client.ts:16-26` mencegah kerentanan *Open Redirect*.
- **Konfirmasi Email & MFA di User:** Kode menangani kedua kondisi konfirmasi email (`if (data.session)` langsung masuk vs `else if (data.user)` menampilkan pesan *"Cek email kamu untuk konfirmasi"*, `AuthCard.tsx:190-197`) dan menerjemahkan error `"email not confirmed"` (`auth-client.ts:74-76`). Status aktual pengaturan *Confirm email* dan template email di Supabase Dashboard **TIDAK TERVERIFIKASI** dari kode. MFA tidak digunakan di `apps/user`.
- **Pembuatan & Fallback Profil:** Profil dibuat otomatis oleh trigger `on_auth_user_created` -> `public.handle_new_user()`. Selain itu, `getCurrentUserProfile()` (`apps/user/server/services/auth.ts:47-67`) memiliki fallback aman ke `user.user_metadata` jika baris `public.profiles` belum ada, dan hanya mengizinkan `rumah_tangga` atau `usaha` dari fallback metadata.

### 4.2 Pemodelan Peran Saat Ini vs Kebutuhan Admin
- Di `apps/user`, peran disimpan pada kolom tunggal `public.profiles.role` (`'rumah_tangga' | 'usaha' | 'admin'`, `supabase/schema.sql:4`). Konsep `'admin'` **sudah disiapkan** di skema SQL dan diizinkan mengakses menu Kalkulator pada `DashboardLayoutClient.tsx:93`, namun penetapannya masih manual via SQL (`supabase/schema.sql:44-45`) dan **belum memiliki granularitas RBAC**.
- Di `apps/admin`, terdapat **6 peran RBAC** dengan **19 izin granular** (`Super Admin`, `Kurator Resep`, `Verifikator Mitra`, `Editor Konten`, `Analis`, `Hanya-Lihat` pada `apps/admin/lib/rbac/index.ts:7-34`). Oleh karena itu, `public.profiles.role = 'admin'` sebaiknya dipertahankan sebagai penanda gerbang utama, lalu dilengkapi tabel khusus `public.admin_users` + `public.admin_role_permissions` (lihat Bagian 5 & `MIGRASI-ADMIN-USULAN.sql`).

### 4.3 Matriks Row Level Security (RLS) Saat Ini

| Tabel | RLS Aktif? | Nama Policy | Perintah | Peran Target | Ekspresi `USING` | Ekspresi `WITH CHECK` | Penilaian Keamanan |
|---|---|---|---|---|---|---|---|
| `public.profiles` | **Ya** (`schema.sql:10`) | `"Baca profil sendiri"` | `SELECT` | `PUBLIC` (efektif `authenticated` karena `auth.uid()`) | `auth.uid() = id` | — | **Ketat & Aman.** Sengaja tanpa policy `INSERT`/`UPDATE`/`DELETE` sehingga user tidak dapat menaikkan `role` menjadi `'admin'`. |
| `public.riwayat_analisis` | **Ya** (`riwayat.sql:18`) | `"riwayat_select_own"` | `SELECT` | `PUBLIC` | `auth.uid() = user_id` | — | **Ketat & Aman.** User hanya membaca riwayat miliknya. |
| `public.riwayat_analisis` | **Ya** | `"riwayat_insert_own"` | `INSERT` | `PUBLIC` | — | `auth.uid() = user_id` | **Aman dengan catatan:** user yang memanggil PostgREST langsung menggunakan anon key + JWT miliknya secara teknis dapat meng-insert angka `kg_diselamatkan` kustom jika melewati `/api/riwayat` (lihat Temuan Keamanan S-03). |
| `public.riwayat_analisis` | **Ya** | `"riwayat_delete_own"` | `DELETE` | `PUBLIC` | `auth.uid() = user_id` | — | **Aman.** Sengaja tanpa policy `UPDATE` agar riwayat yang sudah disimpan tidak diubah. |

### 4.4 Storage & Realtime Saat Ini
- **Storage:** **0 bucket** di `supabase/*.sql` dan **0 pemanggilan** `supabase.storage` di `apps/user`. Di `apps/admin`, kontrak `apps/admin/docs/kontrak/konten-edukasi.md:58-66` telah merancang bucket privat `edukasi-video` (batas 50 MB, MIME `video/mp4`, `video/webm`, `video/quicktime`).
- **Realtime:** **0 publikasi** di `supabase/*.sql` dan **0 pemanggilan** `.channel()` di `apps/user` maupun `apps/admin`.

---

## 5. Pemetaan Fitur Admin ke Skema Database & Arsitektur (Langkah 5)

### 5.1 Tabel Pemetaan Seluruh Fitur / Adapter `apps/admin` ke Database

| Fitur / Modul Admin & Adapter Saat Ini | Tabel User yang Sudah Ada & Cocok | Kolom Kurang pada Tabel User (Aditif) | Tabel Baru yang Diperlukan (`MIGRASI-ADMIN-USULAN.sql`) | Relasi FK (Tanpa Duplikasi Data) |
|---|---|---|---|---|
| **1. Manajemen Pengguna & Profil Pengguna** (`managedUsersAdapter` di `lib/users-data.ts`) | `auth.users` (email, status konfirmasi, MFA) + `public.profiles` (`id`, `nama`, `role`, `tipe_usaha`, `nama_usaha`, `created_at`) | Tambah opsional di `public.profiles`: `display_name`, `telepon`, `avatar_url`, `bio`, `tanggal_lahir`, `jenis_kelamin`, `province_code`, `regency_code`, `district_code`, `wilayah_label`, `alamat_lengkap`, `status_akun`, `wajib_ganti_sandi`, `pdp_status`, `pdp_requested_at`, `anonymized_at`, `last_active_at`, `updated_at` | `public.user_admin_notes` (catatan internal admin per user) | `profiles.id -> auth.users(id)`; `user_admin_notes.user_id -> profiles(id)` |
| **2. Verifikasi Mitra Usaha (`UMKM` / `Petani`)** (`managedUsersAdapter` & `AdminUser` di `lib/types.ts`) | `public.profiles` (`role = 'usaha'`, `tipe_usaha`, `nama_usaha`) | — | `public.partner_verifications` (NIB, nomor sertifikat higiene, PIC, kapasitas, potensi kg/hari, `dokumen_storage_path`, status verifikasi, verifikator) | `partner_verifications.user_id UNIQUE -> profiles(id)` |
| **3. Peran Admin, Matriks Izin RBAC, & Profil/Preferensi Admin** (`lib/rbac/index.ts`, `useAdminStore.profile/preferences`) | `public.profiles` (`role = 'admin'`) | — | `public.admin_users` (6 peran RBAC, `unit`, `timezone`, `preferences` JSONB, `require_2fa`), `public.admin_role_permissions` (seed 6 peran × 19 izin), `public.admin_security_settings`, `public.admin_recovery_codes` | `admin_users.user_id -> profiles(id)`; `admin_recovery_codes.user_id -> admin_users(user_id)` |
| **4. Log Audit Immutable** (`userAuditAdapter` di `lib/users-data.ts` & `auditLogs` di `lib/admin-store.tsx`) | **Belum ada** | — | `public.admin_audit_logs` dengan trigger `BEFORE UPDATE OR DELETE` yang menolak mutasi (append-only) | `admin_audit_logs.actor_id -> auth.users(id) ON DELETE SET NULL` |
| **5. Katalog Resep, Buat Resep Baru, & Moderasi Resep** (`recipes-store.ts`, `recipe-create-utils.ts`, `recipes-moderation-data.ts`) | **Belum ada di DB** (di `apps/user` masih hardcoded 12 item pada `lib/katalog-data.ts`) | — | `public.recipes`, `public.recipe_ingredients`, `public.recipe_steps`, `public.moderation_actions` | `recipes.author_id -> profiles(id)`; `recipes.origin_province_code -> wilayah_provinsi(code)`; `recipe_ingredients.recipe_id -> recipes(id)` |
| **6. Database Bahan Pangan & Kategori Bahan** (`useAdminStore.ingredients`, `ingredientCategoriesAdapter`) | **Belum ada di DB** (di `apps/user` hanya konstanta kategori/harga di `skor.ts` & `fallback-data.ts`) | — | `public.ingredient_categories` (menyimpan `user_kategori_key` agar kompatibel dengan 7 kategori `apps/user`), `public.ingredients` | `ingredients.category_id -> ingredient_categories(id)` |
| **7. Peralatan Dapur** (`equipmentAdapter` di `lib/kitchen-equipment.ts`) | **Belum ada di DB** (di `apps/user` hanya enum 7 alat di `schemas.ts:25-33`) | — | `public.kitchen_equipment` (menyimpan `user_alat_key` opsional untuk pemetaan ke AI prompt `apps/user`) | Mandiri (direferensikan oleh `recipes`) |
| **8. Konten Edukasi & Video Edukasi** (`education-content-data.ts`, `mediaAdapter` di `lib/data/media.ts`) | **Belum ada di DB** (kontrak sudah disepakati di `docs/kontrak/konten-edukasi.md`) | — | `public.konten_edukasi`, `public.video_edukasi`, `public.konten_edukasi_history` + bucket privat `edukasi-video` | `video_edukasi.konten_id -> konten_edukasi(id) ON DELETE CASCADE` |
| **9. Wilayah Kemendagri & Peta Kuliner 38 Provinsi** (`provincesAdapter`, `dishesAdapter`, `lib/data/wilayah`) | **Belum ada di DB** | — | `public.wilayah_provinsi`, `public.wilayah_kabupaten`, `public.culinary_dishes` + view `public.v_provinsi_kuliner_summary` (hitung otomatis `full`/`partial`/`empty`) | `wilayah_kabupaten.province_code -> wilayah_provinsi(code)`; `culinary_dishes.province_code -> wilayah_provinsi(code)` |
| **10. Dasbor KPI & Analitik Dampak Pangan** (`INITIAL_STAT_CARDS`, `USER_GROWTH_SERIES`) | `public.profiles` + `public.riwayat_analisis` (`kg_diselamatkan`, `rupiah_dihemat`, `porsi`, `created_at`) | Policy `SELECT` admin pada `profiles` & `riwayat_analisis` | View / query agregat server dari `profiles`, `riwayat_analisis`, `recipes`, dan `partner_verifications` | Membaca langsung tabel transaksi user tanpa menduplikasi data |
| **11. Notifikasi In-App & Templat Email/Siaran** (`USER_NOTIFICATION_TEMPLATES`, `notifications` di `admin-store.tsx`) | **Belum ada di DB** | — | `public.notification_templates`, `public.admin_notifications` | `admin_notifications.recipient_admin_id -> admin_users(user_id)` |
| **12. Tantangan, Lencana, Laporan Pengguna, AI Guardrails, & News Cache** (`/admin/gamification`, `/admin/reports`, `/admin/ai-monitoring`) | `public.riwayat_analisis` (rujukan hasil AI yang dilaporkan) | — | `public.challenges`, `public.badges`, `public.user_badges`, `public.user_reports`, `public.ai_guardrail_rules`, `public.news_cache` | `user_badges.user_id -> profiles(id)`; `user_reports.riwayat_analisis_id -> riwayat_analisis(id)` |

### 5.2 Rekomendasi Arsitektur Proyek: SATU Proyek Supabase Bersama (Disarankan)
1. **Mengapa Satu Proyek Bersama (`apps/user` + `apps/admin`):**
   - Data pengguna (`auth.users`, `public.profiles`), dampak penyelamatan pangan (`public.riwayat_analisis`), katalog resep (`public.recipes`), dan konten edukasi (`public.konten_edukasi`) langsung terhubung lewat Foreign Key dan transaksi ACID tunggal tanpa sinkronisasi webhook antar-database yang rawan tidak sinkron.
   - Pisahkan lingkungan berdasarkan **siklus rilis** (1 proyek/branch Supabase untuk **Staging/Dev**, 1 proyek Supabase untuk **Production**), **bukan** memisahkan database user vs database admin.
2. **Aturan Kunci & Keamanan Akses Lintas Pengguna:**
   - Gunakan `NEXT_PUBLIC_SUPABASE_ANON_KEY` + sesi cookie `@supabase/ssr` sebagai jalur default di `apps/admin`, dengan penegakan izin melalui fungsi `SECURITY DEFINER` `public.is_admin()`, `public.is_admin_mfa_ok()`, dan `public.has_admin_permission('<izin>')` pada RLS (sudah disiapkan di `MIGRASI-ADMIN-USULAN.sql` Migrasi 003).
   - `SUPABASE_SERVICE_ROLE_KEY` mem-bypass seluruh RLS; oleh sebab itu **HANYA** boleh dibaca di `apps/admin/server/**` (Route Handlers / Server Actions) untuk operasi administratif `auth.admin.*` (mis. undang akun baru `inviteUserByEmail`, reset sandi paksa, hapus akun `deleteUser`, atau baca email penuh dari `auth.users` setelah lolos cek `assertPermission('pengguna:lihat_kontak_penuh')` dan AAL2). **Dilarang keras** menaruhnya di `NEXT_PUBLIC_*`, `components/`, `hooks/`, `lib/`, atau `apps/user`.

### 5.3 Rencana Autentikasi Admin (`AuthAdapter` -> Supabase Auth + MFA TOTP)
Sesuai `apps/admin/lib/auth/types.ts` dan `apps/admin/docs/kontrak/panduan-auth.md`:
1. **Login & Cookie SSR:** Ganti `demoAuthAdapter.masuk()` dengan Route Handler/klien `@supabase/ssr` (`signInWithPassword`), lalu periksa `profiles.role === 'admin'` dan `admin_users.is_active === true`. Jika bukan admin, segera `signOut()` dan tolak dengan pesan generik.
2. **MFA TOTP & Penegakan AAL2:** Gunakan fitur bawaan Supabase Auth MFA (`mfa.enroll({ factorType: 'totp' })`, `mfa.challengeAndVerify()`, `mfa.getAuthenticatorAssuranceLevel()`). Di middleware `apps/admin/proxy.ts`, wajibkan klaim JWT `aal === 'aal2'` bila `require_2fa` aktif sebelum mengizinkan akses ke rute `/admin/**` maupun mutasi RLS sensitif (`public.is_admin_mfa_ok()`).
3. **Kode Pemulihan & Step-Up:** Simpan 10 kode pemulihan dalam bentuk hash (`sha256`/`bcrypt`) di `public.admin_recovery_codes` (tidak pernah plaintext). Untuk aksi sensitif (`pengguna:ubah_peran`, `pengguna:hapus_permanen`, `pengguna:ekspor`, `peran:kelola`), verifikasi ulang TOTP (`mfa.challengeAndVerify`) dan catat ke `public.admin_audit_logs`.

### 5.4 Rencana Storage Admin (Aman untuk Supabase Free Tier)
Batas unggah objek tunggal pada Supabase Free Tier adalah **50 MB** dengan kuota total penyimpanan **1 GB**:
1. **`edukasi-video` (Privat, batas 50 MB, `video/mp4`, `video/webm`, `video/quicktime`):** Pola path `{konten_id}/{uuid}.{ext}`. Diakses melalui `createSignedUrl(path, 3600)` hanya untuk konten `published` (bagi user) atau admin aktif. Untuk menghemat kuota 1 GB, utamakan mode *Embed* YouTube (`youtube-nocookie.com`) / Vimeo (`?dnt=1`) yang sudah didukung `parseVideoEmbedUrl()` di `apps/admin/lib/data/media.ts:66-132`.
2. **`dokumen-mitra` (Privat, batas 10 MB, `application/pdf`, `image/jpeg`, `image/png`, `image/webp`):** Pola path `{user_id}/{jenis_dokumen}-{timestamp}.{ext}`. Berisi berkas sensitif (NIB, sertifikat higiene); **wajib privat** dan hanya dapat dibuka Verifikator Mitra melalui Signed URL berumur pendek (mis. 300 detik).
3. **`publik-media` (Publik, batas 5 MB, `image/jpeg`, `image/png`, `image/webp`, `text/vtt`):** Pola path `resep/{recipe_id}/...`, `edukasi/{konten_id}/...`, `bahan/{sku}/...`, `avatars/{user_id}/...`. Hanya admin berizin yang dapat menulis/menghapus objek.

### 5.5 Daftar Celah Fitur Admin vs Aplikasi User Saat Ini
1. **Katalog Resep User belum membaca DB:** `apps/user/app/(public)/katalog` masih membaca array statis `OLAHAN` di `apps/user/lib/katalog-data.ts`. Agar resep yang dimoderasi/dibuat di `apps/admin` muncul di `apps/user`, nantinya tim `dev-melvin` perlu mengarahkan pembacaan katalog ke `public.recipes WHERE status = 'published'` (dengan fallback ke `OLAHAN`).
2. **Halaman Edukasi, Peta Kuliner, Tantangan, & Laporan belum ada di `apps/user`:** `apps/user` saat ini memiliki rute `/`, `/coba-cepat`, `/katalog`, `/masuk`, `/daftar`, `/dashboard`, `/dashboard/riwayat`, dan `/dashboard/kalkulator`. Konten yang diterbitkan admin pada tabel `konten_edukasi`, `culinary_dishes`, dan `challenges` baru akan tampil ke publik setelah halaman pembaca ditambahkan di `apps/user`.
3. **Pendaftaran Mitra di `apps/user` belum memungut telepon, wilayah, & NIB:** Form daftar `AuthCard.tsx:574-623` hanya meminta `tipe_usaha` (`UMKM`/`Petani`) dan `nama_usaha`. Kolom baru di `profiles` & `partner_verifications` bersifat opsional sehingga tetap kompatibel.

---

## 6. Temuan Keamanan & Risiko (Langkah 7)

| ID | Tingkat | Temuan | Bukti Lokasi | Rekomendasi Perbaikan |
|---|---|---|---|---|
| **S-01** | **Tinggi** *(Risiko Integrasi)* | **Autentikasi, TOTP Secret, & RBAC `apps/admin` saat ini masih tersimpan plaintext di `localStorage` klien.** Jika halaman admin dibuka sebelum diganti backend, siapa pun yang mengubah `localStorage` (`zerohungry_admin_rbac_role_v1`) di browser dapat melihat UI peran `Super Admin`. | `apps/admin/lib/auth/demo-adapter.ts:19-23,80-94`, `apps/admin/lib/rbac/index.ts:134-146` | Jangan men-deploy `apps/admin` ke domain publik sebelum mengganti `demoAuthAdapter` dengan `@supabase/ssr` cookie `httpOnly` + pemeriksaan `public.has_admin_permission()` di server & RLS. |
| **S-02** | **Sedang** | **Belum ada aturan ESLint yang memblokir pembacaan `SUPABASE_SERVICE_ROLE_KEY` di luar `server/`.** Saat ini `eslint.config.mjs` hanya memblokir import path `@/server/*`, tetapi `process.env.SUPABASE_SERVICE_ROLE_KEY` tetap bisa ditulis tanpa sengaja di Route Handler `apps/user` atau modul bersama. | `apps/user/eslint.config.mjs:20-32`, `apps/admin/eslint.config.mjs:20-32`, `turbo.json:12` | Bungkus akses service role hanya di satu helper `apps/admin/server/supabase/admin.ts` dengan `import "server-only"`, dan jangan pernah mendefinisikan `SUPABASE_SERVICE_ROLE_KEY` di environment deployment `apps/user`. |
| **S-03** | **Sedang** | **Bypass perhitungan skor bila klien memanggil PostgREST langsung.** `/api/riwayat` menghitung `kg_diselamatkan`, `rupiah_dihemat`, dan `porsi` di server, tetapi policy RLS `"riwayat_insert_own"` mengizinkan `authenticated` melakukan `INSERT` langsung ke REST API Supabase selama `auth.uid() = user_id` dengan angka skor bebas. | `supabase/riwayat.sql:20`, `apps/user/app/api/riwayat/route.ts:59-85` | Tambahkan `CHECK (jumlah > 0 AND kg_diselamatkan >= 0 AND rupiah_dihemat >= 0 AND porsi >= 0)` atau pindahkan `INSERT` ke fungsi RPC `SECURITY DEFINER` jika skor dipakai untuk kompetisi/gamifikasi berhadiah. |
| **S-04** | **Sedang** | **Endpoint AI `/api/analisis` dan `/api/analisis-multi` belum memiliki rate limiter, dan rate limiter `/api/chef` hanya in-memory per instance serta mempercayai header `x-forwarded-for`.** Berisiko menguras kuota `GEMINI_API_KEY` (walaupun aplikasi tidak crash berkat smart fallback). | `apps/user/app/api/analisis/route.ts:24-129`, `apps/user/app/api/analisis-multi/route.ts:56-144`, `apps/user/app/api/chef/route.ts:62-95` | Terapkan rate limiting terpusat (mis. Upstash Redis / Vercel Firewall / tabel rate-limit Supabase) pada seluruh endpoint `/api/*` yang memanggil Gemini maupun Auth Admin. |
| **S-05** | **Sedang** | **Ketidakkonsistenan kosakata `role` antara `apps/user` dan `apps/admin`.** `apps/user` memakai `role IN ('rumah_tangga','usaha','admin')` + `tipe_usaha IN ('UMKM','Petani')`, sedangkan tipe lama `apps/admin/lib/types.ts:1` memakai `'umkm' \| 'petani' \| 'rumah_tangga'` dan `users-data.ts:9-14` memakai `'Relawan' \| 'Mitra Usaha' \| ...`. | `supabase/schema.sql:4-5`, `apps/admin/lib/types.ts:1`, `apps/admin/lib/users-data.ts:9-14` | Pertahankan skema `apps/user` (`profiles.role` + `profiles.tipe_usaha`) sebagai sumber kebenaran tunggal di database, lalu petakan label tampilan di adapter `apps/admin` (`rumah_tangga` -> Relawan/Rumah Tangga, `usaha` -> Mitra Usaha UMKM/Petani). |
| **S-06** | **Rendah** | **Kolom teks & enumerasi di SQL belum memiliki batas panjang (`char_length`) dan `CHECK` seketat Zod, serta `supabase/riwayat.sql` belum idempoten pada `CREATE POLICY`.** Jika user meng-insert langsung ke PostgREST, string megabyte pada `nama_bahan`/`kondisi` atau nilai `source` sembarang dapat masuk. | `supabase/schema.sql:3,6`, `supabase/riwayat.sql:4-14,19-21` | Saat pemeliharaan bersama tim user, tambahkan `DROP POLICY IF EXISTS` di `riwayat.sql` dan `CHECK (char_length(...) <= ...)` yang selaras dengan `apps/user/lib/schemas.ts`. |
| **S-07** | **Rendah** | **Query `getRingkasan()` memuat seluruh baris `riwayat_analisis` milik user ke memori Node.js tanpa batas tanggal/limit, serta belum ada soft-delete/audit pada penghapusan riwayat.** | `apps/user/server/services/riwayat.ts:167-170`, `apps/user/app/api/riwayat/route.ts:138-142` | Untuk analitik admin nasional, **jangan** menarik seluruh baris ke Node.js; gunakan query agregat SQL / `VIEW` di PostgreSQL dengan indeks `created_at`. |

---

## 7. Daftar Item `TIDAK TERVERIFIKASI` & Cara Memverifikasi

| No | Item yang `TIDAK TERVERIFIKASI` dari Repositori | Mengapa Tidak Dapat Dipastikan dari Kode | Cara Memverifikasi Secara Pasti |
|---:|---|---|---|
| 1 | **Reference ID (`<ref>`), Region, & Mode Pooler proyek Supabase aktual** | `.env.example` kosong, tidak ada `.env.local` atau `supabase/config.toml`, CLI `supabase` tidak terpasang | Buka **Supabase Dashboard > Project Settings > General > Reference ID** dan **Database > Connection string** |
| 2 | **Kesesuaian 100% antara skema cloud aktual dan `supabase/*.sql`** (apakah ada tabel/kolom/policy manual tambahan di cloud) | Proyek tidak menggunakan pipeline CI migrasi otomatis (`supabase/migrations/` belum ada) | Jalankan **Query 1 s/d 7 & 12** pada [QUERY-VERIFIKASI-SUPABASE.sql](file:///d:/PROJECT---ZeroHungry-dev-melvin/apps/admin/docs/audit-database/QUERY-VERIFIKASI-SUPABASE.sql) di SQL Editor |
| 3 | **Ekstensi PostgreSQL aktif (`postgis`, `pg_trgm`, `pg_cron`) di proyek cloud** | Tidak dideklarasikan eksplisit di `supabase/schema.sql` / `riwayat.sql` | Jalankan **Query 8** pada `QUERY-VERIFIKASI-SUPABASE.sql` |
| 4 | **Bucket Storage & publikasi Realtime yang mungkin dibuat manual di Dashboard** | Tidak ada di kode maupun SQL repo | Jalankan **Query 9 & Query 11** pada `QUERY-VERIFIKASI-SUPABASE.sql` |
| 5 | **Pengaturan Auth Dashboard** (apakah *Confirm Email* aktif, penyedia OAuth diaktifkan, batas durasi JWT, SMTP kustom, dan apakah sudah ada akun `role = 'admin'`) | Konfigurasi ini berada di layanan GoTrue Supabase Cloud, bukan di repo | Jalankan **Query 10** (agregat tanpa PII) pada `QUERY-VERIFIKASI-SUPABASE.sql` dan periksa **Dashboard > Authentication > Providers & Emails** |
