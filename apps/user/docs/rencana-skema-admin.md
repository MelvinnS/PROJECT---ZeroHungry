# Rencana Skema Basis Data Admin (Fase 2)

> **Catatan**: Dokumen ini hanya berisi draf rancangan skema PostgreSQL/Supabase untuk modul admin yang saat ini masih memakai `localStorage`/state demo dan disembunyikan di mode produksi. Belum ada file migrasi SQL yang dibuat atau dijalankan.

---

## 1. Modul Database Bahan & Kategori (`/dashboard/admin/bahan`)
Sumber kode: `lib/admin/dashboard-data.ts` (`IngredientItem`), `lib/admin/data/ingredient-categories.ts` (`IngredientCategoryItem`).

### `public.ingredient_categories`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `text` / `uuid` PK | ID unik kategori (contoh: `cat-buah`) |
| `name` | `text` NOT NULL UNIQUE | Nama kategori (23 bawaan + kustom admin) |
| `icon` | `text` NOT NULL | Kunci ikon Lucide (`apple`, `leaf`, dll.) |
| `color` | `text` NOT NULL | Kode hex warna badge |
| `parent_id` | `text` NULL FK -> `ingredient_categories(id)` | Opsional kategori induk |
| `is_default` | `boolean` NOT NULL DEFAULT `false` | Penanda kategori bawaan yang dilindungi |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu pembuatan |

### `public.ingredients`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID bahan |
| `sku` | `text` NOT NULL UNIQUE | Kode komoditas (contoh: `BHN-001`) |
| `name` | `text` NOT NULL | Nama bahan pangan |
| `category_id` | `text` NOT NULL FK -> `ingredient_categories(id)` | Relasi ke kategori bahan |
| `shelf_life_value` | `integer` NOT NULL | Nilai umur simpan |
| `shelf_life_unit` | `text` NOT NULL | Satuan (`hari` / `minggu` / `bulan`) |
| `temperature` | `text` NOT NULL CHECK (`'room'`, `'fridge'`, `'freezer'`) | Suhu penyimpanan |
| `portion_factor` | `numeric(8,2)` NOT NULL | Estimasi porsi per kg |
| `carbon_factor` | `numeric(8,2)` NOT NULL | Estimasi jejak karbon (kg CO2e/kg) |
| `notes` | `text` | Catatan SOP penyimpanan |
| `photo_url` | `text` | URL foto pada Supabase Storage |
| `created_by` | `uuid` FK -> `profiles(id)` | Admin pembuat |
| `updated_at` | `timestamptz` NOT NULL DEFAULT `now()` | Terakhir diubah |

---

## 2. Modul Konten Edukasi (`/dashboard/admin/konten-edukasi`)
Sumber kode: `lib/admin/education-content-data.ts` (`EducationContentItem`), `lib/admin/data/education-types.ts`.

