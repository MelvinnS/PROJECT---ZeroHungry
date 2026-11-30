# Laporan Tahap 5 — Panel Profil Pengguna Detail & Manajemen Pengguna

## Selesai
- Membuat `components/features/users/UserProfileDrawer.tsx` (drawer kanan 560px desktop / sheet penuh mobile) yang dibuka lewat klik nama pengguna atau tombol `"Profil"`.
- Header drawer: avatar, nama, peran, badge status, ID, tanggal bergabung, terakhir aktif, dan aksi cepat (`Ubah`, `Reset Sandi`, `Nonaktifkan/Aktifkan`, menu `⋯` untuk kirim ulang undangan, tangguhkan dengan alasan + durasi, ekspor data pribadi JSON/CSV, permintaan UU PDP, dan hapus permanen).
- 5 Tab lengkap:
  1. **Identitas**: unggah avatar, sunting inline (nama lengkap, nama tampilan, email + badge terverifikasi, `PhoneInput`, tanggal lahir/gender opsional, alamat `WilayahPicker` hingga kecamatan lazy, organisasi, bio), masking data sensitif + tombol `"Tampilkan Data Sensitif"` tercatat di Log Audit.
  2. **Peran & Akses**: peran aktif, daftar izin efektif, status 2FA, riwayat perubahan peran.
  3. **Kontribusi**: resep dikirim/disetujui/ditolak, lencana, jejak penyelamatan (kg), serta pratinjau/verifikasi dokumen NIB & sertifikat mitra.
  4. **Aktivitas & Keamanan**: sesi aktif berlabel `"Simulasi"`, riwayat percobaan gagal, tombol `"Keluarkan semua sesi"`.
  5. **Catatan & Riwayat**: tambah catatan internal admin, filter log audit khusus pengguna, ekspor CSV.
- Pembaruan tabel pengguna (`UsersManagementView.tsx`): baris kompak (±44px), avatar 28px, kolom dapat diatur (`Kolom`), filter 2FA, aksi massal (ubah peran massal, kirim notifikasi simulasi, ekspor terpilih, tangguhkan massal), dan modal `Impor CSV` dengan pratinjau + validasi baris + laporan galat.

## Masih Kurang (Ditunda ke Backend — lihat `docs/BACKEND-DITUNDA.md`)
- Pencabutan sesi/token JWT nyata di server, pengiriman email undangan/reset sandi SMTP, penyimpanan berkas dokumen NIB/sertifikat di object storage, dan penyimpanan audit log append-only di database.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
