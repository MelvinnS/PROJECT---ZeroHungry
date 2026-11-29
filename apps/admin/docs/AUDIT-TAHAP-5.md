# Laporan Audit Tahap 5 — Autentikasi Simulasi, TOTP RFC 6238, NIST 800-63B & Keamanan

Tanggal: 30 November 2026  
Branch: `wahyu/itdev`  
Cakupan: `apps/admin/**` (Mode Demo Klien; tanpa backend/Supabase)

## 1. Ringkasan Implementasi
- **Adapter `lib/auth/` (`types.ts`, `demo-adapter.ts`)**:
  - Interface lengkap (`masuk`, `keluar`, `ubahSandi`, `daftarkan2FA`, `verifikasi2FA`, `kodePemulihan`, `sesi`, `stepUp`, `keluarPerangkatLain`, `perpanjangSesi`, `aturWajib2FA`).
  - Banner `"Mode demo: autentikasi simulasi, bukan keamanan sungguhan"` tampil jelas di `/admin/masuk`, `SecurityTabPanel`, dan `StepUpModal`.
- **TOTP Nyata di Klien (`lib/auth/totp.ts`, `lib/auth/qr-svg.ts`)**:
  - Implementasi RFC 6238 menggunakan Web Crypto API (`HMAC-SHA1`, periode 30 detik, 6 digit, window ±1 langkah) — teruji dengan test vector RFC 6238 (`287082` pada `t = 59s`).
  - Generator QR SVG murni (tanpa dependensi eksternal) untuk URI `otpauth://` + kunci manual Base32 + 10 kode pemulihan sekali pakai (salin, unduh `.txt`, cetak).
- **Alur Masuk 3 Langkah (`/admin/masuk`)**:
  - Langkah 1: Email + kata sandi (error generik `"Email atau kata sandi tidak valid."`, lockout simulasi 5× gagal selama 60 detik).
  - Langkah 2: Kode TOTP 6 digit.
  - Langkah 3: Kode pemulihan sekali pakai.
- **Kebijakan Sandi NIST SP 800-63B (`lib/profile-validation.ts`)**:
  - Minimal 8 karakter (disarankan 12+ karakter), tanpa aturan komposisi memaksa, cek daftar sandi umum (`COMMON_WEAK_PASSWORDS`), larang sama/mengandung nama atau email, indikator kekuatan heuristik, tombol lihat/sembunyikan, dan `autocomplete="new-password"`.
- **Step-Up & Idle Timeout**:
  - `StepUpModal` (berlaku 5 menit) melindungi ubah sandi, nonaktifkan 2FA, dan ekspor data pengguna (`UsersManagementView.tsx`).
  - `IdleSessionWatcher` dipasang di `AdminLayout.tsx` (timeout 30 menit dengan peringatan & tombol `"Perpanjang Sesi"`).
- **Tab Keamanan Profil Saya (`SecurityTabPanel.tsx` & `ProfileModal.tsx`)**:
  - Menghapus data sesi palsu (`"iPhone 15 Pro"`), menampilkan sesi nyata dari store demo, tombol `"Keluar dari perangkat lain"`, dan kebijakan Super Admin `"Wajibkan 2FA untuk semua admin"`.
- **Kontrak & Matriks OWASP ASVS L1**:
  - Ditulis di `apps/admin/docs/kontrak/panduan-auth.md`.
