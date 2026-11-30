# Laporan Tahap 3 — Wilayah Indonesia Lengkap (`WilayahPicker`)

## Selesai
- Mengunduh dan mengonversi dataset terbuka Kemendagri (`cahyadsn/wilayah`, MIT License) menjadi data statis di `lib/data/wilayah/`:
  - 7 kelompok region: Sumatera, Jawa, Bali & Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Papua.
  - 38 provinsi lengkap (termasuk Papua Selatan `93`, Papua Tengah `94`, Papua Pegunungan `95`, Papua Barat Daya `96`) dengan kode Kemendagri & ibu kota.
  - 514 kabupaten/kota dengan kode Kemendagri (`lib/data/wilayah/regencies.ts`).
  - 7.285 kecamatan dipecah ke 514 file JSON statis terpisah (`public/data/wilayah/kecamatan/<kode>.json`) dengan *lazy-load* dan cache memori.
- Mencatat sumber, lisensi MIT, dan tanggal konversi di `apps/admin/docs/SUMBER-DATA-WILAYAH.md`.
- Membuat komponen tunggal `components/ui/WilayahPicker.tsx`:
  - Mode `single`: dropdown berjenjang Region -> Provinsi -> Kab/Kota -> Kecamatan (lazy), anak otomatis dikosongkan saat induk berubah, tombol "Hapus pilihan", portal aman dari scroll modal, navigasi keyboard, virtualisasi ringan.
  - Mode `multi`: filter multi-pilih 38 provinsi dengan tab 7 region, pencarian, chip yang dapat dihapus.
- Mengganti daftar wilayah lama pada tabel pengguna (`UsersManagementView.tsx`), seed pengguna (`lib/users-data.ts`), serta modal Tambah/Ubah Akun (`UserModals.tsx`) agar menyimpan `provinceCode` + `regencyCode` Kemendagri.

## Masih Kurang
- Integrasi `WilayahPicker` pada Edit Daerah & Tambah Olahan Khas di Peta Kuliner akan diselesaikan penuh pada Tahap 8 bersama pembaruan Peta Kuliner.

## Keputusan Butuh Persetujuan
- Tidak ada; dataset terbuka Kemendagri berlisensi MIT berhasil diunduh dan diverifikasi (38 provinsi, 514 kab/kota, 7.285 kecamatan).
