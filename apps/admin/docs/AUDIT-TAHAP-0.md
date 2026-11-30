# AUDIT TAHAP 0 — AUDIT AWAL ADMIN PANEL FOOD RESCUE

**Tanggal Audit:** 29 November 2026  
**Branch:** `wahyu/itdev` (`apps/admin`)  
**Cakupan:** Seluruh file rute `apps/admin/app/**`, komponen `apps/admin/components/**`, store/data `apps/admin/lib/**`, dan hasil verifikasi visual/DOM pada `http://localhost:3001`.

---

## 1. DUPLIKASI (Sumber Kebenaran Ganda & Komponen Salinan)

| ID | Temuan Duplikasi | Lokasi Nyata | Sumber Kebenaran Tunggal yang Ditetapkan | Rencana Penggabungan & Tahap | Keparahan |
|---|---|---|---|---|---|
| **A-01** | **Dua arsitektur routing berjalan paralel**: client-side `activeRoute` di `app/page.tsx` (`pengguna`, `bahan`, `resep`, `edukasi`, `peta`, `tantangan`, `laporan`, `pengaturan`) DAN rute App Router terpisah (`/admin/users`, `/admin/resep/*`, `/admin/konten-edukasi`, `/admin/peta-kuliner`, dll.) | `apps/admin/app/page.tsx`, `apps/admin/app/admin/*` | Gunakan rute App Router terstandarisasi + satu shell `AdminLayout` sebagai sumber kebenaran | Konsolidasi navigasi agar tidak ada modul ganda (**Tahap 1–6**) | **Kritis** |
| **A-02** | **Rute ganda Inggris vs Indonesia**: `/admin/education` (`EducationView`) vs `/admin/konten-edukasi` (`EducationManagerPage`); `/admin/culinary-map` (`CulinaryMapView`) vs `/admin/peta-kuliner` (`CulinaryMapPage`); `/admin/moderation` (`ModerationView`) vs `/admin/resep/moderasi` (`RecipeModerationPage`); `/admin/recipes/create` (`RecipeCreateView`) vs `/admin/resep/baru` (`RecipeCreatePage`) | `apps/admin/app/admin/*`, `apps/admin/components/features/*` | Pertahankan versi terbaru (`RecipeModerationPage`, `RecipeCreatePage`, `EducationManagerPage`, `CulinaryMapPage`) dan arahkan/gabungkan rute lama | Hapus/redirect duplikasi saat masing-masing modul dirapikan (**Tahap 2, 3, 4, 6**) | **Kritis** |
| **A-03** | **Tiga mekanisme pencarian terpisah**: Search di Topbar (membuka `CommandPalette` `Ctrl+K`), search input di toolbar masing-masing modul, dan `CommandPalette` | `Topbar.tsx`, `CommandPalette.tsx`, `RecipeModerationPage.tsx`, `EducationManagerPage.tsx`, `IngredientsPage.tsx` | Topbar = navigasi cepat lintas modul (`Ctrl+K`); toolbar halaman = filter tabel/daftar lokal (maks 1 per halaman) | Hapus pencarian ganda di dalam halaman yang sama (**Tahap 2, 3, 6**) | **Sedang** |
| **A-04** | **Tumpang tindih `Aktivitas Terbaru` + `Riwayat Aktivitas` (drawer) + `Log Aktivitas Admin` (drawer) + `Pusat Notifikasi`** | `ActivityFeed.tsx`, `AdminLayout.tsx`, `Topbar.tsx` | Pisahkan tegas: (1) Notifikasi = alert yang perlu tindakan, (2) Log Audit = jejak mutasi immutable, (3) Aktivitas Komunitas = feed non-audit | Rapikan label & alur data agar tidak mengulang item yang sama (**Tahap 2, 6**) | **Tinggi** |
| **A-05** | **Placeholder `AdminSectionPlaceholder` untuk menu `Manajemen Pengguna` di `app/page.tsx`**, padahal `UsersManagementView.tsx` sudah ada di `/admin/users` | `app/page.tsx`, `AdminSectionPlaceholder.tsx`, `UsersManagementView.tsx` | Satu halaman `/admin/pengguna` (dan hubungkan menu sidebar `Manajemen Pengguna` ke modul nyata) | Hapus placeholder pengguna dan gabung ke modul pengguna lengkap (**Tahap 6**) | **Tinggi** |
| **A-06** | **Filter ganda di Konten Edukasi & Moderasi**: chip tab status + dropdown/chip tipe yang tumpang tindih | `EducationManagerPage.tsx`, `RecipeModerationPage.tsx` | Satu bar filter terpadu (search + dropdown kustom + chip status) | Gabungkan ke satu bar filter rapi (**Tahap 2 & 3**) | **Sedang** |

