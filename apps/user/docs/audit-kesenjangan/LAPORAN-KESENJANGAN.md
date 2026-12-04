# Audit Kesenjangan Aplikasi User vs Panel Admin (Sirkula)

> **Sifat Dokumen**: Audit baca-saja berbasis kode aktual pada `origin/dev-melvin` (`apps/user` + `supabase/*.sql`) dan `wahyu/itdev` (`apps/admin` Sirkula). Setiap klaim menyertakan bukti lokasi file/baris; hal yang tidak dapat dibuktikan dari kode ditandai **TIDAK TERVERIFIKASI**.

---

## Ringkasan Eksekutif

- **Status kecukupan admin**: **SEBAGIAN (belum memadai untuk operasional penuh)**. Di `origin/dev-melvin`, hanya **1 dari 6 alur inti** (moderasi resep komunitas) yang tersambung nyata ke database; ringkasan & daftar pengguna masih baca-saja. Sementara di `wahyu/itdev`, UI admin Sirkula sangat lengkap, namun seluruh modul operasionalnya masih **mode demo (`localStorage`)** (`apps/admin/lib/data/supabase/index.ts:7` menyatakan `SUPABASE_ADAPTERS_READY = false`).
- **5 Kesenjangan Terpenting**: (1) Akun pengguna & mitra usaha (`UMKM`/`Petani`) tidak bisa diverifikasi, ditangguhkan, diedit, atau dihapus (UU PDP) secara nyata; (2) Tidak ada tombol lapor konten/keluhan user maupun antrean tindak lanjutnya; (3) Analisis AI Gemini & chatbot "Tanya Chef" tidak punya logging, pengawasan kuota/biaya, maupun audit hasil `tidak_aman`; (4) Katalog bawaan, konten edukasi, FAQ, peta kuliner, dan pengumuman masih hardcoded / belum terhubung dua arah ke `apps/user`; (5) Tidak ada audit log permanen maupun sistem notifikasi dua arah ke user.
- **5 Usulan Terbaik (Kemenangan Cepat / P0)**: (1) Pusat Rekap & Ekspor CSV/Cetak 1-Klik berbasis data nyata; (2) Aksi Moderasi Resep Lanjutan (templat alasan tolak, tarik tayang/unpublish, hapus foto yatim); (3) Manajemen Status Akun & Verifikasi Mitra Usaha nyata di `profiles`; (4) Pemantauan Riwayat Analisis AI & Peringatan `tidak_aman` / rasio `fallback`; (5) Notifikasi In-App dua arah untuk keputusan moderasi & pengumuman.

---

## Tahap 1A — Inventaris Fitur User (`apps/user` pada `origin/dev-melvin`)

