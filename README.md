# Sirkula — Dari Sisa Jadi Nilai

Platform web untuk membantu rumah tangga dan pelaku usaha pangan (UMKM/Petani) mengidentifikasi kelayakan bahan pangan sisa atau berlebih, mendapatkan rekomendasi pengolahan berbasis kecerdasan buatan (Google Gemini), berbagi resep komunitas, serta mengelola moderasi dan data bahan melalui panel admin terpadu.

---

## Prasyarat

- **Node.js**: `>= 20.9.0` (syarat Next.js `16.4.6` yang digunakan di `apps/user`)
- **npm**: `11.x` (`packageManager: npm@11.16.0` pada `package.json` root)
- **Supabase** (opsional untuk pengembangan lokal terbatas, wajib di produksi)
- **Google Gemini API Key** dari Google AI Studio (opsional; tanpa kunci, analisis otomatis memakai Mode Contoh deterministik lokal)

---

## Struktur Repositori

```text
.
├── apps/
│   └── user/                 # @zerohungry/user — Next.js 16 (publik, dashboard user, & panel admin)
│       ├── app/              # App Router: halaman (public), (auth), dashboard, admin, & api
│       ├── components/       # Komponen UI, fitur publik/user, dan modul panel admin
│       ├── docs/             # Dokumentasi kontrak internal modul admin
│       ├── hooks/            # Custom React hooks
│       ├── lib/              # Schema Zod, utilitas klien, helper auth, & utilitas admin
│       ├── public/           # Aset statis, ikon bendera, dan worker MapLibre
│       ├── scripts/          # Skrip utilitas lokal admin (lint-i18n, audit-overflow)
│       ├── server/           # Layanan server-only (AI Gemini/fallback, Supabase SSR, layanan data)
│       ├── __tests__/        # Unit test (Node test runner + tsx)
│       ├── next.config.ts    # Konfigurasi Next.js, remote image patterns, & header keamanan
│       ├── proxy.ts          # Middleware/Proxy Next.js (refresh sesi Supabase & guard rute)
│       └── package.json
├── docs/                     # Dokumentasi arsitektur, database, environment, workflow, & DEPLOY.md
├── scripts/                  # Skrip verifikasi CLI (fallback, multi, kalkulator, skor, chef, gemini)
├── supabase/                 # Berkas migrasi SQL berurutan (schema, riwayat, resep, 004–007)
├── .env.example              # Daftar nama variabel lingkungan (tanpa nilai rahasia)
├── package.json              # Root workspace npm & skrip Turborepo
└── turbo.json                # Konfigurasi pipeline & globalEnv Turborepo
```

Dokumentasi tambahan tersedia di [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATABASE.md](docs/DATABASE.md), [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md), [docs/WORKFLOW.md](docs/WORKFLOW.md), dan [docs/DEPLOY.md](docs/DEPLOY.md).

---

## Fitur Utama

### Publik & Pengguna (`apps/user`)
- **Analisis Bahan Tunggal & Multi-Bahan** (`/coba-cepat`, `/dashboard?tab=analisis`): analisis kelayakan pangan dan rekomendasi olahan menggunakan Google Gemini dengan rantai failover model (`GEMINI_MODELS`/`GEMINI_MODEL`, timeout 28 detik per model) dan **Mode Cadangan Cerdas** lokal (`apps/user/server/ai/fallback.ts` & `apps/user/server/ai/fallback-data.ts`) bila kunci tidak diisi, `FORCE_FALLBACK=true`, atau panggilan API gagal.
- **Asisten Chef AI** (`/api/chef`): tanya-jawab pengolahan bahan berbasis konteks hasil analisis.
- **Katalog Olahan & Resep Komunitas** (`/katalog`, `/katalog/[slug]`, `/profil/[id]`): daftar olahan bawaan dan resep komunitas yang telah disetujui admin; pengguna login dapat membuat, mengedit, dan menghapus resepnya sendiri (`/dashboard/resep`, `/dashboard/resep/baru`, `/dashboard/resep/[id]/edit`).
- **Riwayat Analisis, Profil, & Kalkulator Usaha**: simpan dan kelola riwayat analisis (`/dashboard/riwayat`, `/dashboard/riwayat/[id]`), kelola profil (`/dashboard/profil`), dan kalkulator usaha khusus peran `usaha` atau `admin` (`/dashboard/kalkulator`).
- **Autentikasi & Pemulihan Akun**: daftar/masuk (`/daftar`, `/masuk`), lupa & atur ulang kata sandi (`/lupa-sandi`, `/atur-ulang-sandi`, `/auth/callback`), serta rate limit login persisten berbasis database.

