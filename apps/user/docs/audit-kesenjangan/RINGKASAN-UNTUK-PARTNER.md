# Ringkasan Audit Panel Admin untuk Partner

Dokumen ini merangkum secara singkat apakah panel admin kita saat ini sudah cukup untuk melayani seluruh fitur pengguna di website **Dari Sisa Jadi Nilai (Sirkula)**, apa yang masih kurang, dan fitur admin apa yang paling bermanfaat untuk ditambahkan selanjutnya.

---

## 1. Apakah Admin Saat Ini Sudah Cukup?

**Jawaban singkat: Baru sebagian.**

Saat ini ada dua kondisi di proyek kita:
- **Di aplikasi utama yang sudah digabung**, panel admin baru memiliki 3 layar nyata: **Ringkasan angka utama**, **Moderasi Resep kiriman pengguna**, dan **Daftar Pengguna (hanya lihat)**.
- **Di rancangan panel admin Sirkula yang lebih lengkap**, tampilannya sudah sangat kaya (ada manajemen pengguna, database bahan, edukasi, peta kuliner, laporan, pengaturan), **tetapi seluruh isinya masih berupa data contoh (demo)** dan belum tersambung ke data pengguna yang asli.

---

## 2. Apa yang Sudah Terlayani dengan Baik?

- **Moderasi Resep Komunitas**: Pengguna bisa mengirim resep beserta foto, lalu admin bisa menyetujui atau menolak (dengan alasan wajib). Resep yang disetujui otomatis tampil di katalog, dan resep yang ditolak bisa diperbaiki lalu dikirim ulang oleh pengguna.
- **Ringkasan Statistik Dasar**: Admin sudah bisa melihat total pengguna, total analisis bahan, total kilogram pangan yang diselamatkan, estimasi rupiah yang dihemat, dan grafik analisis mingguan.
- **Melihat Daftar Pengguna**: Admin bisa melihat dan mencari siapa saja yang sudah mendaftar beserta jenis akunnya (Rumah Tangga, Usaha, atau Admin).

---

## 3. Apa yang Masih Belum Terlayani?

1. **Pengelolaan Akun Pengguna**: Admin belum bisa menonaktifkan/memblokir akun bermasalah, mengubah peran, atau membantu permintaan penghapusan data pengguna.
2. **Verifikasi Mitra Usaha (UMKM & Petani)**: Saat ini siapa saja bisa mendaftar sebagai akun Usaha tanpa proses verifikasi dari admin.
3. **Laporan Konten & Keluhan**: Pengguna belum punya tombol untuk melaporkan resep/akun yang tidak pantas, dan admin belum punya kotak masuk keluhan.
4. **Pengawasan Fitur AI (Analisis Bahan & Tanya Chef)**: Belum ada pantauan berapa banyak pemakaian AI, seberapa sering AI gagal (jatuh ke mode cadangan), atau apakah ada hasil analisis bahan yang ditandai *tidak aman*.
5. **Pengelolaan Konten Website**: Teks halaman depan, FAQ, artikel edukasi, dan pengumuman masih tertulis langsung di kode sehingga belum bisa diubah sendiri oleh admin.
6. **Pemberitahuan ke Pengguna & Catatan Jejak Admin**: Pengguna belum mendapat notifikasi saat resepnya disetujui/ditolak, dan belum ada catatan riwayat siapa admin yang mengambil keputusan.

---

## 4. 7 Usulan Fitur Admin Paling Bermanfaat (Prioritas Utama)

1. **Rekap Cepat 1 Layar & Unduh Laporan 1 Klik**: Ringkasan harian/mingguan/bulanan (pengguna baru, resep, kg pangan, rupiah hemat, estimasi CO2e) yang langsung bisa diunduh ke Excel/CSV atau dicetak untuk presentasi/laporan.
2. **Moderasi Resep Lebih Cepat & Aman**: Pilihan alasan penolakan siap pakai (tidak perlu ketik ulang), pratinjau tampilan resep seperti di halaman pengguna, dan tombol **Tarik Tayang** jika ada resep yang sudah terbit tetapi ternyata bermasalah.
3. **Catatan Riwayat Aktivitas Admin**: Mencatat otomatis setiap tindakan admin (siapa menyetujui resep apa dan kapan) supaya kerja tim lebih transparan.
4. **Kendali Status Akun & Verifikasi Mitra Usaha**: Admin bisa memverifikasi akun UMKM/Petani agar mendapat tanda resmi, serta menonaktifkan akun yang melanggar aturan secara nyata.
5. **Pemberitahuan Otomatis ke Pengguna**: Saat admin menyetujui atau menolak resep, pengguna langsung melihat pemberitahuan di dashboard-nya tanpa harus bolak-balik mengecek manual.
6. **Pantauan Kesehatan & Biaya AI**: Dashboard sederhana yang menunjukkan seberapa sering AI dipakai, berapa kali gagal, dan bahan apa saja yang paling sering dianalisis pengguna.
7. **Tombol Lapor Konten & Pusat Tindakan Gabungan**: Satu halaman daftar tugas ("Perlu Tindakan Hari Ini") yang menggabungkan resep menunggu, mitra menunggu verifikasi, dan laporan pengguna, lengkap dengan penanda antrean yang sudah menunggu lebih dari 24 jam.