| Fitur User | Rute / Komponen / API (Bukti) | Aktor | Data & Media yang Dihasilkan | Kebutuhan Pengelolaan Admin |
|---|---|---|---|---|
| **Landing Page & Konten Publik** (Hero, Statistik, FAQ, Peta, Contoh Olahan) | `apps/user/app/(public)/page.tsx`, `components/features/landing/*` | Publik | Tidak menulis DB (konten hardcoded di kode) | **Perlu pengelolaan konten/referensi** (agar teks, FAQ, kampanye bisa diubah tanpa deploy) |
| **Registrasi & Autentikasi** (Daftar, Masuk, Keluar) | `apps/user/app/(auth)/{daftar,masuk}/page.tsx`, `components/features/auth/AuthCard.tsx`, `supabase/schema.sql:1-42` | Publik / Rumah Tangga / Usaha | `auth.users`, trigger `handle_new_user()` menulis `public.profiles` (`nama`, `role`, `tipe_usaha`, `nama_usaha`) | **Perlu verifikasi** (akun `usaha`: UMKM/Petani) & **pengelolaan akun** (tangguhkan, reset sandi, hapus/UU PDP) |
| **Analisis Bahan Tunggal & Multi-Bahan (AI Gemini + Fallback)** | `apps/user/app/(public)/coba-cepat/page.tsx`, `app/api/analisis/route.ts:24-129`, `app/api/analisis-multi/route.ts`, `server/ai/gemini.ts` | Publik / Login | Panggilan eksternal Gemini (`GEMINI_API_KEY`); tidak menulis DB saat publik | **Perlu pengawasan keamanan/penyalahgunaan** (kuota/biaya AI, input bebas, tidak ada rate limit di `/api/analisis*`) |
| **Chatbot "Tanya Chef" (AI Gemini)** | `apps/user/components/features/chef/ChefChat.tsx`, `app/api/chef/route.ts:10-172` | Publik / Login | Panggilan eksternal Gemini; rate limit hanya in-memory `rateLimitMap` (`route.ts:54-88`, hilang saat restart) | **Perlu pengawasan keamanan/penyalahgunaan** (prompt bebas maks 500 kar, biaya API, spam) |
| **Simpan & Hapus Riwayat Analisis + Dashboard Dampak** | `apps/user/app/api/riwayat/route.ts:14-160`, `app/dashboard/riwayat/**`, `server/services/riwayat.ts`, `supabase/riwayat.sql:1-22` | Login | Menulis `public.riwayat_analisis` (`nama_bahan`, `jumlah`, `kondisi`, `kategori`, `keamanan`, `hasil` jsonb, `kg_diselamatkan`, `rupiah_dihemat`, `porsi`, `source`) | **Perlu pengawasan & analitik** (pantau rasio `live` vs `fallback`, bahan paling sering terbuang, hasil `tidak_aman`) |
| **Kalkulator Usaha** | `apps/user/app/dashboard/kalkulator/page.tsx`, `components/features/kalkulator/*` | Usaha | Kalkulasi lokal di klien (tidak menulis DB) | **Hanya baca / tidak perlu pengelolaan** |
| **Katalog Olahan & Detail Resep** (Bawaan + Komunitas) | `apps/user/app/(public)/katalog/page.tsx`, `katalog/[slug]/page.tsx`, `lib/katalog-data.ts`, `lib/resep-publik.ts:136` | Publik / Login | Membaca `OLAHAN` statis + `rpc("resep_publik")` + `rpc("resep_feed")` | **Perlu pengelolaan konten/referensi** (kurasi katalog bawaan, kategori, resep unggulan) |
| **Unggah, Edit, Hapus Resep Komunitas + Foto** | `apps/user/app/dashboard/resep/**`, `app/api/resep/route.ts:35-361`, `components/resep/ResepForm.tsx:180-192`, `supabase/resep.sql:1-159` | Login | Menulis `public.resep_pengguna` (maks 5 `menunggu`/user) & upload gambar ke Storage bucket `resep-foto` (maks 1 MB) | **Perlu persetujuan/moderasi** (resep, teks, foto, potensi duplikat/bahan berbahaya) |
| **Interaksi Sosial** (Suka, Simpan, Bagikan, Ikuti, Feed Mengikuti/Tersimpan) | `apps/user/components/katalog/{AksiResep,FollowButton}.tsx`, `lib/interaksi.ts:49-147`, `lib/resep-publik.ts:230-285` | Login | Memanggil RPC `toggle_like`, `toggle_simpan`, `toggle_follow`, `resep_stat`, `profil_statistik`, `resep_feed` | **Perlu pengawasan penyalahgunaan** (spam like/follow) & **analitik** (resep populer, kreator aktif) |
| **Profil Pribadi & Profil Publik** | `apps/user/app/dashboard/profil/page.tsx`, `app/(public)/profil/[id]/page.tsx`, `components/features/dashboard/ProfilClient.tsx`, `supabase/resep.sql:78-85` | Publik / Login | Membaca `profiles` & `rpc("profil_publik")` (menyembunyikan `role='admin'`) | **Perlu pengelolaan akun** (moderasi nama/nama usaha tidak pantas, sanksi akun) |

---

## Tahap 1B — Inventaris Fitur Admin (Dua Sumber di Repo)

