# Laporan Tahap 7 — Halaman Tambah Resep

## Selesai
- Header ringkas (judul 23px, breadcrumb Indonesia, badge SDG 12.3) + indikator progres kelengkapan (`"X dari 6 bagian lengkap"`) + navigasi anchor sticky (`Foto`, `Informasi`, `Bahan`, `Langkah`, `Tinjau`).
- Tata letak 2 kolom 5/7 (`lg:grid-cols-12` -> `lg:col-span-5` dan `lg:col-span-7`, jarak `16px`).
- Zona unggah foto maks tinggi `240px`: kosong ringkas dengan tombol `"Pilih Foto"`; terisi menampilkan foto + kontrol `Pangkas`, `Ganti Foto`, dan `Hapus`.
- Daftar bahan satu baris (`handle | nama autocomplete Database Bahan | jumlah | satuan | toggle Surplus | menu ⋯ Naik/Turun/Hapus`) + ringkasan satu baris (`"X bahan • Y kg surplus • ±Z kg CO₂e tercegah"`) + ikon info rumus & sumber.
- Peralatan masak memakai `EquipmentPicker` dengan 28 peralatan dikelompokkan (Memasak / Persiapan / Penyimpanan), `"+ Tambahkan Peralatan"` tersimpan lewat adapter, dan ikon SVG kustom 24px stroke 1.75 di `components/icons/kitchen/`.
- Langkah memasak bernomor dengan baris sekunder durasi + `"Standar Keamanan Pangan"` + tombol `"+ Tambah Langkah Baru"` juga tersedia di bawah daftar.
- Footer sticky dengan status simpan otomatis, `"Pratinjau Resep"` (modal tampilan versi pengguna), `Batal`, `Simpan Draf`, dan `Terbitkan Resep` (menampilkan daftar kekurangan saat belum valid).

## Masih Kurang
- Tidak ada pada tahap ini.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