---

## 2. FITUR TIDAK DIBUTUHKAN / DUMMY / DEKORATIF

| ID | Fitur / Elemen | Lokasi Nyata | Masalah | Keputusan | Tahap | Keparahan |
|---|---|---|---|---|---|---|
| **A-07** | **`Prioritas Kurasi` dropdown** (`Surplus Cepat Busuk`, `Volume Surplus Terbesar`, `Mitra Baru`) | `RecipeModerationPage.tsx:539-551` | Mengubah state `priorityMode` tetapi **tidak memengaruhi** urutan atau filter `filteredList` sama sekali | **PERBAIKI**: hubungkan ke logika sorting nyata atau hapus jika redundan dengan `sortBy` | **Tahap 2** | **Tinggi** |
| **A-08** | **Toggle 2FA & Daftar Sesi Perangkat Palsu** (`Chrome 131 • Windows 11`, `Safari • iPhone 15 Pro`) di `ProfileModal` | `ProfileModal.tsx:72-86, 627-655` | Hanya state lokal boolean & array statis; tidak ada TOTP, QR code, recovery code, atau sesi nyata | **PERBAIKI**: ganti dengan flow 2FA TOTP, kode pemulihan, step-up, dan adapter sesi | **Tahap 5** | **Kritis** |
| **A-09** | **Banner `"Mode Demo"` tidak ada pada mutasi klien** | `admin-store.tsx`, `Topbar.tsx`, `UsersManagementView.tsx` | Mutasi tersimpan hanya di `localStorage`/state tetapi terlihat seolah tersimpan ke server | **PERBAIKI**: tampilkan banner `"Mode demo: data belum tersambung ke server"` saat adapter backend belum aktif | **Tahap 3 & 5** | **Tinggi** |
| **A-10** | **`AdminSectionPlaceholder` untuk `Tantangan`, `Laporan`, `Pengaturan`** di `app/page.tsx` | `AdminSectionPlaceholder.tsx` | Menampilkan tombol `"Buka Database Bahan"` dari halaman non-bahan | **SEMBUNYIKAN / ARAHKAN** ke rute modul nyata atau tampilkan status fitur yang jujur | **Tahap 6** | **Sedang** |
| **A-11** | **Chip `"Penyelamatan: 1.240 kg"` di Topbar** | `Topbar.tsx:148` | Angka statis harian tanpa keterkaitan dengan filter periode atau sumber kalkulasi | **PERBAIKI**: beri penjelasan sumber data & periode atau sederhanakan | **Tahap 2** | **Rendah** |

---

## 3. INFORMASI TIDAK JELAS (Ambigu / Tanpa Satuan / Tanpa Rumus)

