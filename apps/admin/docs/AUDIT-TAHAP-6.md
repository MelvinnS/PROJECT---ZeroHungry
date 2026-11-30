# Laporan Audit Tahap 6 — Manajemen Pengguna (`/admin/pengguna`), RBAC, Log Audit & Privasi (UU PDP)

Tanggal: 30 November 2026  
Branch: `wahyu/itdev`  
Cakupan: `apps/admin/**` (Mode Demo Klien)

## 1. Ringkasan Implementasi
- **Halaman `/admin/pengguna` (`UsersManagementView.tsx`, `UserModals.tsx`, `lib/users-data.ts`)**:
  - Menggunakan pola `GlassModal`, `GlassButton`, `GlassSelect`, `GlassPopover`, tema hijau Food Rescue, dan Bahasa Indonesia penuh.
  - **42 pengguna** dari adapter lokal (`managedUsersAdapter`) lengkap dengan avatar/inisial, nama+email, peran (`Relawan`, `Mitra Usaha`, `Kurator`, `Editor`, `Admin`), wilayah, kontribusi nyata (`resepDikirim`/`resepDisetujui`), status (`Aktif`, `Nonaktif`, `Ditangguhkan`, `Menunggu Verifikasi`), terakhir aktif, cari, filter multi-kriteria, urut, paginasi, pilih massal, ekspor CSV, kartu mobile, serta state skeleton/empty/error.
  - **Tambah Akun**: foto, nama, email, telepon (`+62`), peran, organisasi/wilayah, dengan opsi aman `"Kirim Undangan Email"` (pratinjau templat) atau `"Sandi Sementara Acak"` (`crypto.getRandomValues`, tampil sekali, salin, wajib ganti, kedaluwarsa 24 jam).
  - **Ubah Profil & Reset Sandi**: perubahan peran memerlukan alasan + `StepUpModal`; reset sandi mendukung kirim tautan (default) atau sandi sementara + indikator kekuatan + lihat/sembunyikan + `StepUpModal` + Log Audit (admin tidak pernah melihat sandi pengguna yang ada).
  - **Nonaktifkan / Hapus**: rekomendasi `"Nonaktifkan Akun"`, hapus permanen hanya bila mengetik nama persis + `StepUpModal` dengan dampak dihitung dari jumlah resep nyata pengguna.
  - **Verifikasi Mitra**: pratinjau NIB/sertifikat contoh, setujui/tolak + alasan, dan riwayat.
- **RBAC Terpusat (`lib/rbac/index.ts`, `lib/rbac/use-rbac.ts`) & Halaman `/admin/roles` (`RolesView.tsx`)**:
  - Matriks `6 Peran × 19 Izin` (`Super Admin`, `Kurator Resep`, `Verifikator Mitra`, `Editor Konten`, `Analis`, `Hanya-Lihat`) terhubung ke `Sidebar.tsx`, tombol UI, dan `guardUserAction` di adapter.
  - Catatan jelas bahwa di mode demo penegakan berjalan di klien, sedangkan penegakan server didokumentasikan di `docs/kontrak/panduan-auth.md`.
- **Log Audit Immutable, Privasi (UU PDP) & Templat Notifikasi**:
  - Tab Log Audit (`userAuditAdapter`) menampilkan siapa, aksi, target, sebelum→sesudah, waktu, dengan filter & ekspor CSV tanpa opsi ubah/hapus dari UI.
  - Masking email/telepon (`maskEmail`/`maskPhone`) kecuali memiliki izin `pengguna:lihat_kontak_penuh`, ekspor data pribadi satu pengguna (JSON), alur permintaan hapus data UU PDP (anonimasi + jejak audit), dan 5 pratinjau templat notifikasi Bahasa Indonesia.
