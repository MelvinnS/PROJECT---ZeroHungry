# Laporan Tahap 7 — Halaman Tambah Resep

## Selesai
- Memperbarui `components/features/recipes/RecipeCreatePage.tsx`:
  - Header ringkas + indikator progres kelengkapan (`"X dari 6 bagian lengkap"`) + tombol `"Pratinjau Resep"` + navigasi anchor sticky (`Foto`, `Informasi`, `Bahan`, `Langkah`, `Tinjau`).
  - Tata letak 2 kolom seimbang 5/7 (`lg:grid-cols-12`: kiri `col-span-5`, kanan `col-span-7`, jarak `16px`).
  - Zona unggah foto maksimal tinggi `240px` dengan aksi Ganti, Hapus, dan Pangkas (Bahasa Indonesia penuh).
  - Baris bahan satu baris (`handle | nama autocomplete Database Bahan | jumlah | satuan | Surplus | menu ⋯ Naik/Turun/Hapus`) + ringkasan satu baris (`"X bahan • Y kg surplus • ±Z kg CO₂e tercegah"`) + ikon info rumus & sumber.
  - Peralatan masak memakai `EquipmentPicker` (28 peralatan Memasak/Persiapan/Penyimpanan, `"+ Tambahkan Peralatan"`, buat kustom tanpa duplikat, tersimpan lewat adapter, ikon SVG kustom 24px stroke 1.75 di `components/icons/kitchen/`).
  - Daftar langkah bernomor dengan durasi & catatan keamanan pangan (`"Standar Keamanan Pangan"`), serta tombol `"+ Tambah Langkah Baru"` juga di bawah daftar.
  - Footer sticky dengan status simpan otomatis, `"Pratinjau Resep"` (modal tampilan versi pengguna), Batal, Simpan Draf, Terbitkan (menampilkan daftar kekurangan jika belum valid).

## Masih Kurang
- Tidak ada pada tahap ini.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
