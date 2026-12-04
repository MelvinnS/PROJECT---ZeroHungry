# Panduan Deploy & Operasional Sirkula (100% Gratis)

Dokumen ini merangkum konfigurasi produksi Sirkula (`apps/user`) menggunakan **Vercel Hobby (Gratis)**, **Supabase Free Tier (Gratis)**, dan **Google AI Studio Free Tier (Gratis)**.

---

## 1. Variabel Lingkungan di Vercel (Production)

Atur variabel berikut pada **Vercel Dashboard → Project → Settings → Environment Variables** (jangan pernah menyalin atau men-commit nilai secret ke Git):

| Nama Variabel | Tipe | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Plain / Config | Project URL Supabase (`https://<ref>.supabase.co`, tanpa garis miring akhir) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Plain / Config | Publishable Key (`sb_publishable_...`) dari proyek Supabase yang sama |
| `NEXT_PUBLIC_SITE_URL` | Plain / Config | URL produksi utama (`https://sirkula-gamma.vercel.app`) |
| `NEXT_PUBLIC_DATA_MODE` | Plain / Config | Isi `supabase` pada Production |
| `GEMINI_API_KEY` | **Secret** | Kunci API dari Google AI Studio (tier gratis) |
| `GEMINI_MODEL` | Plain / Config | `gemini-2.5-flash` |
| `GEMINI_MODELS` | Plain / Config | `gemini-2.5-flash,gemini-3.5-flash-lite,gemini-3.5-flash` |
| `FORCE_FALLBACK` | Plain / Config | `false` |

> `SUPABASE_SERVICE_ROLE_KEY` **tidak digunakan** di `apps/user` dan tidak perlu dipasang di Vercel.

---

## 2. Urutan Migrasi SQL Supabase

Jalankan file di folder `supabase/` secara berurutan pada SQL Editor Supabase (semua migrasi bersifat idempotent):

1. `supabase/schema.sql` — tabel `profiles`, RLS, dan trigger `handle_new_user()`
2. `supabase/riwayat.sql` — tabel `riwayat_analisis` & kebijakan RLS
3. `supabase/resep.sql` — tabel `resep_pengguna`, bucket `resep-foto`, & RPC feed/moderasi
4. `supabase/004_fondasi_admin.sql` — helper `is_admin()`, proteksi kolom sensitif `profiles`, & `admin_audit_logs`
5. `supabase/005_bahan.sql` — tabel `ingredient_categories`, `ingredients`, & bucket `ingredient-photos`
6. `supabase/006_undangan_admin.sql` — kolom `is_super_admin`, `admin_invites`, `admin_invite_attempts`, & RPC `redeem_admin_invite`
7. `supabase/007_rate_limit_login.sql` — tabel `auth_login_attempts` & RPC rate limit login persisten

Pastikan di **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://sirkula-gamma.vercel.app`
- **Redirect URLs**: `https://sirkula-gamma.vercel.app/auth/callback` dan `https://sirkula-gamma.vercel.app/**`

---

## 3. Membuat Super Admin Pertama

1. Daftar akun biasa melalui `/daftar` dengan email admin utama.
2. Jalankan SQL berikut sekali melalui **Supabase SQL Editor** (ganti alamat email):

```sql
update public.profiles
set role = 'admin',
    is_super_admin = true
where id = (
  select id from auth.users where lower(email) = 'email-super-admin@contoh.com'
)
returning id, nama, role, is_super_admin, status;
```

Database menjaga invariant minimal 1 Super Admin aktif dan melarang akun mencabut perannya sendiri.

---

## 4. Menambahkan Admin Baru dengan Kode Undangan

1. Super Admin masuk melalui `/admin/masuk`, lalu buka menu **Undangan Admin** (`/dashboard/admin/undangan`).
2. Klik **Buat Kode Undangan** → salin kode acak (hanya ditampilkan **sekali**, disimpan di database sebagai hash SHA-256).
3. Kirim kode secara pribadi ke calon admin. Calon admin mendaftar di `/admin/daftar` menggunakan kode tersebut.
4. Kode bersifat sekali pakai, kedaluwarsa otomatis (default 24 jam), dapat dicabut kapan saja, dan dibatasi maksimal 5 percobaan gagal per akun/IP per jam.

---

## 5. Catatan Supabase Tier Gratis

- Proyek Supabase Free Tier akan **otomatis pause** jika tidak ada aktivitas database selama **7 hari berturut-turut**.
- Jika situs gagal login setelah lama tidak diakses, buka **Supabase Dashboard → Project `sirkula` → Restore Project** (gratis, membutuhkan 1–2 menit).
- Pengiriman email bawaan Supabase (konfirmasi email / reset sandi) dibatasi sekitar **2 email per jam** pada tier gratis.

---

## 6. Cara Rollback Cepat (Vercel Instant Rollback)

Jika deployment terbaru bermasalah:
1. Buka **Vercel Dashboard → Project `sirkula` → Deployments**.
2. Pilih deployment produksi sebelumnya yang berstatus **READY**, klik menu **`...` → Instant Rollback**.
3. Alias `https://sirkula-gamma.vercel.app` akan langsung kembali ke versi stabil dalam hitungan detik tanpa perlu build ulang.