### 1. Admin Bawaan di `apps/user` (`origin/dev-melvin`)
| Fitur Admin | Bukti File:Baris | Sumber Data | Status Jujur |
|---|---|---|---|
| **Ringkasan Admin** (4 KPI + jumlah antrean resep + grafik mingguan) | `apps/user/app/dashboard/admin/page.tsx:52-60`, `server/services/admin.ts:29-75` | `rpc("admin_ringkasan")` & `rpc("admin_resep_daftar")` | **Penuh-Nyata (Baca-saja)** — ada di kode, membaca data user yang sama |
| **Moderasi Resep Komunitas** (tab Menunggu/Disetujui/Ditolak, cari, setujui, tolak + catatan >=5 kar) | `apps/user/app/dashboard/admin/resep/page.tsx:62-66`, `app/api/admin/resep/route.ts:20-120`, `components/resep/AdminResepClient.tsx:119-190`, `supabase/resep.sql:88-134` | `public.resep_pengguna` via `admin_resep_daftar` & `admin_moderasi_resep` | **Penuh-Nyata** — tersambung ke tabel user yang sama |
| **Daftar Pengguna** (filter role & cari nama/usaha) | `apps/user/app/dashboard/admin/pengguna/page.tsx:40`, `components/features/admin/AdminPenggunaClient.tsx:40-237`, `server/services/admin.ts:77-115` | `rpc("admin_daftar_pengguna")` | **Penuh-Nyata (Baca-saja)** — tidak ada aksi edit/verifikasi/suspend/hapus |

### 2. Aplikasi `apps/admin` Sirkula (`wahyu/itdev`)
| Fitur Admin (`wahyu/itdev`) | Bukti File:Baris | Sumber Data | Status Jujur |
|---|---|---|---|
| **Fondasi Auth Admin, MFA TOTP, Step-Up, RBAC Server, Migrasi `001-003b`** | `apps/admin/app/api/admin/**`, `apps/admin/supabase/migrations/001-003b*.sql` | Supabase Auth + tabel admin terpisah | **Parsial (ada di kode)** — dihapus partner di `c528982` karena kebijakan hapus `service_role` & peleburan ke `apps/user` |
| **Dasbor KPI Periode, Ekspor Rekap CSV, Feed Aktivitas** | `apps/admin/app/page.tsx`, `lib/admin-store.tsx`, `lib/period-metrics.ts` | `localStorage` + data contoh | **Penuh-Demo** (`SUPABASE_ADAPTERS_READY = false` di `lib/data/supabase/index.ts:7`) |
| **Manajemen Pengguna** (panel profil 5 tab, tambah/edit/suspend, WilayahPicker, PhoneInput, RBAC) | `apps/admin/components/features/users/UsersManagementView.tsx`, `lib/users-data.ts` | `localStorage` + data contoh | **Penuh-Demo** — belum tersambung ke `public.profiles` user |
| **Database Bahan & Kategori** (23 kategori, drawer detail, modal tambah/edit) | `apps/admin/components/features/ingredients/IngredientsPage.tsx` | `localStorage` + data contoh | **Penuh-Demo** — tidak dibaca oleh `apps/user` |
| **Moderasi & Tambah Resep Baru** (peralatan dapur, skor karbon) | `apps/admin/components/features/recipes/{RecipeModerationPage,RecipeCreatePage}.tsx` | `localStorage` + data contoh | **Penuh-Demo** — tidak menulis ke `public.resep_pengguna` |
| **Konten Edukasi & Video**, **Peta Kuliner & Berita**, **Peran/RBAC**, **Pengaturan**, **Notifikasi**, **Laporan**, **Monitoring AI**, **Editor Landing** | `apps/admin/app/admin/{konten-edukasi,peta-kuliner,roles,settings,notifications,reports,ai-monitoring,landing-editor}/page.tsx` | `localStorage` / data contoh | **Penuh-Demo / Hanya Tampilan** — tidak tersambung ke `apps/user` maupun DB produksi |

---