### Panel Admin (`/admin/**` & `/dashboard/admin/**`)
- **Akses Admin Terpisah**: login khusus admin di `/admin/masuk` (rate limit persisten 5 percobaan gagal per email-hash atau IP-hash per 15 menit) dan pendaftaran admin baru menggunakan kode undangan sekali pakai di `/admin/daftar`.
- **Modul Live (Terhubung Supabase di Produksi)**:
  - **Dasbor Admin** (`/dashboard/admin`): ringkasan metrik pengguna, analisis, resep, dan jumlah bahan.
  - **Manajemen Pengguna** (`/dashboard/admin/pengguna`): daftar pengguna beserta peran dan jumlah analisis.
  - **Database Bahan & Kategori** (`/dashboard/admin/bahan`): CRUD bahan pangan, kategori, serta unggah foto ke bucket `ingredient-photos`.
  - **Moderasi Resep** (`/dashboard/admin/resep`): setujui/tolak resep komunitas dengan catatan moderasi.
  - **Undangan Admin** (`/dashboard/admin/undangan`, khusus Super Admin): buat kode undangan sekali pakai (disimpan sebagai hash SHA-256, tampil sekali), lihat status (`aktif`, `terpakai`, `kedaluwarsa`, `dicabut`), dan cabut kode.
- **Modul Mode Demo / Segera Hadir di Produksi**: rute `/dashboard/admin/peta-kuliner`, `/dashboard/admin/konten-edukasi`, `/dashboard/admin/resep/baru`, `/dashboard/admin/roles`, `/dashboard/admin/settings`, `/dashboard/admin/reports`, `/dashboard/admin/ai-monitoring`, `/dashboard/admin/landing-editor`, dan `/dashboard/admin/notifications` menampilkan placeholder *Segera Hadir* saat terhubung ke database produksi (hanya aktif interaktif pada mode demo lokal).

---

## Daftar Rute Halaman

| Kelompok | Rute | Akses |
|---|---|---|
| Publik | `/`, `/coba-cepat`, `/katalog`, `/katalog/[slug]`, `/profil/[id]` | Publik |
| Autentikasi User | `/masuk`, `/daftar`, `/lupa-sandi`, `/atur-ulang-sandi` | Publik (`/atur-ulang-sandi` mensyaratkan sesi recovery sah) |
| Autentikasi Admin | `/admin/masuk`, `/admin/daftar` | Publik (terpisah dari halaman user) |
| Redirect Admin Lama | `/admin` -> `/dashboard/admin`, `/admin/resep` -> `/dashboard/admin/resep`, `/dashboard/admin/resep/moderasi` -> `/dashboard/admin/resep` | Mengikuti rute tujuan |
| Dashboard User | `/dashboard`, `/dashboard/resep`, `/dashboard/resep/baru`, `/dashboard/resep/[id]/edit`, `/dashboard/riwayat`, `/dashboard/riwayat/[id]`, `/dashboard/profil` | Login (`rumah_tangga`, `usaha`, atau `admin`) |
| Kalkulator Usaha | `/dashboard/kalkulator` | Login (`usaha` atau `admin`) |
| Panel Admin (Live) | `/dashboard/admin`, `/dashboard/admin/pengguna`, `/dashboard/admin/bahan`, `/dashboard/admin/resep`, `/dashboard/admin/403` | Admin (`profiles.role = 'admin'`, status `aktif`) |
| Undangan Admin | `/dashboard/admin/undangan` | Super Admin (`role = 'admin'` & `is_super_admin = true`) |
| Panel Admin (Segera Hadir di Live) | `/dashboard/admin/peta-kuliner`, `/dashboard/admin/konten-edukasi`, `/dashboard/admin/resep/baru`, `/dashboard/admin/roles`, `/dashboard/admin/settings`, `/dashboard/admin/reports`, `/dashboard/admin/ai-monitoring`, `/dashboard/admin/landing-editor`, `/dashboard/admin/notifications` | Admin |

---

## Daftar Endpoint API & Callback