| ID | Teks / Label Saat Ini | Lokasi | Masalah & Siapa yang Bingung | Perbaikan Konkret | Tahap | Keparahan |
|---|---|---|---|---|---|---|
| **A-12** | `"Nilai Terukur"`, `"Tren periode aktif"`, `"Buka Modul Terkait"` | `app/page.tsx:160-177` (Drawer drill-down StatCard) | Admin/Analis tidak tahu metrik apa yang diukur, periode pembandingnya apa, dan modul mana yang akan dibuka | Ganti dengan nama metrik spesifik, periode pembanding eksplisit (mis. `vs 30 hari sebelumnya`), satuan, dan nama modul tujuan (mis. `Buka Database Bahan →`) | **Tahap 2** | **Tinggi** |
| **A-13** | `"Tandai minimal 1 bahan Surplus untuk menghitung skor reduksi emisi"` | `RecipeCreatePage.tsx` | Pembuat resep/kurator tidak tahu definisi "bahan surplus" dan bagaimana skor dihitung | Jelaskan definisi bahan surplus (bahan sisa layak konsumsi yang diselamatkan) + tampilkan rumus: `Estimasi emisi tercegah = Σ(berat bahan surplus kg × faktor CO₂e bahan)` + ikon info tooltip | **Tahap 2** | **Tinggi** |
| **A-14** | `"~1 kg CO₂e / Resep"` & `"2.84 kg CO2eq"` | `RecipeCreatePage.tsx:226, 804`, `IngredientsPage.tsx:185` | Terlihat seperti angka tetap/karangan; tidak jelas sumber faktor CO₂e-nya | Hitung dinamis dari berat bahan surplus × `carbonFactor` di Database Bahan, dan tampilkan sumber faktor (`Sumber: Database Bahan`) | **Tahap 2** | **Tinggi** |
| **A-15** | `"28 dari 38 Provinsi Terisi (74% Terdata)"` | `CulinaryMapPage.tsx:213` | Operator tidak tahu definisi "terisi" (minimal 1 olahan? atau minimal 3?) | Tambahkan definisi eksplisit lewat tooltip/subtitle (mis. `Terisi = minimal 1 olahan khas terverifikasi`) | **Tahap 4** | **Sedang** |
| **A-16** | `"Prioritas Kurasi: Surplus Cepat Busuk"` | `RecipeModerationPage.tsx:539` | Kurator mengira daftar sudah diurutkan berdasarkan masa simpan kritis, padahal tidak | Hubungkan ke sorting aktual (`spoilage_priority`) dengan indikator batas jam simpan | **Tahap 2** | **Tinggi** |

---

## 4. DESAIN CACAT

| ID | Temuan Desain | Lokasi | Dampak Visual / UX | Perbaikan & Tahap | Keparahan |
|---|---|---|---|---|---|
| **A-17** | **`<select>` native browser** masih dipakai di Moderasi Resep, Tambah Resep, Log Audit, & Preferensi Profil | `RecipeModerationPage.tsx`, `RecipeCreatePage.tsx`, `AdminLayout.tsx`, `ProfileModal.tsx` | Panah bawaan browser tidak seragam antar OS, tidak bisa dicari, dan tidak mendukung keyboard combobox kustom | Ganti dengan komponen `GlassSelect` / `Combobox` kustom (chevron sendiri, tanpa panah native, keyboard penuh) (**Tahap 2**) | **Tinggi** |
| **A-18** | **Toast dapat menutupi kontrol bawah/kanan** & belum ada batas tumpukan eksplisit `max 3` | `ToastProvider.tsx` | Pada mobile/desktop, toast bisa menimpa tombol aksi sticky atau tab | Posisi kanan-bawah (desktop) / atas-tengah di bawah topbar (mobile), tumpukan maks 3, `aria-live="polite"` (**Tahap 2**) | **Tinggi** |
| **A-19** | **`Pilih semua (4)` selalu tampil di toolbar Moderasi** | `RecipeModerationPage.tsx` | Membuat toolbar antrean moderasi terlihat ramai saat tidak melakukan aksi massal | Tampilkan checkbox & `Pilih semua` hanya saat mode `"Pilih"` aktif + bar aksi massal melayang (**Tahap 2**) | **Sedang** |
| **A-20** | **Peralatan masak belum mendukung `+ Tambahkan Peralatan` + ikon spatula/alat dapur** | `RecipeCreatePage.tsx` | Pilihan terbatas, belum ada ikon spesifik per alat (`spatula` → ikon spatula), belum bisa menambah peralatan kustom | Daftar peralatan diperluas, set ikon SVG dapur kustom (`components/icons/kitchen/`), pemetaan kata kunci→ikon, popover pencarian + mini-form tambah peralatan (**Tahap 2**) | **Tinggi** |
| **A-21** | **Konten Edukasi belum mendukung tipe `Video` & jadwal terbit WIB** | `EducationManagerPage.tsx` | Hanya mendukung teks/artikel; tombol `"Buat Konten Baru"` dan filter perlu dirapikan | Tambah tipe `Video` (unggah resumable 50 MB + YouTube/Vimeo `youtube-nocookie`), takarir `.vtt`, status `Draf → Menunggu Tinjauan → Dijadwalkan → Terbit → Diarsipkan`, dan kontrak data ke user (**Tahap 3**) | **Kritis** |

---

## 5. BAHASA NON-INDONESIA & FORMAT LOKAL