## Tahap 1C — Matriks Kesenjangan User vs Admin

| Fitur User / Kebutuhan Sistem | Data yang Dihasilkan | Perlu Dikelola? | Pengelola di Admin | Status | Kesenjangan | Dampak | Usaha | Keputusan |
|---|---|---|---|---|---|---|---|---|
| **Resep Komunitas (`resep_pengguna` + `resep-foto`)** | Baris resep + foto storage | Ya (Moderasi) | `/dashboard/admin/resep` (`apps/user`) | **Penuh-Nyata** | Belum ada aksi unpublish/hapus oleh admin, tidak ada aksi massal/templat alasan, tidak ada notifikasi proaktif ke user, foto yatim saat ditolak/dihapus tidak terpantau | Sedang | S | **Perlu ditambah** (lengkapi aksi & notifikasi) |
| **Akun Pengguna & Profil (`profiles`)** | Data akun + `role` + `nama_usaha` | Ya (Kelola Akun) | `/dashboard/admin/pengguna` (baca-saja); Sirkula (demo) | **Parsial (Baca-saja)** | **Yatim aksi**: admin tidak bisa menangguhkan/nonaktifkan akun, reset sandi, ubah peran, atau memproses hapus data (UU PDP) secara nyata | **Tinggi** | M | **Perlu ditambah** |
| **Pendaftaran Mitra Usaha (`role='usaha'`, `UMKM`/`Petani`)** | `tipe_usaha`, `nama_usaha` di `profiles` | Ya (Verifikasi) | Tidak ada di `apps/user`; hanya demo di Sirkula | **Tidak ada (Nyata)** | **Yatim**: siapa pun bisa langsung mendaftar sebagai `usaha` tanpa verifikasi dokumen/lencana terverifikasi | **Tinggi** | M | **Perlu ditambah** |
| **Analisis AI Gemini & Chatbot "Tanya Chef"** | Panggilan Gemini API, `riwayat_analisis` | Ya (Keamanan & Biaya) | Tidak ada di `apps/user`; hanya tampilan demo di Sirkula | **Tidak ada (Nyata)** | **Yatim**: tidak ada log pemakaian/error/kuota AI, rate limit `/api/analisis*` absen, rate limit `/api/chef` hanya in-memory, hasil `tidak_aman` & rasio `fallback` tidak terpantau | **Tinggi** | M | **Perlu ditambah** |
| **Pelaporan Konten & Keluhan Pengguna** | Belum ada tabel/form | Ya (Moderasi) | Tidak ada di `apps/user`; demo di Sirkula | **Tidak ada** | **Yatim**: user tidak punya tombol "Laporkan resep/akun", admin tidak punya antrean tiket/laporan nyata | **Tinggi** | M | **Perlu ditambah** |
| **Katalog Bawaan & Referensi (Kategori, Bahan)** | Hardcoded di `lib/katalog-data.ts` & `resep-schema.ts` | Ya (Konten/Ref) | Tidak ada di `apps/user`; demo di Sirkula | **Tidak ada (Nyata)** | **Terputus**: perubahan bahan/resep di Sirkula tidak pernah muncul di `apps/user` | Sedang | M | **Perlu ditambah** |
| **Konten Edukasi, Landing Page, FAQ, Peta Kuliner** | Hardcoded di `components/features/landing/*` | Ya (Konten) | Tidak ada di `apps/user`; demo di Sirkula | **Tidak ada (Nyata)** | **Terputus**: admin tidak bisa mengubah pengumuman/banner/FAQ/edukasi tanpa deploy kode | Sedang | M | **Perlu ditambah** |
| **Interaksi Sosial (Suka, Simpan, Ikuti)** | RPC `toggle_like/simpan/follow` | Ya (Analitik & Anti-Spam) | Tidak ada | **Tidak ada** | **Yatim**: admin tidak melihat resep terpopuler, kreator teraktif, atau anomali spam | Rendah | S | **Perlu ditambah** (fase analitik) |
| **Notifikasi & Pengumuman ke User** | Belum ada tabel | Ya (Komunikasi) | Tidak ada di `apps/user`; demo di Sirkula | **Tidak ada** | **Putus 2 arah**: keputusan admin (setuju/tolak resep, pengumuman) tidak dikirim ke user | **Tinggi** | M | **Perlu ditambah** |
| **Audit Log & Tata Kelola (RBAC Granular)** | Belum ada tabel di `supabase/*.sql` | Ya (Keamanan) | Hanya demo di Sirkula; 1 role `admin` tunggal di `apps/user` | **Tidak ada (Nyata)** | Tidak ada jejak siapa menyetujui/menolak resep atau mengubah data; semua admin punya hak penuh tanpa pemisahan peran | **Tinggi** | M | **Perlu ditambah** |
| **Kalkulator Usaha** | Hitungan client-side | Tidak | Tidak perlu | **Memadai** | Tidak menyimpan data atau memengaruhi pengguna lain | Rendah | - | **Tidak perlu** |

