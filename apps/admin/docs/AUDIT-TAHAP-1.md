# AUDIT TAHAP 1 — BAHASA INDONESIA PENUH & FONDASI i18n

**Tanggal:** 30 November 2026  
**Branch:** `wahyu/itdev` (`apps/admin`)  
**Status Tahap:** Selesai & Terverifikasi

---

## 1. Ringkasan Perubahan
1. **Fondasi i18n Ringan (`apps/admin/lib/i18n/`)**:
   - [`id.ts`](../lib/i18n/id.ts) sebagai kamus utama Bahasa Indonesia baku sesuai glosarium (`Dasbor, Pengguna, Mitra, Relawan, Bahan, Resep, Kurasi, Moderasi, Ekspor, Unggah, Simpan Draf, Terbitkan, Urungkan, Batal`).
   - [`en.ts`](../lib/i18n/en.ts) dengan struktur kunci identik dan [`index.ts`](../lib/i18n/index.ts) berisi hook `useT()` serta formatter `Intl` lokal `id-ID` (`formatNumberID`, `formatCurrencyID`, `formatDateID`, `formatRelativeTimeID`).
2. **Layer Data Adapter & Banner Mode Demo**:
   - [`apps/admin/lib/data/local-adapter.ts`](../lib/data/local-adapter.ts) menyediakan interface async `AdminDataAdapter<T>` untuk menggantikan akses langsung ke depannya.
   - [`AdminLayout.tsx`](../components/layout/AdminLayout.tsx) menampilkan banner status `"Mode demo: data tersimpan di peramban ini (belum tersambung ke server)."`
3. **Skrip Pemeriksa `lint:i18n`**:
   - [`apps/admin/scripts/lint-i18n.ts`](../scripts/lint-i18n.ts) memeriksa 73 file JSX/TSX di `app/` & `components/` dan menggagalkan build bila ada kata UI Inggris terlarang.
4. **Terjemahan Menyeluruh**:
   - Metadata `layout.tsx`, halaman error `not-found.tsx` & `403/page.tsx`, `HeroSection.tsx` (`Pemantau Inisiatif SDG 12.3`), `Sidebar.tsx` (`Panel Admin`, `Dasbor`), `EducationManagerPage.tsx` (`Draf`, `Simpan Draf`, `Jadikan Draf`), `RecipeCreatePage.tsx` (`Simpan Draf`), `StatusBadge.tsx`, `UsersManagementView.tsx` (`Peran Akun`, header CSV `Peran`), `AdminNavbar.tsx`, `AdminShell.tsx`, `AdminSidebar.tsx`, `AdminSectionPlaceholder.tsx`, `ComingSoon.tsx`.
5. **Konsolidasi Rute & Navigasi Tunggal (Next.js App Router)**:
   - Menambahkan rute Indonesia [`/admin/pengguna`](../app/admin/pengguna/page.tsx) dan [`/admin/bahan`](../app/admin/bahan/page.tsx).
   - Menambahkan redirect permanen **308** di [`next.config.ts`](../next.config.ts) untuk `/admin/moderation` → `/admin/resep/moderasi`, `/admin/recipes/create` → `/admin/resep/baru`, `/admin/education` → `/admin/konten-edukasi`, `/admin/culinary-map` → `/admin/peta-kuliner`, dan `/admin/users` → `/admin/pengguna`.
   - Mengubah [`admin-store.tsx`](../lib/admin-store.tsx) agar `navigate()` menggunakan `useRouter().push()` dan `activeRoute` diturunkan dari `usePathname()`, serta menghapus duplikasi switching modul di [`app/page.tsx`](../app/page.tsx).
6. **Perbaikan Informasi (`A-12`, `A-07`, `A-03`)**:
   - Drawer drill-down StatCard di [`app/page.tsx`](../app/page.tsx) kini menampilkan ringkasan metrik spesifik, pembanding eksplisit sesuai periode aktif, rincian per kategori, dan tombol modul tujuan yang jelas (tanpa label generik `"Nilai Terukur"` / `"Buka Modul Terkait"`).
   - Dropdown `"Prioritas Kurasi"` di [`RecipeModerationPage.tsx`](../components/features/recipes/RecipeModerationPage.tsx) kini benar-benar mengurutkan antrean (`Surplus Cepat Busuk` → `spoilagePriority`, `Volume Surplus Terbesar` → `surplusGrams`, `Mitra Baru` → belum terverifikasi/baru) dan tombol pratinjau ganda dihapus.

---

## 2. Bukti Verifikasi
- `npm run lint:i18n`: **0 string non-Indonesia** di 73 file JSX.
- `npm test` (`__tests__/admin-ui.test.ts`): **16/16 pass, 0 fail** (termasuk test kamus `id/en` & formatter `Intl` `id-ID`).
- `tsc --noEmit` & `npm run lint`: **0 error, 0 warning**.
- `npm run build`: **25/25 rute statis** sukses (termasuk `/admin/pengguna` & `/admin/bahan`).
- Redirect `308` (`/admin/moderation`, `/admin/recipes/create`, `/admin/education`, `/admin/culinary-map`, `/admin/users`): **5/5 mengembalikan HTTP 308**; seluruh 8 rute utama Indonesia mengembalikan **HTTP 200**.
- `npm run audit:overflow` (3× beruntun pada `360x800`, `768x1024`, `1440x900`, terang & gelap, semua menu & state): **Run 1: 0, Run 2: 0, Run 3: 0** (`flaky = 0`).
- `npm run verify:visual`: **180 screenshot**, **0 console/page error**.

---

## 3. Catatan Audit (Untuk Tahap Berikutnya)
- **Masih kurang**: Penyesuaian UI Tahap 2 (Toast non-blocking, Select/Combobox kustom, `+ Tambahkan Peralatan` + ikon spatula SVG, kalkulasi dinamis rumus CO₂e di Tambah Resep, koneksi `Prioritas Kurasi` di Moderasi), Tahap 3 (Konten Video Edukasi + kontrak user), Tahap 4 (penyempurnaan peta & definisi provinsi terisi), Tahap 5 (Keamanan 2FA simulasi bertag `"Simulasi"` + step-up), Tahap 6 (Manajemen Pengguna lengkap + konsolidasi rute).
- **Desain masih jelek**: `<select>` native masih dipakai di Moderasi & Tambah Resep (akan diganti di Tahap 2).
- **Informasi masih tidak jelas**: Label drill-down `"Nilai Terukur"` dan `"~1 kg CO₂e / Resep"` akan diperjelas di Tahap 2.
- **Tidak bisa diverifikasi**: Integrasi server/Supabase nyata (ditunda sesuai arahan).