### `public.education_contents`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID konten |
| `code` | `text` NOT NULL UNIQUE | Kode referensi (contoh: `EDU-001`) |
| `title` | `text` NOT NULL | Judul materi |
| `summary` | `text` NOT NULL | Ringkasan singkat |
| `type` | `text` NOT NULL CHECK (`'Artikel'`, `'Infografis'`, `'Tabel Umur Simpan'`, `'Panduan'`, `'Video'`) | Jenis materi |
| `status` | `text` NOT NULL CHECK (`'draft'`, `'pending_review'`, `'scheduled'`, `'published'`, `'archived'`) | Status publikasi |
| `scheduled_at` | `timestamptz` NULL | Jadwal terbit (WIB) |
| `author_id` | `uuid` FK -> `profiles(id)` | Penulis / editor |
| `cover_url` | `text` | URL sampul |
| `tags` | `text[]` NOT NULL DEFAULT `'{}'` | Tag topik |
| `audience` | `text` NOT NULL | Segmen (`Rumah Tangga`, `UMKM Kuliner`, `Relawan Dapur`, `Semua Segmen`) |
| `content_html` | `text` NOT NULL | Konten HTML yang sudah disanitasi |
| `video_meta` | `jsonb` NULL | Metadata video (`sourceType`, `embedUrl`, `storagePath`, `durationSec`) |
| `is_highlighted` | `boolean` NOT NULL DEFAULT `false` | Sorotan di beranda/katalog |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu buat |
| `updated_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu ubah |

### `public.education_status_history`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID riwayat |
| `content_id` | `uuid` NOT NULL FK -> `education_contents(id)` ON DELETE CASCADE | Konten terkait |
| `from_status` | `text` | Status sebelumnya |
| `to_status` | `text` NOT NULL | Status baru |
| `changed_by` | `uuid` FK -> `profiles(id)` | Admin pengubah |
| `note` | `text` | Catatan perubahan |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu perubahan |

---

## 3. Modul Peta Kuliner Nusantara (`/dashboard/admin/peta-kuliner`)
Sumber kode: `lib/admin/culinary-map-data.ts` (`ProvinceRecord`, `CulinaryDishItem`).

### `public.culinary_provinces`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `slug` | `text` PK | Slug provinsi (contoh: `jawa-timur`) |
| `code` | `text` NOT NULL UNIQUE | Kode Kemendagri/BPS provinsi (38 provinsi) |
| `name` | `text` NOT NULL | Nama provinsi |
| `capital` | `text` NOT NULL | Ibu kota provinsi |
| `region` | `text` NOT NULL | Kelompok wilayah (`Sumatra`, `Jawa & Madura`, dll.) |
| `status` | `text` NOT NULL CHECK (`'full'`, `'partial'`, `'empty'`) | Status kelengkapan kurasi |
| `center_lng` / `center_lat` | `double precision` NOT NULL | Koordinat pusat peta |
| `bounds` | `jsonb` NOT NULL | Bounding box `[minLng, minLat, maxLng, maxLat]` |
| `surplus_tons_per_month` | `numeric(10,2)` NOT NULL DEFAULT `0` | Estimasi surplus ton/bulan |
| `surplus_focus` | `text` | Komoditas fokus wilayah |
| `sop_compliance_percent` | `integer` NOT NULL DEFAULT `0` | Persentase kepatuhan SOP |
| `description` | `text` | Deskripsi kuliner daerah |

### `public.culinary_dishes`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID hidangan |
| `province_slug` | `text` NOT NULL FK -> `culinary_provinces(slug)` ON DELETE CASCADE | Relasi ke provinsi |
| `name` | `text` NOT NULL | Nama olahan tradisional |
| `city` | `text` NOT NULL | Kota/Kabupaten |
| `lng` / `lat` | `double precision` NOT NULL | Titik koordinat peta |
| `duration_minutes` | `integer` NOT NULL | Lama memasak |
| `category` | `text` NOT NULL | Kategori (`Sayur & Buah`, `Umbi & Serealia`, `Protein & Laut`, `Roti & Kue`) |
| `description` | `text` NOT NULL | Deskripsi hidangan |
| `surplus_ingredients` | `text[]` NOT NULL DEFAULT `'{}'` | Bahan sisa yang dimanfaatkan |
| `photo_url` | `text` | URL foto hidangan |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu tambah |

---

## 4. Modul Pengaturan & Profil Admin (`/dashboard/admin/settings` & `ProfileModal`)
Sumber kode: `app/dashboard/admin/settings/page.tsx`, `lib/admin/profile-validation.ts`.

### Perluasan `public.profiles` (untuk admin & pengguna)
| Kolom Tambahan | Tipe | Keterangan / Relasi |
|---|---|---|
| `phone` | `text` NULL | Nomor telepon E.164 (`PhoneInput`) |
| `location_province_code` | `text` NULL | Kode provinsi (`WilayahPicker`) |
| `location_regency_code` | `text` NULL | Kode kab/kota (`WilayahPicker`) |
| `timezone` | `text` NOT NULL DEFAULT `'Asia/Jakarta'` | Zona waktu preferensi |
| `bio` | `text` NULL | Bio singkat (maks 160 karakter) |
| `avatar_url` | `text` NULL | URL avatar di Supabase Storage |
| `status` | `text` NOT NULL DEFAULT `'aktif'` CHECK (`'aktif'`, `'ditangguhkan'`, `'nonaktif'`) | Status akun untuk aksi penangguhan nyata |

### `public.admin_system_settings`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `key` | `text` PK | Kunci konfigurasi (contoh: `'organization'`, `'security_policy'`) |
| `value` | `jsonb` NOT NULL | Payload konfigurasi (`orgName`, `orgEmail`, `require2fa`, `idleMinutes`) |
| `updated_by` | `uuid` FK -> `profiles(id)` | Admin terakhir yang mengubah |
| `updated_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu pembaruan |

