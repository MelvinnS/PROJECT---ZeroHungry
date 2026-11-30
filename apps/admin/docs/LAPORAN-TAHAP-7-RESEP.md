# Laporan Tahap 7 — Halaman Tambah Resep

## Selesai
- Memperbarui `components/features/recipes/RecipeCreatePage.tsx`:
  - Header ringkas (`PageHeader` 23px, breadcrumb, badge SDG Indonesia) + indikator progres `"X dari 6 bagian lengkap"` + tombol `"Pratinjau Resep"`.
  - Navigasi anchor sticky (`Foto`, `Informasi`, `Bahan`, `Langkah`, `Tinjau`) + ringkasan emisi CO₂e.
  - Tata letak dua kolom proporsional `5/7` (`lg:grid-cols-12`, jarak `16px`).
  - Zona unggah foto maks tinggi `240px` (`max-h-[240px]`), label `"Pangkas"`, Ganti & Hapus Foto.
  - Baris bahan satu baris: handle drag | input autocomplete Database Bahan | jumlah | satuan (`GlassSelect`) | toggle Surplus | menu `⋯` (Geser ke Atas/Bawah, Hapus).
  - Ringkasan bahan satu baris (`"X bahan • Y kg surplus • ±Z kg CO₂e tercegah"`) + tombol info `Rumus` (menggantikan kotak penjelasan panjang).
  - Peralatan masak (`EquipmentPicker` + `lib/kitchen-equipment.ts` + `components/icons/kitchen/index.tsx`): 28 peralatan dikelompokkan Memasak/Persiapan/Penyimpanan, `"+ Tambahkan Peralatan"` dengan pencarian, `"Buat peralatan baru"`, deteksi duplikat, tersimpan di adapter, serta ikon SVG kustom 24px stroke 1.75 (spatula, sutil, wajan, kukusan, cobek, air fryer, dll.) dan pencocokan kata kunci otomatis.
  - Langkah memasak: kartu bernomor, label `"Standar Keamanan Pangan"`, durasi & catatan keamanan, serta tombol `"+ Tambah Langkah Baru"` di bawah daftar.
  - Footer sticky: status simpan otomatis, `"Pratinjau Resep"` (membuka modal tampilan versi pengguna), Batal, Simpan Draf, Terbitkan (menampilkan daftar kekurangan jika belum valid).

## Masih Kurang
- Tidak ada pada tahap ini.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
