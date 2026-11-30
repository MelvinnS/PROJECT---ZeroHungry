# Laporan Audit Tahap 3 — Konten Edukasi & Video Edukasi

Tanggal: 30 November 2026  
Branch: `wahyu/itdev`  
Cakupan: `apps/admin/**` (Mode Demo Klien, tanpa backend/Supabase)

## 1. Ringkasan Perubahan
- **Perbaikan UI & Aksesibilitas**:
  - Tombol `"Buat Konten Baru"` dipastikan satu baris (`whitespace-nowrap shrink-0`).
  - Judul kartu konten menggunakan `line-clamp-2` dengan ellipsis yang rapi.
  - Seluruh `<select>` bawaan di halaman Edukasi diganti dengan `GlassSelect` (termasuk filter tipe+status yang digabung dalam satu bar).
  - Status autosave/simpan lokal jelas dan dilengkapi guard `beforeunload` + dialog konfirmasi saat ada perubahan belum disimpan.
- **Tipe Konten `"Video"`**:
  - **Unggah File (`mp4`/`webm`/`mov`, maks 50 MB)**: validasi MIME nyata via header magic-bytes (`detectRealVideoMime`), progress bar + tombol `"Batalkan"`, penyimpanan Blob di IndexedDB (`lib/data/media.ts`), pratinjau lewat object URL, ekstraksi durasi otomatis, tangkap thumbnail frame via `<canvas>` + unggah thumbnail kustom, takarir `.vtt`, bahasa (`id`/`en`), transkrip opsional, tautan resep/bahan terkait, serta label jelas `"Disimpan di peramban ini; belum bisa dilihat pengguna sampai backend tersambung"`.
  - **Tautan YouTube/Vimeo**: validasi URL & ekstraksi ID ke sematan privasi (`youtube-nocookie.com` / `player.vimeo.com?dnt=1`).
  - **Pemutar Pratinjau (`VideoPreviewPlayer.tsx`)**: kontrol putar/jeda, kecepatan, bisu, layar penuh, takarir `.vtt`, dan pintasan keyboard.
- **Alur Status & Kontrak Data**:
  - 5 status (`Draf`, `Menunggu Tinjauan`, `Dijadwalkan` dengan input tanggal-jam WIB, `Terbit`, `Diarsipkan`) + riwayat perubahan status + pencatatan `addAuditLog`.
  - Kontrak data & skema SQL didokumentasikan di `apps/admin/docs/kontrak/konten-edukasi.md`.

## 2. Verifikasi Teknis
- `npm run lint:i18n`: Lolos (0 string non-Indonesia di 80 file JSX).
- `npm test`: 19/19 lulus (termasuk unit test `parseVideoEmbedUrl`, `detectRealVideoMime`, dan `validateVideoFile`).
- `npm run typecheck` (`tsc --noEmit`): 0 error.
- `npm run lint` (`eslint`): 0 error, 0 warning.
- `npm run build`: Sukses (`next build`).
- `npm run audit:overflow`: 3× berturut-turut 0 pelanggaran (`flaky = 0`) pada viewport `360x800`, `768x1024`, dan `1440x900` (mode terang & gelap).

## 3. Catatan & Keterbatasan (Mode Demo)
- Video unggahan lokal disimpan di IndexedDB peramban admin dan belum tersedia bagi pengguna akhir hingga integrasi Supabase Storage diaktifkan sesuai `docs/kontrak/konten-edukasi.md`.
