# Laporan Tahap 2 — Kepadatan UI Global

## Hasil Pengukuran (Viewport CSS 1440×900)
| Elemen | Sebelum | Sesudah | Target |
| --- | --- | --- | --- |
| Lebar sidebar | 232px (hardcode) | 224px (`--sidebar-w`) | 224px |
| Tinggi topbar | 52px | 52px (`--topbar-h`) | 52px |
| Tinggi item menu | 36px (hardcode) | 34px (`--menu-h`) | 34px |
| Ikon & teks menu | 16px / 13px | 16px / 13px | 16px / 13px |
| Judul halaman (h1) | 25,92px | 23px (`--fs-title`) | 22–24px |
| Deskripsi halaman | 13px, max 520px | 13px, max 640px | 13px, max 640px |
| Kartu ringkasan | 141,3px (pad 16px, angka 26px) | 76px (pad 13px, angka 21px) | 72–84px, 12–14px, 20–22px |
| Konten maksimum | 1180px | 1200px (`--content-max`) | 1200px, di tengah |

## Akar Penyebab Sebelumnya
- `Sidebar.tsx`, `Topbar.tsx`, dan `AdminLayout.tsx` memakai nilai Tailwind arbitrer (`lg:w-[232px]`, `h-[36px]`, `max-w-[1180px]`) alih-alih token CSS `.admin-root`.
- `StatCard.tsx` menumpuk 4 baris vertikal dengan padding 16px dan angka 26px sehingga tinggi membengkak ke 141px.
- Preferensi `density` di `AdminStore` belum terhubung ke atribut `data-density` pada `.admin-root`.

## Selesai
- Menyelaraskan token `.admin-root` + mode `[data-density="comfortable"]` di `app/globals.css`.
- Menghubungkan `data-density={preferences.density}` di `AdminLayout.tsx` (default `compact` = "Kompak (Standar)" di Profil Saya > Preferensi, tersimpan di localStorage via adapter).
- Memperbarui `Sidebar.tsx`, `Topbar.tsx`, `PageHeader.tsx`, `HeroSection.tsx`, `StatCard.tsx`, dan `ProfileModal.tsx` agar merujuk token dan sesuai target 1440px serta target sentuh 44px di mobile.

## Masih Kurang
- Penyempurnaan tinggi baris tabel & modal spesifik per halaman akan dilanjutkan pada Tahap 4–8.

## Keputusan Butuh Persetujuan
- Tidak ada pada tahap ini.
