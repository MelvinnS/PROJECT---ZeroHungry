# AUDIT TAHAP 2 — MODERASI & TAMBAH RESEP, SELECT KUSTOM, TOAST, PERALATAN + IKON DAPUR

**Tanggal:** 30 November 2026  
**Branch:** `wahyu/itdev` (`apps/admin`)  
**Status Tahap:** Selesai & Terverifikasi

---

## 1. Perbaikan Sebelum vs Sesudah

| Area | Sebelum | Sesudah |
|---|---|---|
| **Toast** ([`ToastProvider.tsx`](../components/ui/ToastProvider.tsx)) | Posisi atas-tengah / kanan-atas, maks 4 item, berpotensi menutup kontrol topbar | Kanan-bawah (desktop) / atas-tengah di bawah topbar `60px` (mobile), tumpukan maks 3 (`slice(-2)`), `aria-live="polite"` |
| **`<select>` Kustom** ([`GlassSelect.tsx`](../components/ui/GlassSelect.tsx)) | `<select>` native dengan panah bawaan OS | Komponen `GlassSelect` kustom (chevron sendiri, mode `searchable`, keyboard penuh `ArrowUp`/`ArrowDown`/`Enter`/`Escape`, surface solid `0.98`) dipakai di Moderasi, Tambah Resep, Database Bahan, Modal Bahan, Peta Kuliner, dan Log Audit |
| **Moderasi Resep** ([`RecipeModerationPage.tsx`](../components/features/recipes/RecipeModerationPage.tsx)) | `"Pilih semua"` selalu tampil, footer pratinjau tidak sticky | Tombol `"Pilih"` mengaktifkan mode pilih + bar aksi massal melayang; footer aksi panel kanan `sticky bottom-0` 2 kolom di layar sempit; Setujui/Tolak/Revisi tercatat di Log Audit dengan alasan |
| **Tambah Resep** ([`RecipeCreatePage.tsx`](../components/features/recipes/RecipeCreatePage.tsx)) | Kotak foto kosong 4:3 besar, CO₂e semi-statis, asal daerah input bebas, panah naik/turun ramai | Zona kosong `160px`, `4:3` saat ada foto + crop zoom; CO₂e dihitung nyata dari Database Bahan (`0,34 kg CO₂e` untuk 400g Pisang Cavendish) + rumus & definisi `"bahan surplus"` + tooltip; combobox 38 provinsi + `"Lainnya"`; menu `"⋯"` pada langkah |
| **Peralatan Masak + Ikon** ([`EquipmentPicker.tsx`](../components/features/recipes/EquipmentPicker.tsx), [`kitchen/index.tsx`](../components/icons/kitchen/index.tsx)) | Daftar statis terbatas tanpa ikon alat khusus | 28+ peralatan dikelompokkan (`Memasak`, `Persiapan`, `Penyimpanan`), set ikon SVG dapur kustom (`spatula`, `sutil`, `wajan`, `kukusan`, `cobek`, `air-fryer`, dll.) dengan gaya seragam (`24px`, `stroke 1.75`, `currentColor`), pemetaan kata kunci→ikon otomatis, pemilih ikon manual, + mini-form `"Buat peralatan baru"` dengan deteksi duplikat |

---

## 2. Bukti Verifikasi
- `npm run lint:i18n`: **0 string non-Indonesia** di 78 file JSX.
- `npm test` (`__tests__/admin-ui.test.ts`): **17/17 pass, 0 fail** (termasuk test pemetaan ikon spatula/wajan & validasi duplikat peralatan).
- `tsc --noEmit` & `npm run lint`: **0 error, 0 warning**.
- `npm run build`: **25/25 rute statis** sukses.
- `npm run audit:overflow` (3× beruntun pada `360x800`, `768x1024`, `1440x900`, terang & gelap, semua menu & state): **Run 1: 0, Run 2: 0, Run 3: 0** (`flaky = 0`).
- `npm run verify:visual`: **204 screenshot**, **0 console/page error** (inspeksi langsung pada `tahap2-moderasi-1440x900-light.png`, `tahap2-moderasi-360x800-dark.png`, `tahap2-resep-baru-1440x900-light.png`, `tahap2-resep-baru-360x800-dark.png`).

---

## 3. Kekurangan Tersisa & Rekomendasi Lanjutan
- **Masih kurang**: Konten Video Edukasi & jadwal terbit WIB (**Tahap 3**), definisi `"Provinsi Terisi"` & penyempurnaan peta (**Tahap 4**), simulasi 2FA TOTP & step-up (**Tahap 5**), Manajemen Pengguna lengkap (**Tahap 6**), serta beberapa `<select>` di view legacy (`EducationManagerPage`, `ProfileModal`, `UsersManagementView`) akan dirapikan bersamaan di **Tahap 3, 5, 6**.
- **Tidak bisa diverifikasi**: Persistence server-side Supabase untuk peralatan kustom & moderasi resep (ditunda sesuai arahan mode demo klien).
