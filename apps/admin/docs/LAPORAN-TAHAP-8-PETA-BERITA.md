# Laporan Tahap 8 — Peta Kuliner: Mode Kuliner, Berita Terkini & Edit Daerah

## Hasil Uji Nyata Sumber Berita (CORS Browser `Origin: http://localhost:3001`)
1. **ANTARA News RSS via `api.rss2json.com`** (`lifestyle.xml` & `terkini.xml`):
   - Status: `HTTP/1.1 200 OK`, CORS aktif (`access-control-allow-origin: http://localhost:3001`), gratis tanpa kunci rahasia, batas `x-ratelimit-limit: 120`, Bahasa Indonesia resmi, gambar di domain `img.antaranews.com` (di-allowlist). **Dipakai langsung dari browser.**
2. **GDELT DOC 2.0 API**:
   - Status: `HTTP/1.1 429 Too Many Requests` (batas ketat 1 req / 5 detik per IP). Tidak dipakai sebagai sumber utama; agregator produksi dicatat di `docs/BACKEND-DITUNDA.md`.

## Selesai
- Menghapus `"Standar / Satelit / Medan"` di `CulinaryMapCanvas.tsx`, diganti segmented mode kuliner:
  - `"Sebaran Kuliner"` (choropleth 5 kelas hijau + legenda angka).
  - `"Peringkat Daerah"` (daftar 10 provinsi terbanyak, klik = terbang ke provinsi).
  - `"Titik Olahan"` (klaster & marker kategori).
- Menata layout 2 kolom (`62%` peta / `38%` panel kanan bertab `"Berita Terkini"` default dan `"Data Daerah"` otomatis terbuka saat provinsi dipilih), label `"Data contoh"`, tooltip definisi `"terdata"`, sinkronisasi peta <-> panel <-> URL (`?provinsi=kode`).
- Membuat `lib/culinary-news.ts` & `CulinaryNewsPanel.tsx`: sanitasi HTML/URL, allowlist domain gambar, cache localStorage TTL 5 menit, auto-refresh 5 menit (jeda saat tab tidak aktif), `"Segarkan"`, `"Diperbarui HH:MM WIB"`, skeleton, galat + `"Coba lagi"`, luring = cache terakhir.
- Merombak **Edit Daerah** untuk seluruh 38 provinsi Indonesia tanpa mengetik manual (`WilayahPicker`, info otomatis hanya-baca, Status Keterdataan, Kekhasan Kuliner multi-pilih + `"+ Tambah"`, Komoditas Surplus dari Database Bahan, Deskripsi otomatis + `"Ubah teks"`, konfirmasi perubahan belum disimpan, tercatat di Log Aktivitas).
- Memperbarui **Tambah Olahan Khas** memakai `WilayahPicker` dan klik peta mengisi koordinat + provinsi terdekat.
- Menambahkan unit test `__tests__/culinary-news.test.ts` (semua lolos).

## Masih Kurang
- Agregator berita produksi berbasis server ditunda ke backend (tercatat di `docs/BACKEND-DITUNDA.md`).

## Keputusan Butuh Persetujuan
- Tidak ada; sumber berita langsung dari browser (ANTARA News via `rss2json`) berhasil diverifikasi 200 OK dengan CORS aktif.
