# Laporan Tahap 4 — PhoneInput Semua Negara

## Dependency Baru (Khusus `apps/admin`)
| Paket | Versi | Lisensi | Catatan Ukuran |
| --- | --- | --- | --- |
| `libphonenumber-js` | `1.13.17` | MIT | ~145 KB min (~52 KB gzip) termasuk metadata negara & contoh |
| `flag-icons` | `7.6.0` | MIT | 0 KB di JS bundle (271 bendera SVG 4×3 disalin ke `public/flags/` dan *lazy-loaded*) |

Catatan lockfile: `package-lock.json` di root **tidak diubah**. Untuk menyinkronkan lockfile root nanti, jalankan `npm install` di root repo.

## Selesai
- Membuat `lib/phone-utils.ts` dengan seluruh negara/wilayah (`getCountries()`), nama Bahasa Indonesia (`Intl.DisplayNames('id')`), urutan "Negara Populer" (ID, MY, SG, BN, TL, PH, TH, AU, SA, JP, KR, US, GB) lalu A–Z, pencarian (nama ID/EN, ISO, kode panggil), pembuangan `0` di depan (`0812` -> `+62 812`), deteksi negara saat tempel nomor internasional, placeholder contoh per negara, penyimpanan E.164, dan pesan validasi Bahasa Indonesia.
- Membuat `components/ui/PhoneInput.tsx`: tombol bendera SVG + kode panggil, popover portal (maks 320px), keyboard Panah/Enter/Esc, ARIA combobox + `aria-invalid`, default Indonesia + simpan pilihan terakhir di `localStorage`.
- Mengintegrasikan `PhoneInput` di `AddUserModal`, `EditUserModal`, `ProfileModal`, dan `lib/profile-validation.ts`.
- Memperbaiki tampilan tabel pengguna (email & nomor terformat internasional dua baris rapi + tooltip) dan lebar penuh `GlassSelect` Peran Akun.
- Menambahkan unit test `__tests__/phone-and-wilayah.test.ts` (semua lolos).

## Masih Kurang
- Integrasi `PhoneInput` pada Drawer Profil Pengguna detail akan ditambahkan pada Tahap 5.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