---

## 5. Modul Notifikasi & Siaran (`/dashboard/admin/notifications`)
Sumber kode: `app/dashboard/admin/notifications/page.tsx`.

### `public.admin_broadcasts`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID siaran |
| `title` | `text` NOT NULL | Judul pengumuman |
| `body` | `text` NOT NULL | Isi pesan |
| `segment` | `text` NOT NULL | Target segmen (`all`, `usaha`, `rumah_tangga`) |
| `recipient_count` | `integer` NOT NULL DEFAULT `0` | Jumlah penerima aktual saat dikirim |
| `sent_by` | `uuid` NOT NULL FK -> `profiles(id)` | Admin pengirim |
| `sent_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu kirim |

### `public.user_notifications`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID notifikasi user |
| `user_id` | `uuid` NOT NULL FK -> `auth.users(id)` ON DELETE CASCADE | Penerima |
| `broadcast_id` | `uuid` NULL FK -> `admin_broadcasts(id)` ON DELETE SET NULL | Relasi opsional jika berasal dari siaran |
| `type` | `text` NOT NULL | Tipe (`resep_moderasi`, `siaran`, `sistem`) |
| `title` | `text` NOT NULL | Judul notifikasi |
| `body` | `text` NOT NULL | Isi pesan / catatan moderasi |
| `target_href` | `text` NULL | Tautan tujuan di `apps/user` |
| `read_at` | `timestamptz` NULL | Waktu dibaca (`NULL` = belum dibaca) |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu dibuat |

---

## 6. Modul Laporan Pengguna & Keamanan (`/dashboard/admin/reports`)
Sumber kode: `app/dashboard/admin/reports/page.tsx`.

### `public.safety_reports`
| Kolom | Tipe | Keterangan / Relasi |
|---|---|---|
| `id` | `uuid` PK DEFAULT `gen_random_uuid()` | ID tiket laporan |
| `code` | `text` NOT NULL UNIQUE | Nomor tiket terbaca manusia (contoh: `RPT-001`) |
| `category` | `text` NOT NULL CHECK (`'Keamanan Pangan'`, `'Kesalahan AI'`, `'Pelanggaran Usaha'`) | Kategori laporan |
| `title` | `text` NOT NULL | Ringkasan masalah |
| `description` | `text` | Detail laporan pelapor |
| `reporter_id` | `uuid` NULL FK -> `profiles(id)` | Akun pelapor |
| `target_type` | `text` NOT NULL CHECK (`'resep'`, `'profil'`, `'analisis_ai'`) | Jenis entitas terlapor |
| `target_id` | `uuid` NULL | ID entitas terlapor (resep/profil/riwayat) |
| `target_label` | `text` NOT NULL | Nama target saat dilaporkan |
| `status` | `text` NOT NULL DEFAULT `'Baru'` CHECK (`'Baru'`, `'Ditinjau'`, `'Selesai'`) | Status penanganan |
| `admin_note` | `text` NULL | Catatan tindak lanjut admin |
| `handled_by` | `uuid` NULL FK -> `profiles(id)` | Admin penanggung jawab |
| `created_at` | `timestamptz` NOT NULL DEFAULT `now()` | Waktu masuk |
| `resolved_at` | `timestamptz` NULL | Waktu selesai |

---

## 7. Modul Pendukung Tambahan (RBAC Granular, Audit Log, & Pemantauan AI)
- **`public.admin_audit_logs`**: `id (uuid PK)`, `actor_id (uuid FK -> profiles)`, `action (text)`, `target_type (text)`, `target_id (text)`, `metadata (jsonb)`, `created_at (timestamptz)` — menggantikan array audit di memori/demo agar tidak hilang dan aman terhadap manipulasi.
- **`public.ai_usage_logs`**: `id (uuid PK)`, `user_id (uuid NULL)`, `endpoint (text)`, `source ('live'|'fallback')`, `model_used (text)`, `status_code (int)`, `error_code (text)`, `latency_ms (int)`, `created_at (timestamptz)` — untuk halaman `/dashboard/admin/ai-monitoring`.
- **`public.site_landing_content`**: `section_key (text PK)`, `payload (jsonb)`, `updated_by (uuid FK -> profiles)`, `updated_at (timestamptz)` — untuk halaman `/dashboard/admin/landing-editor`.
