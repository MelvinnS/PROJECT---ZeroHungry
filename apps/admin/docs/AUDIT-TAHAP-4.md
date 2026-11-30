# Laporan Audit Tahap 4 — Peta Kuliner Nusantara (MapLibre GL JS)

Tanggal: 30 November 2026  
Branch: `wahyu/itdev`  
Cakupan: `apps/admin/**` (Klien penuh, tanpa API key/kartu kredit)

## 1. Sumber Data, Lisensi & Atribusi
| Komponen | Sumber | Lisensi | Atribusi di UI |
|---|---|---|---|
| Library Peta | `maplibre-gl` (`^6.20.0`) | BSD-3-Clause | — |
| Tile Vektor Default | OpenFreeMap (`tiles.openfreemap.org/styles/liberty` & `dark`) | ODbL / OpenMapTiles (Gratis tanpa API key) | `© OpenStreetMap contributors • OpenFreeMap` |
| Fallback Tile Raster | OpenStreetMap Standard (`tile.openstreetmap.org/{z}/{x}/{y}.png`) | ODbL 1.0 | `© OpenStreetMap contributors` |
| Gaya Satelit | Esri World Imagery (`server.arcgisonline.com/.../World_Imagery`) | Esri Master License (atribusi wajib) | `Tiles © Esri • © OpenStreetMap contributors` |
| Gaya Medan | OpenTopoMap (`tile.opentopomap.org`) | CC-BY-SA | `© OpenTopoMap (CC-BY-SA)` |
| GeoJSON Batas Provinsi | `ans-4175/peta-indonesia-geojson` (`apps/admin/public/data/indonesia-provinces.geojson`, 728 KB) + fallback poligon pemekaran untuk total 38 provinsi | MIT / Peta Dasar BAKOSURTANAL 1:250.000 | — |

## 2. Batas Pemakaian Gratis & Risiko
- **OpenFreeMap**: Gratis tanpa API key dan tanpa batas kuota ketat untuk trafik wajar; risiko: gangguan jaringan eksternal dimitigasi oleh fallback otomatis ke OSM raster dan fallback offline SVG GeoJSON + tombol `"Coba Lagi"`.
- **OSM Tile Policy**: Penggunaan tile raster OSM hanya sebagai fallback jika OpenFreeMap gagal, serta tidak melakukan bulk pre-fetching.
- **Pencarian Lokasi**: Menggunakan data lokal 38 provinsi + ibu kota/wilayah (`searchProvincesAndIslands`) tanpa panggilan layanan geocoding eksternal.

## 3. Fitur Terimplementasi
- Muat dinamis `next/dynamic(..., { ssr: false })` + skeleton shimmer + cleanup `map.remove()` saat unmount.
- Layer 38 provinsi (terpilih hijau tua `#1E6B43`, terdata penuh mint `#9BF5A8`, sebagian/belum abu-abu `#CBD5D0`), hover tooltip, dan klik `fitBounds`.
- Klaster marker + warna kategori olahan (`Sayur & Buah`, `Protein & Laut`, `Umbi & Serealia`, `Roti & Kue`) + popup kartu (`foto`, `nama`, `daerah`, `durasi`, tombol `Lihat` & `Ubah`).
- Adapter lokal (`provincesAdapter`, `dishesAdapter`), `"Pilih di Peta"` koordinat, sinkronisasi URL `?provinsi=`, kontrol penuh (zoom, reset Indonesia, geolokasi, kompas, layar penuh, lapisan, `Ctrl+scroll` hint), tooltip definisi `"Provinsi Terisi"`, dan `"Tampilkan sebagai daftar"`.
