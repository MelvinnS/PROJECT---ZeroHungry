# Laporan Tahap 7 — Penyempurnaan Halaman Tambah Resep

## Selesai
- Menambahkan indikator progres kelengkapan (`"X dari 6 bagian lengkap"`) di header dan navigasi anchor sticky (`Foto`, `Informasi`, `Bahan`, `Langkah`, `Tinjau`) pada `RecipeCreatePage.tsx`.
- Mengatur tata letak dua kolom proporsi 5/7 (`lg:col-span-5` dan `lg:col-span-7`, jarak 16px) dengan zona unggah foto maks tinggi `240px` serta label kontrol Bahasa Indonesia (`Pangkas`, `Ganti Foto`, `Pilih Foto`).
- Menyederhanakan baris bahan menjadi satu baris (`handle | nama autocomplete DB | jumlah | satuan | toggle Surplus | menu ⋯` untuk Naik/Turun/Hapus) dan mengganti kotak penjelasan panjang dengan ringkasan satu baris (`"X bahan • Y kg surplus • ±Z kg CO₂e tercegah"`) + tombol info rumus.
- Mempertahankan `EquipmentPicker` dengan 28 peralatan (Memasak/Persiapan/Penyimpanan), `"+ Tambahkan Peralatan"` tersimpan di adapter, dan ikon SVG kustom 24px stroke 1,75 di `components/icons/kitchen/`.
- Menambahkan tombol `"+ Tambah Langkah Baru"` juga di bawah daftar langkah, mengganti label `"Standar Food Safety"` menjadi `"Standar Keamanan Pangan"`.
- Menambahkan tombol `"Pratinjau Resep"` (modal tampilan versi pengguna) pada header & footer sticky serta daftar kekurangan validasi eksplisit saat tombol `"Terbitkan Resep"` diklik sebelum lengkap.

## Masih Kurang
- Tidak ada pada tahap ini.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
