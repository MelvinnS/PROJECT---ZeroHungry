# Laporan Penyempurnaan Admin (`wahyu/itdev`)

## Bagian 1 — Audit Duplikasi & Kejelasan Informasi
| ID | Jenis | Lokasi | Keputusan | Status |
| --- | --- | --- | --- | --- |
| D-01 | Kode Mati / Layout Kembar | `AdminShell.tsx`, `AdminSidebar.tsx`, `AdminNavbar.tsx` (535 baris) | Gunakan `AdminLayout` + `Sidebar` + `Topbar`; hapus 3 file mati | Selesai |
| D-02 | Komponen Kembar | `components/ui/StatCard.tsx` vs `dashboard/StatCard.tsx` (83 baris) | Satukan ke satu `StatCard`; hapus salinan mati | Selesai |
| D-03 | Kode Mati | `AdminSectionPlaceholder.tsx` (83 baris) | Hapus komponen placeholder tidak terpakai | Selesai |
| D-04 | Rute Ganda | `app/admin/culinary-map`, `app/admin/education` (10 baris) | Hapus halaman `ComingSoon` duplikat (redirect di `next.config.ts`) | Selesai |
| D-05 | Utilitas Kembar | `formatNumberID` di `dashboard-data.ts` & `format.ts` | Satukan sumber kebenaran di `lib/format.ts` + re-export | Selesai |
| D-06 | Informasi Ambigu | `Topbar.tsx` chip Penyelamatan & `Sidebar.tsx` SDG 12.3 | Tambah periode (`Hari ini`, `vs baseline 2024`), tooltip & `Data contoh` | Selesai |
| D-07 | Informasi Ambigu | `StatCard.tsx` tren titik (`+14.2%`) tanpa periode/definisi | Format koma `id-ID` (`+14,2%`), periode pembanding, tooltip definisi | Selesai |
| D-08 | Halaman Kosong | `gamification`, `analytics`, `settings`, `reports`, `notifications` | Bangun halaman fungsional penuh lewat adapter demo (Bagian 3) | Dilanjutkan |
| D-09 | Log Ganda | Drawer Log Aktivitas Topbar vs tab Log Audit Pengguna | Pusat log aktivitas terpadu di Bagian 3 | Dilanjutkan |
| D-10 | Filter Periode Dasbor | `app/page.tsx` filter periode global tidak ubah semua kartu | Hubungkan filter periode ke kartu, grafik, dan panel Perlu Tindakan (Bagian 3) | Dilanjutkan |

Ringkas: 7 file / 711 baris kode mati & duplikat dihapus; utilitas format disatukan; label/tooltip/satuan/periode diperjelas.

## Bagian 2 — Sistem Desain Konsisten
- Menambahkan token tunggal spasi (`4/8/12/16/24`), bayangan 2 tingkat (`--shadow-sm`, `--shadow-md`), dan warna semantik terang/gelap (`--sem-success/warn/danger/info`) pada `app/globals.css`.
- Membangun paket komponen standar `components/ui/AdminSystem.tsx`: `SectionCard`, `MetricCard`, `SemanticBadge`, `FilterBar`, `FormField`, `FloatingBulkBar`, `AdminEmptyState`, dan `AdminErrorState`.
- Seluruh halaman Bagian 3 menggunakan komponen ini secara seragam (1 aksi primer hijau + 1 sekunder outline, kepadatan kompak, responsif 360/768/1440, mode gelap).