| Endpoint | Metode | Hak Akses | Fungsi |
|---|---|---|---|
| `/api/analisis` | `POST` | Publik | Analisis bahan tunggal (Gemini live atau fallback lokal) |
| `/api/analisis-multi` | `POST` | Publik | Analisis multi-bahan (Gemini live atau fallback lokal) |
| `/api/chef` | `POST` | Publik | Tanya-jawab asisten chef berdasarkan konteks analisis |
| `/api/auth/login` | `POST` | Publik | Login user dengan rate limit persisten (maks 8 gagal / 15 menit) |
| `/api/auth/reset-password` | `POST` | Sesi Recovery | Ubah kata sandi dari tautan recovery lalu akhiri sesi |
| `/auth/callback` | `GET` | Publik | Penukaran kode/OTP konfirmasi email dan pemulihan sandi |
| `/api/resep` | `POST`, `PUT`, `DELETE` | Login | Buat, ubah, dan hapus resep milik pengguna sendiri |
| `/api/riwayat` | `POST`, `DELETE` | Login | Simpan dan hapus riwayat analisis milik pengguna sendiri |
| `/api/admin/auth/login` | `POST` | Publik (verifikasi Admin di server) | Login admin dengan rate limit persisten (maks 5 gagal / 15 menit) |
| `/api/admin/auth/logout` | `POST` | Publik / Login | Mengakhiri sesi autentikasi di server |
| `/api/admin/invites/redeem` | `POST` | Login (status `aktif`) | Menukar kode undangan admin secara atomik via RPC |
| `/api/admin/me` | `GET` | Admin | Profil, status `is_super_admin`, dan peran RBAC admin aktif |
| `/api/admin/resep` | `POST` | Admin | Moderasi resep komunitas (`disetujui` / `ditolak`) |
| `/api/admin/bahan` | `GET`, `POST`, `PATCH`, `DELETE` | Admin | Baca, tambah, ubah, dan hapus data bahan pangan |
| `/api/admin/bahan/categories` | `POST`, `DELETE` | Admin | Tambah dan hapus kategori bahan non-bawaan |
| `/api/admin/bahan/foto` | `POST` | Admin | Unggah foto bahan ke bucket `ingredient-photos` (maks 1 MB) |
| `/api/admin/invites` | `GET`, `POST` | Super Admin | Lihat riwayat undangan & buat kode undangan baru (role `admin`) |
| `/api/admin/invites/[id]/revoke` | `POST` | Super Admin | Mencabut kode undangan yang masih aktif |

---

## Database & Urutan Migrasi Supabase (`supabase/`)

Semua tabel `public` mengaktifkan **Row Level Security (RLS)**. Jalankan berkas migrasi di folder `supabase/` secara berurutan:

| Urutan | Berkas | Tabel | Fungsi / RPC Utama | Storage Bucket |
|---|---|---|---|---|
| 1 | `supabase/schema.sql` | `public.profiles` | `public.handle_new_user()` (trigger pendaftaran non-admin) | — |
| 2 | `supabase/riwayat.sql` | `public.riwayat_analisis` | — | — |
| 3 | `supabase/resep.sql` | `public.resep_pengguna` | `public.resep_publik`, `public.profil_publik`, `public.admin_resep_daftar`, `public.admin_moderasi_resep` | `resep-foto` |
| 4 | `supabase/004_fondasi_admin.sql` | `public.admin_audit_logs` | `public.is_admin`, `public.protect_profiles_sensitive_columns`, `public.log_admin_change`, `public.set_updated_at`, `public.admin_ringkasan`, `public.admin_daftar_pengguna` | — |
| 5 | `supabase/005_bahan.sql` | `public.ingredient_categories`, `public.ingredients` | `public.protect_default_ingredient_category` | `ingredient-photos` |
| 6 | `supabase/006_undangan_admin.sql` | `public.admin_invites`, `public.admin_invite_attempts` | `public.is_admin`, `public.is_super_admin`, `public.has_other_active_super_admin`, `public.protect_profiles_sensitive_columns` (`SECURITY INVOKER`), `public.redeem_admin_invite`, `public.create_admin_invite`, `public.list_admin_invites`, `public.revoke_admin_invite` | — |
| 7 | `supabase/007_rate_limit_login.sql` | `public.auth_login_attempts` | `public.check_login_rate_limit`, `public.record_login_attempt` | — |

