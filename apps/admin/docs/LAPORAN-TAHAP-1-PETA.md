# Laporan Tahap 1 — Perbaikan Peta Interaktif Nusantara

## Diagnosis Awal (Log Mentah)
- Console error: `Error: Worker failed to load. Check that the worker URL is correct.` (MapLibre GL v6.20.0 ESM worker gagal dimuat oleh Next.js 16 Turbopack).
- Failed request: `GET https://tiles.openfreemap.org/styles/liberty -> net::ERR_ABORTED` akibat `map.on("error")` memanggil `setStyle()` sebelum style awal selesai dimuat.
- Placeholder `"Memuat peta interaktif Nusantara..."` menggantung karena `map.on("load")` tidak pernah terpicu saat worker gagal dan `style.load` fallback tidak mengubah state siap.
- 404 glyph `Open Sans Regular,Arial Unicode MS Regular` karena layer symbol tidak memakai font `Noto Sans` milik OpenFreeMap.
- Pemeriksaan: CSS `maplibre-gl.css` ter-import (true), kontainer 686x460px (>0), WebGL2 aktif, `dynamic(..., {ssr:false})` terpasang, OpenFreeMap 200 OK dengan `access-control-allow-origin: *`.

## Selesai
- Menyalin `maplibre-gl-worker.mjs` ke `apps/admin/public/maplibre-gl-worker.mjs` dan memanggil `ml.setWorkerUrl("/maplibre-gl-worker.mjs")`.
- Mengubah state peta menjadi eksplisit (`loading | ready | error`), menambah pemeriksaan WebGL, timeout 12 detik -> state galat + tombol `"Coba lagi"` + peta SVG poligon dari GeoJSON 38 provinsi yang dapat diklik.
- Memperbaiki cleanup StrictMode, menghapus `selectedProvinceSlug` dari dependency `setStyle`, mengatur `text-font` ke `Noto Sans`, dan menyembunyikan atribusi ganda (`attributionControl: false`).
- Verifikasi visual 1440px: tile OpenFreeMap, batas 38 provinsi, dan klaster tampil penuh; 0 pageerror, 0 worker error.

## Masih Kurang
- Penggantian mode Standar/Satelit/Medan ke mode kuliner (Sebaran/Peringkat/Titik Olahan), panel berita, dan Edit Daerah akan dikerjakan pada Tahap 8.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