---

## Tahap 1D — Pemeriksaan 6 Alur Ujung-ke-Ujung (Kode-Saja)

1. **User unggah resep -> antrean admin -> setujui/tolak -> status & alasan kembali ke user -> tampil di katalog**
   - **Status**: **TERSAMBUNG (Parsial pada notifikasi & revisi)** — *ada di kode, belum diuji runtime produksi*.
   - **Bukti**: User kirim via `apps/user/app/api/resep/route.ts:35-120` (`status='menunggu'`, upload foto ke bucket `resep-foto` di `ResepForm.tsx:180-192`) -> admin melihat di `app/dashboard/admin/resep/page.tsx:62-66` (`rpc("admin_resep_daftar")`) -> moderasi via `app/api/admin/resep/route.ts:82-86` (`rpc("admin_moderasi_resep")`, wajib catatan >=5 kar bila ditolak di `supabase/resep.sql:122-124`) -> user melihat status & `catatan_admin` di `components/resep/ResepSayaClient.tsx:169-205` dan bisa edit ulang bila ditolak (`supabase/resep.sql:38-42`) -> resep `disetujui` tampil di katalog publik via `rpc("resep_publik")` (`supabase/resep.sql:58-75`).
   - **Celah**: Tidak ada notifikasi proaktif (email/in-app) saat status berubah; admin tidak bisa mengedit/menarik tayang resep tanpa menolak ulang.
2. **Pendaftaran mitra usaha -> verifikasi admin -> status akun berubah**
   - **Status**: **PUTUS TOTAL**.
   - **Bukti**: `supabase/schema.sql:24-34` langsung menetapkan `role='usaha'` saat daftar tanpa status verifikasi. Tidak ada tabel dokumen verifikasi maupun aksi verifikasi di `apps/user/app/dashboard/admin/pengguna/page.tsx`. Modul verifikasi di `apps/admin` hanya `localStorage`.
3. **Laporan/keluhan user -> antrean admin -> tindak lanjut**
   - **Status**: **PUTUS TOTAL**.
   - **Bukti**: Tidak ada tombol/form laporan di `apps/user/app/(public)/katalog/[slug]/page.tsx` maupun `profil/[id]/page.tsx`, dan tidak ada tabel laporan di `supabase/*.sql`. Halaman `apps/admin/app/admin/reports/page.tsx` hanya data demo.
4. **Akun bermasalah -> tangguhkan/nonaktifkan oleh admin -> efek nyata ke user**
   - **Status**: **PUTUS TOTAL**.
   - **Bukti**: `supabase/schema.sql:1-8` tidak memiliki kolom `status`/`is_suspended`; `apps/user/proxy.ts:47-57` & `server/services/auth.ts:12-72` tidak memeriksa status blokir. `AdminPenggunaClient.tsx:76` secara eksplisit menyatakan "(baca saja)".
