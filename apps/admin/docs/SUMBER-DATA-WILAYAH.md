# Sumber Data Wilayah Administratif Indonesia

Dokumen ini mencatat sumber, lisensi, dan struktur data wilayah administratif Indonesia yang digunakan secara statis di `apps/admin` (Mode Demo Tanpa Backend).

## Sumber Dataset
- **Repositori**: `cahyadsn/wilayah` (https://github.com/cahyadsn/wilayah)
- **Berkas sumber**: `db/wilayah.sql` (mengacu pada kode wilayah administratif Kementerian Dalam Negeri Republik Indonesia / Kepmendagri 38 provinsi)
- **Lisensi**: MIT License (https://github.com/cahyadsn/wilayah/blob/master/LICENSE)
- **Tanggal unduh & konversi**: 30 November 2026

## Cakupan Data
- **Kelompok Region**: 7 (Sumatera, Jawa, Bali & Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Papua)
- **Provinsi**: 38 provinsi (termasuk provinsi pemekaran: `93` Papua Selatan, `94` Papua Tengah, `95` Papua Pegunungan, `96` Papua Barat Daya), dilengkapi kode Kemendagri dan ibu kota provinsi.
- **Kabupaten/Kota**: 514 kabupaten/kota dengan kode Kemendagri (format `XX.YY`).
- **Kecamatan**: 7.285 kecamatan yang dipecah ke 514 berkas JSON statis terpisah (`apps/admin/public/data/wilayah/kecamatan/<kode-kab-kota>.json`) untuk pemuatan malas (*lazy-load*) per kabupaten/kota agar tidak membebani bundel JavaScript awal.

## Lokasi Berkas
- `apps/admin/lib/data/wilayah/provinces.ts` — daftar 38 provinsi + region + ibu kota
- `apps/admin/lib/data/wilayah/regencies.ts` — daftar 514 kabupaten/kota
- `apps/admin/lib/data/wilayah/index.ts` — fungsi pencarian, lookup, dan loader kecamatan
- `apps/admin/public/data/wilayah/kecamatan/*.json` — 514 berkas kecamatan per kabupaten/kota
