# Laporan Tahap 6 — Database Bahan & Kategori Kustom

## Selesai
- Memperbaiki tabel Database Bahan (`IngredientsPage.tsx`): menghapus 3 sel checkbox nyasar di tengah baris dan menggunakan definisi kolom tunggal `INGREDIENT_TABLE_COLUMNS` (8 kolom sejajar: `Pilih | Komoditas (foto 36px, nama, SKU) | Kategori | Umur Simpan | Suhu | Porsi/kg | Jejak Karbon | Aksi`).
- Menyelaraskan format `id-ID` (`5,4 Hari`, `2,84 kg CO₂e`, `3,2 porsi/kg`), angka tanpa patah baris (`whitespace-nowrap tabular-nums`), catatan panjang ellipsis + tooltip, breadcrumb Bahasa Indonesia penuh, dan 4 kartu ringkasan kompak dengan tooltip definisi.
- Menyediakan 23 kategori bawaan lengkap (ikon + warna) di `lib/data/ingredient-categories.ts` tersimpan via adapter localStorage.
- Membangun `CategoryCombobox.tsx` (dropdown via `createPortal` agar tidak terpotong scroll modal) dengan `"+ Tambah kategori baru"` selalu di dasar dan `"+ Buat kategori '<teks>'"` saat pencarian kosong, mini-form nama 3–40 karakter + ikon + warna + induk opsional, serta deteksi duplikat tanpa peduli huruf/spasi.
- Menambahkan modal `"Kelola Kategori"` yang menolak penghapusan kategori yang masih dipakai dan menawarkan pemindahan bahan ke kategori pengganti.
- Mengubah input `"Umur Simpan"` di `IngredientFormModal.tsx` menjadi angka + satuan (`hari` / `minggu` / `bulan`).
- Menambahkan unit test `__tests__/ingredients-categories.test.ts` (semua lolos).

## Masih Kurang
- Tidak ada pada tahap ini.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