5. **Konten edukasi/pengumuman dari admin -> terlihat di user**
   - **Status**: **PUTUS TOTAL**.
   - **Bukti**: Seluruh konten landing/FAQ di `apps/user/components/features/landing/*` bersifat statis/hardcoded. Modul `konten-edukasi`, `notifications`, dan `landing-editor` di `apps/admin` hanya menulis ke state/localStorage lokal.
6. **Hasil analisis AI/riwayat -> pemantauan admin**
   - **Status**: **PUTUS SEBAGIAN (hanya agregat dasar)**.
   - **Bukti**: `apps/user/server/services/admin.ts:35` memanggil `rpc("admin_ringkasan")` untuk total analisis, kg, rupiah, dan grafik mingguan. Namun panggilan `/api/analisis`, `/api/analisis-multi`, dan `/api/chef` tidak mencatat log kuota/latensi/error/prompt ke DB, dan admin tidak bisa meninjau rincian `riwayat_analisis` (`keamanan='tidak_aman'` atau `source='fallback'`).

---

## Tahap 2 — Kebutuhan Admin per Persona & Daftar Usulan Berprioritas

### Ringkasan Kebutuhan 5 Persona
1. **Super Admin**: Butuh rekap harian/mingguan 1 layar, kendali status akun (suspend/peran), audit log permanen, dan pemantauan kesehatan/biaya AI. Kesulitan saat ini: tidak bisa bertindak atas akun bermasalah, tidak tahu siapa melakukan apa, dan tidak ada angka biaya/error AI.
2. **Kurator Resep**: Butuh antrean moderasi cepat dengan templat alasan penolakan, pratinjau tampilan katalog user, deteksi duplikat, penanda bahan berisiko, aksi massal, dan tombol tarik tayang. Kesulitan saat ini: harus mengetik alasan penolakan berulang dan tidak ada pratinjau/pencabutan cepat.
3. **Verifikator Mitra**: Butuh antrean pendaftaran `UMKM`/`Petani`, kolom status verifikasi & catatan, serta profil 360° pengguna. Kesulitan saat ini: belum ada alur verifikasi nyata.
4. **Editor Konten**: Butuh pengelolaan pengumuman/banner, FAQ/konten edukasi, dan katalog bawaan yang langsung tampil di `apps/user`. Kesulitan saat ini: perubahan teks harus lewat developer/deploy.
5. **Analis**: Butuh ekspor CSV/cetak rekap satu klik, analitik bahan paling sering terbuang, resep terpopuler (like/simpan), dan funnel pendaftaran -> analisis -> simpan riwayat -> kirim resep. Kesulitan saat ini: grafik mingguan terlalu ringkas dan tidak bisa diekspor.

### Daftar Usulan Fitur Nyata (Diurutkan dari Kemenangan Cepat / P0)