## Bagian 3 — Kelengkapan Fitur Admin (0 Halaman Kosong / ComingSoon)
- **Dasbor (`app/page.tsx`)**: Filter periode global (`7 Hari / 30 Hari / Kuartal Ini / Kustom`) terhubung ke `lib/period-metrics.ts` dan mengubah 4 kartu ringkasan + periode pembanding; ditambahkan panel `"Perlu Tindakan Hari Ini"` (antrean moderasi, verifikasi mitra, laporan keamanan pangan, SLA terlewat).
- **Tantangan & Lencana (`gamification/page.tsx`)**: Buat/aktifkan tantangan, kelola lencana, papan peringkat kontributor, pratinjau sisi pengguna (adapter localStorage + audit log).
- **Laporan & Analitik (`analytics/page.tsx`)**: 4 metrik dampak (`kg`, `Rp`, `porsi`, `Ton CO₂e`), filter periode + `WilayahPicker` multi-pilih, grafik interaktif, rincian per provinsi, ekspor CSV, Cetak/PDF, dan jadwal laporan (simulasi).
- **Pengaturan (`settings/page.tsx`)**: Organisasi, Preferensi Tampilan Kompak/Nyaman, Keamanan Global 2FA/idle, Ekspor/Reset Data Demo, Tentang/Versi, dan Pusat Bantuan/Pintasan Keyboard.
- **Laporan Pengguna (`reports/page.tsx`)**, **Notifikasi & Siaran (`notifications/page.tsx`)**, **Monitoring AI (`ai-monitoring/page.tsx`)**, dan **Editor Halaman Depan (`landing-editor/page.tsx`)**: seluruh halaman fungsional di Mode Demo; `ComingSoon.tsx` dihapus permanen (0 halaman kosong).

## Bagian 4 — Verifikasi Akhir
- Audit overflow produksi (12 rute × 360/768/1440 × terang/gelap): **0 overflow, 0 page error, 0 console/hydration error, semua rute HTTP 200**.
- `tsc --noEmit`: **0 error** | `eslint`: **0 error** | `lint:i18n`: **0 string non-Indonesia (84 file JSX)** | `npm test`: **37/37 lolos** | `next build`: **24/24 rute statis sukses**.
- Kepatuhan tanpa backend: `app/api` tidak ada, `server/` tidak ada, `.env*` tidak ada, grep SDK backend kosong; `git diff --name-only` hanya `apps/admin/**`.


## Ronde 2 — Penyempurnaan Visual & Fungsional Berbasis Screenshot
### Bagian 1 — Hapus Pencarian Global Topbar & CommandPalette
- Menghapus `CommandPalette.tsx`, kolom pencarian topbar, `Ctrl K`, dan pintasan `Ctrl/Cmd+K`; grep `CommandPalette|Ctrl K|cmdk|global-search` kosong.
- Topbar disusun ulang (52px): kiri hamburger + breadcrumb; kanan lencana kecil `"Mode demo"`, chip dampak, riwayat, tema, notifikasi, profil; mobile hanya hamburger, judul, notifikasi, avatar.

### Bagian 2 — Rebranding Sirkula
- Mengganti seluruh teks tampilan `"Food Rescue"` dan `"ZeroHungry"` / `@zerohungry.id` menjadi `"Sirkula"` / `@sirkula.id` di 24 file tanpa mengubah `@zerohungry/admin` atau kunci `localStorage`.
- Logo sidebar: lencana daun 28px + teks `"Sirkula"` (15px bold) + `"Panel Admin"`; `<title>` format `"Halaman · Sirkula"`; grep `"food rescue"` kosong.

### Bagian 3 — Manajemen Pengguna (`/admin/pengguna`)
- Merombak tata letak: banner demo lebar dihapus (dipindah ke lencana topbar), PageHeader 1 primer (`Tambah Akun`) + 1 sekunder (`⋯ Lainnya`), tab garis-bawah, FilterBar 1 baris tinggi seragam `36px`.
- Tabel sticky header dengan baris 54px, avatar 32px, email/telepon terpisah, wilayah 2 baris, kontribusi `"X disetujui dari Y dikirim"`, 2FA ikon+teks, tombol `"Lihat profil"` + `⋯`, aksi massal melayang.
- Verifikasi screenshot 1440 & 360: menemukan & memperbaiki 3 cacat mobile (topbar sembunyikan riwayat/tema agar judul utuh, format kontribusi kartu, tombol `"Lihat profil"` + `⋮`); 0 overflow, 0 error.