| ID | Temuan Non-Indonesia | Lokasi | Contoh Nyata | Perbaikan & Tahap | Keparahan |
|---|---|---|---|---|---|
| **A-22** | **Belum ada kamus i18n terpusat (`id.ts` / `en.ts`) & hook `useT()`** | Seluruh `apps/admin/components/**` | String UI hardcode langsung di JSX | Buat fondasi i18n ringan (`lib/i18n/id.ts`, `en.ts`, `useT()`) + skrip pemeriksa string Inggris di JSX (**Tahap 1**) | **Kritis** |
| **A-23** | **Campuran istilah Inggris di UI, header CSV, & label** | `UsersManagementView.tsx`, `Topbar.tsx`, `AdminLayout.tsx`, `IngredientsPage.tsx` | `"SDG 12.3 Initiative Tracker"`, `"Dashboard"`, `"Role"`, `"Ctrl K"`, `"Food Rescue Admin Panel"`, `"kg CO2eq"`, `"Draft"` | Terjemahkan seluruh teks UI, `aria-label`, placeholder, error, toast, metadata judul tab, dan 403/404 ke Bahasa Indonesia baku sesuai glosarium (**Tahap 1**) | **Tinggi** |
| **A-24** | **Format angka/tanggal/mata uang belum seragam `Intl` `id-ID`** | `RecipeCreatePage.tsx`, `EducationManagerPage.tsx`, `UsersManagementView.tsx` | Beberapa tempat masih format manual atau campuran titik/koma (`2.84 kg`) | Gunakan helper `Intl.NumberFormat('id-ID')` & `Intl.DateTimeFormat('id-ID')` di seluruh modul (**Tahap 1**) | **Sedang** |

---

## 6. STATUS TOMBOL & FITUR SAAT INI

| Modul | Tombol / Kontrol | Status | Catatan |
|---|---|---|---|
| **Topbar** | Pencarian (`Ctrl+K`), Chip Penyelamatan, Log Aktivitas, Toggle Tema, Notifikasi, Profil (`Profil Saya`, `Keluar`) | **Berfungsi penuh (klien)** | Mutasi masih lokal; chip penyelamatan bersifat statis |
| **Dashboard** | Filter Periode Global, `Unduh Rekap` (CSV), `Tambah Batch Bahan`, Klik StatCard/Titik Chart (Drill-down), Chart Pan/Zoom/Brush/Drag | **Berfungsi penuh (klien)** | Label drill-down masih generik (`Nilai Terukur`) |
| **Database Bahan** | Cari, Filter, Tambah/Edit Modal, Hapus, Bulk Delete + Undo, Ekspor CSV | **Berfungsi penuh (klien)** | Memakai `<select>` native |
| **Moderasi Resep** | Tab, Filter Status/Kategori/Urutkan, Bulk Approve/Reject + Undo, Pratinjau, Setujui/Tolak/Revisi | **Setengah** | Dropdown `Prioritas Kurasi` tidak memfilter/mengurutkan; memakai `<select>` native |
| **Tambah Resep** | Judul, Provinsi, Langkah Drag/Reorder, Bahan, Peralatan, Terbitkan/Simpan Draf | **Setengah** | CO₂e masih semi-statis, asal daerah belum combobox 38 provinsi, peralatan kustom & ikon dapur belum ada |
| **Konten Edukasi** | Cari, Filter, Editor Artikel, Simpan Draf/Terbit, Hapus + Undo | **Setengah** | Tipe Video, unggah resumable, `.vtt`, penjadwalan WIB, dan kontrak user belum ada |
| **Peta Kuliner** | Peta MapLibre GL, GeoJSON 38 Provinsi, Klaster Marker, Pencarian, Tambah Olahan | **Berfungsi penuh (klien)** | Definisi `"Provinsi Terisi"` belum dijelaskan; perlu verifikasi tile/fallback & gaya satelit/gelap |
| **Keamanan Akun (Profil)** | Ubah Sandi, Toggle 2FA, Daftar Sesi Perangkat | **Hanya tampilan (dummy)** | 2FA & sesi masih state mock; belum ada TOTP, kode pemulihan, step-up, atau kebijakan NIST |
| **Manajemen Pengguna** | Tabel/Filter/Verifikasi di `/admin/users`, Placeholder di `page.tsx` | **Setengah / Terduplikasi** | Belum ada Reset Sandi aman, Step-up hapus permanen, RBAC route handler, masking UU PDP |