| ID | Persona | User Story (Ringkas) | Data Dibutuhkan | Dampak | Usaha | Prioritas | Risiko |
|---|---|---|---|---|---|---|---|
| **USL-01** | Analis / Super Admin | Ingin **Rekap Cepat 1 Layar + Ekspor CSV/Cetak** (pengguna, resep, kg, Rp, CO2e, perbandingan periode) agar laporan ke pemangku kepentingan selesai dalam 1 klik | Sudah ada (`profiles`, `riwayat_analisis`, `resep_pengguna`) + RPC periode baru | Tinggi | **S** | **P0** | Perbedaan rumus CO2e jika tidak dibakukan di 1 helper server |
| **USL-02** | Kurator Resep | Ingin **Templat Alasan Penolakan, Pratinjau Katalog, & Tarik Tayang (Unpublish)** agar moderasi konsisten dan resep bermasalah bisa dicabut segera | Sudah ada (`resep_pengguna` + perlu tambah status `ditarik` / RPC unpublish) | Tinggi | **S** | **P0** | Resep yang ditarik harus langsung hilang dari `resep_publik` |
| **USL-03** | Super Admin | Ingin **Audit Log Permanen** untuk setiap aksi moderasi resep, ubah status akun, & verifikasi mitra agar ada akuntabilitas | Tabel baru `public.admin_audit_logs` | Tinggi | **S** | **P0** | Pertumbuhan baris log jika tidak diindeks per waktu |
| **USL-04** | Super Admin | Ingin **Tangguhkan/Aktifkan Akun & Proses Hapus Data (UU PDP)** yang benar-benar memblokir sesi user di `proxy.ts`/auth | Kolom baru `status` & `suspended_at` di `profiles` + RPC admin | Tinggi | **M** | **P0** | Risiko salah blokir admin sendiri (wajib cegah self-suspend) |
| **USL-05** | Kurator / User | Ingin **Notifikasi In-App Dua Arah** saat resep disetujui/ditolak beserta catatan admin agar user segera tahu dan bisa memperbaiki | Tabel baru `public.notifikasi_pengguna` + lonceng di dashboard user | Tinggi | **M** | **P0** | Perlu kebijakan retensi agar tabel notifikasi tidak membengkak |
| **USL-06** | Super Admin / Analis | Ingin **Pemantauan AI & Guardrail Nyata** (log rasio `live` vs `fallback`, error Gemini, hasil `tidak_aman`, rate limit persisten) agar biaya & keamanan pangan terkendali | Tabel baru `public.ai_usage_logs` + query `riwayat_analisis` | Tinggi | **M** | **P1** | Jangan menyimpan PII/isi sensitif mentah; cukup metadata & kode error |
| **USL-07** | Verifikator Mitra | Ingin **Antrean Verifikasi Mitra Usaha (UMKM/Petani)** dengan status (`menunggu`/`terverifikasi`/`ditolak`) & lencana di profil publik | Kolom baru `verifikasi_status`, `verifikasi_catatan` di `profiles` | Tinggi | **M** | **P1** | Jika mewajibkan upload dokumen (NIB/KTP), wajib enkripsi/bucket privat |
| **USL-08** | Kurator / Super Admin | Ingin **Tombol Lapor Konten (User) & Antrean Laporan (Admin)** untuk menindak resep/foto/profil tidak pantas | Tabel baru `public.laporan_konten` + tombol lapor di `katalog/[slug]` | Tinggi | **M** | **P1** | Potensi spam laporan (batasi 1 laporan/user/konten) |
| **USL-09** | Super Admin / Kurator | Ingin **Pusat Tindakan Gabungan ("Perlu Tindakan Saya")** dengan indikator SLA (>24 jam menunggu) lintas modul resep, mitra, & laporan | Gabungan query `resep_pengguna`, `profiles`, `laporan_konten` | Sedang | **S** | **P1** | Kinerja query jika tanpa indeks `(status, created_at)` |
| **USL-10** | Analis | Ingin **Analitik Produk & Funnel** (daftar -> analisis -> simpan -> kirim resep, bahan paling sering terbuang, resep terpopuler dari `resep_stat`) | Sudah ada (`profiles`, `riwayat_analisis`, `resep_pengguna`, RPC interaksi) | Sedang | **M** | **P1** | Definisi funnel harus konsisten dengan zona waktu WIB |
| **USL-11** | Kurator Resep | Ingin **Aksi Massal Moderasi, Deteksi Duplikat Judul, & Penanda Bahan Berisiko** untuk mempercepat antrean saat volume naik | Sudah ada (`resep_pengguna`) + aturan kata kunci di server | Sedang | **M** | **P2** | Risiko salah setujui massal (batasi aksi massal atau wajib konfirmasi) |
| **USL-12** | Editor Konten | Ingin **Pengelola Pengumuman/Banner & FAQ/Konten Edukasi** dari admin yang langsung tampil di `apps/user` | Tabel baru `public.konten_edukasi` & `public.pengumuman_banner` | Sedang | **M** | **P2** | Sanitasi konten wajib di sisi server/klien untuk mencegah XSS |
| **USL-13** | Super Admin | Ingin **RBAC Granular di Server** (Super Admin, Kurator Resep, Verifikator Mitra, Editor, Analis) agar tidak semua admin pegang akses penuh | Tabel/kolom `admin_role` + cek peran di setiap RPC/API | Sedang | **L** | **P2** | Kompleksitas migrasi dari 1 role `admin` menjadi multi-peran |
| **USL-14** | Analis / Super Admin | Ingin **Rekap Terjadwal ke Email** (ringkasan mingguan otomatis) + **Filter Tersimpan & Catatan Internal** di antrean | Cron/Edge Function + tabel preferensi admin | Rendah | **L** | **P2** | Memerlukan layanan pengirim email (SMTP/Resend) tambahan |