---

## Variabel Lingkungan

Salin `.env.example` menjadi `apps/user/.env.local` untuk pengembangan lokal (jangan pernah men-commit file `.env.local` atau nilai rahasia):

| Variabel | Wajib | Keterangan |
|---|---|---|
| `GEMINI_API_KEY` | Opsional (wajib untuk mode AI live) | Kunci API gratis Google AI Studio; kosongkan untuk Mode Contoh lokal |
| `GEMINI_MODEL` | Opsional | Model cadangan/utama tunggal (default contoh: `gemini-2.5-flash`) |
| `GEMINI_MODELS` | Opsional | Daftar rantai model failover dipisah koma (`gemini-2.5-flash,gemini-3.5-flash-lite,gemini-3.5-flash`) |
| `FORCE_FALLBACK` | Opsional | Set `true` untuk memaksa Mode Contoh meski `GEMINI_API_KEY` tersedia (default: `false`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Wajib di produksi | Project URL Supabase (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Wajib di produksi | Publishable key (`sb_publishable_...`) dari proyek Supabase yang sama |
| `NEXT_PUBLIC_SITE_URL` | Direkomendasikan | URL produksi utama (`https://sirkula-gamma.vercel.app`) |
| `NEXT_PUBLIC_DATA_MODE` | Direkomendasikan | `supabase` untuk produksi (`demo` hanya untuk pengembangan lokal) |

Catatan: `NEXT_PUBLIC_ADMIN_DOMAIN` bersifat opsional dan hanya dibaca oleh `apps/user/proxy.ts` jika menggunakan subdomain admin kustom; biarkan tidak diset saat menggunakan domain bawaan `*.vercel.app`. `SUPABASE_SERVICE_ROLE_KEY` tidak digunakan di `apps/user`.

---

## Perintah Pengembangan & Pengujian

Jalankan dari root repositori:

1. **Install dependensi**:
   ```bash
   npm install
   ```

2. **Server pengembangan** (`http://localhost:3000`):
   ```bash
   npm run dev
   # atau: npm run dev:user
   ```

3. **Typecheck, Lint, Build, & Clean**:
   ```bash
   npx turbo run typecheck lint build
   # atau satuan:
   npm run typecheck
   npm run lint
   npm run build
   npm run clean
   ```

4. **Unit test (`@zerohungry/user`)**:
   ```bash
   npm run test:admin --workspace=@zerohungry/user
   ```

5. **Skrip verifikasi CLI (opsional)**:
   ```bash
   npm run verify:fallback
   npm run verify:kalkulator
   npm run verify:multi
   npm run verify:skor
   npm run verify:chef
   ```

---

## Batasan

- **Panel Admin (Segera Hadir di Produksi)**: Sembilan halaman admin (`/dashboard/admin/peta-kuliner`, `/dashboard/admin/konten-edukasi`, `/dashboard/admin/resep/baru`, `/dashboard/admin/roles`, `/dashboard/admin/settings`, `/dashboard/admin/reports`, `/dashboard/admin/ai-monitoring`, `/dashboard/admin/landing-editor`, dan `/dashboard/admin/notifications`) masih berstatus placeholder *Segera Hadir* pada mode produksi Supabase.
- **Layanan Tier Gratis**: Proyek Supabase Free Tier akan otomatis *pause* setelah 7 hari tanpa aktivitas; pengiriman email bawaan Supabase (seperti reset kata sandi) dibatasi sekitar 2 email per jam; panggilan Gemini API mengikuti kuota gratis Google AI Studio (otomatis jatuh ke Mode Contoh lokal bila kuota habis atau timeout).
- **Tanpa CAPTCHA**: Pendaftaran akun terbuka tanpa CAPTCHA; perlindungan brute-force pada login dan penukaran kode undangan ditangani oleh rate limit persisten berbasis database.

---

## Tim Pengembang

| Nama | Peran | GitHub |
|---|---|---|
| WagyuuA5 | Fullstack | [WagyuuA5](https://github.com/WagyuuA5) |
| Melvin Andrea | Frontend | [MelvinnS](https://github.com/MelvinnS) |
| Ghaisan | Frontend | [ghaisanSnoze](https://github.com/ghaisanSnoze) |
| Ariq | Pengurus Alur Proyek | — |