### Bagian 4 — Modal Tambah Bahan & Database Bahan (`/admin/bahan`)
- Menghapus awalan `"+"` pada judul modal (`"Tambah Bahan Pangan Baru"` / `"Ubah Bahan Pangan"`), dan mengganti nama ekspor CSV ke `database-bahan-sirkula.csv`.
- Mengganti thumbnail pisang seragam pada seluruh baris komoditas menjadi lencana ikon kategori berwarna `36×36px` (sesuai kategori komoditas; foto kustom tetap tampil bila diunggah).
- Menambahkan **Panel Informasi Kategori** (`CategoryInfoPanel.tsx`: popover desktop & bottom sheet mobile, animasi 180ms, Esc menutup, statistik live dari store lewat `computeCategoryStats`, contoh bahan klikable, tips penyimpanan, tombol `"Filter tabel ke kategori ini"` & `"Kelola"`) serta **Drawer Detail Bahan**.
- Verifikasi screenshot 1440 & 360: 0 cacat visual, 0 overflow, 0 error.

### Bagian 5 — Moderasi Resep (`/admin/resep/moderasi`)
- Menghapus tombol `"Pilih"` beserta seluruh mode pilih massal, checkbox kartu, `"Pilih semua"`, bar aksi massal melayang, dan dialog konfirmasi massal dari `RecipeModerationPage.tsx`.
- Merapikan toolbar filter menjadi 1 baris lega (`Cari judul atau kontributor` lebar 326px tidak terpotong + `Kategori Surplus` + `Urutkan`).
- Mengubah tab ke gaya garis-bawah (`Semua Resep | Moderasi Kiriman [aktif] | Pedoman Kurasi`) yang sinkron dengan rute aktif.
- Verifikasi screenshot 1440: 0 cacat visual, 0 overflow, 0 error.

### Bagian 6 — Peta Kuliner: Berita Nasional vs Provinsi Terpilih (`/admin/peta-kuliner`)
- Menguji nyata sumber RSS/GDELT dari peramban: Detik Food RSS & Google News RSS Kuliner Indonesia (HTTP 200, CORS aktif, 100% kuliner), ANTARA Lifestyle (HTTP 200, disaring ketat).
- Menambahkan tabel alias 38 provinsi (`lib/data/province-aliases.ts`), penyaring relevansi positif/negatif (`scoreCulinaryRelevance`), deduplikasi (`deduplicateNews`), cache terpisah per provinsi TTL 5 menit (`getNewsCacheKey`), dan fallback kurasi daerah transparan.
- Memperbarui `CulinaryNewsPanel.tsx` (2 tab `"Nasional"` vs `"<Provinsi Terpilih>"`, crossfade 200ms, lencana `Kuliner`/`Pangan`/`Limbah Pangan`, thumbnail 72px) dan menjaga tab berita aktif saat klik provinsi di peta; mencatat agregator server di `docs/BACKEND-DITUNDA.md`.
- Verifikasi screenshot 1440 Jawa Timur vs Jawa Tengah: berita berbeda & 100% kuliner, 0 overflow, 0 error.

### Bagian 7 — Verifikasi Akhir Ronde 2
- Audit overflow produksi penuh 1x (12 rute × 360/768/1440 × terang/gelap = 72 cek): **0 overflow, 0 page error, semua HTTP 200**.
- `tsc --noEmit`: **0 error** | `eslint`: **0 error** | `lint:i18n`: **0 string non-Indonesia (84 file JSX)** | `npm test`: **39/39 lolos** | `next build`: **24/24 rute statis sukses**.
- Grep `CommandPalette|Ctrl K|cmdk|global-search`: **0** | Grep `food rescue` (kode & UI): **0** | Kepatuhan tanpa backend: `app/api` tidak ada, `server/` tidak ada, `.env*` 0 berkas; seluruh perubahan hanya di `apps/admin/**`.


## Penghapusan Modul (2026-11-30)
- Modul **Tantangan & Lencana** (`/admin/gamification`) dan **Laporan & Analitik** (`/admin/analytics`) beserta seluruh item sidebar, tipe, mock data, kamus i18n, dan blok lencana di profil pengguna telah **dihapus total** pada 2026-11-30.
- Rute lama (`/admin/gamification`, `/admin/analytics`, `/admin/tantangan`, `/admin/laporan`) kini dialihkan permanen (`308`) ke `/` (Dasbor) melalui `next.config.ts`.