---

## Peta Jalan 3 Gelombang

- **Gelombang 1 — Kemenangan Cepat & Penutupan Celah Kritis (P0, 1–2 minggu)**:
  `USL-01` (Rekap 1 Layar + Ekspor CSV), `USL-02` (Templat Penolakan + Pratinjau + Tarik Tayang), `USL-03` (Audit Log Permanen), `USL-04` (Suspend Akun & Hapus UU PDP nyata), `USL-05` (Notifikasi In-App keputusan moderasi).
- **Gelombang 2 — Keamanan, Mitra, & Pengawasan AI (P1, 2–4 minggu)**:
  `USL-06` (Pemantauan AI & Rate Limit Persisten), `USL-07` (Verifikasi Mitra Usaha), `USL-08` (Tombol Lapor Konten & Antrean Laporan), `USL-09` (Pusat Tindakan + SLA), `USL-10` (Analitik Bahan Terbuang & Funnel).
- **Gelombang 3 — Skala Operasional & Tata Kelola (P2, >1 bulan)**:
  `USL-11` (Aksi Massal & Deteksi Duplikat), `USL-12` (CMS Banner/FAQ/Edukasi terhubung ke `apps/user`), `USL-13` (RBAC Granular di Server), `USL-14` (Rekap Email Terjadwal & Catatan Internal).

---

## Daftar "TIDAK TERVERIFIKASI" & Cara Memverifikasi

1. **Definisi SQL & RLS untuk RPC yang tidak ada di `supabase/*.sql`**: `admin_ringkasan`, `admin_daftar_pengguna`, `resep_stat`, `toggle_like`, `toggle_simpan`, `toggle_follow`, `profil_statistik`, `resep_feed` dipanggil oleh kode (`apps/user/server/services/admin.ts`, `lib/interaksi.ts`, `lib/resep-publik.ts`), tetapi file SQL pembuatannya tidak ditemukan di repo.
   - *Cara verifikasi*: Jalankan query `select proname, prosrc from pg_proc where pronamespace = 'public'::regnamespace;` di Supabase SQL Editor dan cek apakah seluruh RPC memeriksa `auth.uid()` / `role = 'admin'` dengan benar.
2. **Apakah alur moderasi resep & interaksi sosial benar-benar berjalan di Supabase produksi/staging**: Kode sudah tersambung, tetapi belum diuji runtime terhadap database nyata (audit bersifat baca-saja).
   - *Cara verifikasi*: Uji manual dengan 1 akun `rumah_tangga` dan 1 akun `admin` di lingkungan staging: kirim resep -> cek `/dashboard/admin/resep` -> setujui/tolak -> verifikasi kemunculan di `/katalog` dan catatan di `/dashboard/resep`.
3. **Konfigurasi variabel lingkungan & batas kuota Gemini / Supabase Storage**: Isi `.env*` dan kuota API proyek tidak diperiksa (aturan keras).
   - *Cara verifikasi*: Periksa dashboard Google AI Studio (`GEMINI_API_KEY`) dan Supabase Storage (`resep-foto`) untuk memastikan batas kuota dan kebijakan pembersihan file yatim.
4. **Status penerapan migrasi `apps/admin/supabase/migrations/001-003b*.sql`**: File ada di branch `wahyu/itdev`, tetapi tidak bisa dipastikan apakah sudah pernah dijalankan ke database bersama.
   - *Cara verifikasi*: Cek tabel `supabase_migrations.schema_migrations` atau daftar tabel `public.*` di Supabase Dashboard.
