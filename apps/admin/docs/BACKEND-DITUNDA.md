# Daftar Fitur Backend yang Ditunda (Mode Demo Klien)

Dokumen ini mencatat seluruh fitur yang secara alami membutuhkan server/backend dan saat ini **disimulasikan di klien** agar UI/UX admin panel dapat diuji penuh tanpa server, API key, atau layanan eksternal.

| Fitur | Simulasi Mode Demo Saat Ini | Adapter Klien yang Perlu Diganti | Kebutuhan Backend Produksi |
|---|---|---|---|
| ~~**Autentikasi, 2FA TOTP & Sesi**~~ *(Selesai Tahap B2)* | ~~`localStorage` + Web Crypto RFC 6238 + lockout & step-up simulasi~~ | `lib/auth/supabase-adapter.ts` + `/api/admin/auth/*` | Selesai di Tahap B2 (tinggal jalankan migrasi `001`–`003b` & isi `.env.local`; rate-limit produksi serverless disarankan Redis terpusat) |
| ~~**RBAC & Penegakan Izin**~~ *(Selesai Tahap B2)* | ~~`localStorage` + `useSyncExternalStore` (penegakan UI & adapter klien)~~ | `lib/rbac/use-rbac.ts` + `/api/admin/me` + `/api/admin/roles` + RLS `has_admin_permission()` | Selesai di Tahap B2 (6 peran × 19 izin ditegakkan di guard server & RLS database) |
| **Manajemen Pengguna, Verifikasi & UU PDP** | `localStorage` (42 data seed + anonimasi lokal) | `lib/users-data.ts` (`managedUsersAdapter`, `userAuditAdapter`) | Tabel PostgreSQL pengguna, berkas legalitas di Object Storage privat, log audit append-only |
| **Kirim Email (Undangan, Reset Sandi, Notifikasi)** | Pratinjau templat Bahasa Indonesia di modal | `USER_NOTIFICATION_TEMPLATES` | Layanan email transaksional (Resend/Postmark) via endpoint server |
| **Video Edukasi Unggahan Lokal** | Blob tersimpan di IndexedDB peramban admin + object URL | `lib/data/media.ts` (`mediaAdapter`) & `lib/education-content-data.ts` | Object Storage (`edukasi-video`) + signed URL agar video dapat ditonton pengguna di `apps/user` |
| **Peta Kuliner & Olahan Khas** | `localStorage` + GeoJSON statis + pencarian lokal 38 provinsi | `lib/culinary-map-data.ts` (`provincesAdapter`, `dishesAdapter`) | Database wilayah & olahan + agregasi otomatis status provinsi |
| **Database Bahan, Resep & Peralatan Dapur** | `localStorage` + state store | `lib/kitchen-equipment.ts`, `lib/admin-store.tsx` | Tabel database bahan, resep, kurasi, dan statistik emisi CO₂e agregat |

## Manajemen Pengguna (Tahap 5)
- Pencabutan sesi aktif nyata (revokasi refresh token / daftar sesi perangkat di server).
- Pengiriman email undangan aktivasi akun dan tautan reset sandi melalui layanan email transaksional (SMTP/provider).
- Penyimpanan dokumen legalitas mitra (NIB, sertifikat laik higiene) di object storage terenkripsi dengan signed URL.
- Pengiriman notifikasi massal ke aplikasi pengguna (push/email) dan penyimpanan audit log append-only di server.

## Berita Kuliner & Pangan (Bagian 6)
- Di Mode Demo, panel `"Berita Kuliner & Pangan"` mengambil umpan RSS kuliner publik (Detik Food RSS, Google News RSS Kuliner Indonesia, ANTARA Lifestyle) langsung dari peramban melalui `api.rss2json.com` (CORS aktif, tanpa kunci rahasia), dengan penyaring relevansi positif/negatif, tabel alias 38 provinsi (`lib/data/province-aliases.ts`), deduplikasi, cache terpisah per provinsi TTL 5 menit, dan fallback kurasi daerah transparan saat RSS provinsi dibatasi rate-limit.
- Untuk produksi, agregasi multi-sumber berita (RSS nasional & 38 provinsi, GDELT, deduplikasi, rate limiting, dan cache CDN) harus dipindahkan ke layanan agregator server.
