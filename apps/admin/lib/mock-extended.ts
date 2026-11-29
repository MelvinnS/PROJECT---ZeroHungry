import type {
  AdminRoleAccount,
  AiReportedResult,
  GuardrailRule,
  KontenEdukasi,
  LaporanPengguna,
  LencanaItem,
  NotifikasiTemplate,
  PermissionMatrixRow,
  ProvinsiKuliner,
  TantanganItem,
} from "@/lib/types";

export const INITIAL_EDUCATION_ITEMS: KontenEdukasi[] = [
  {
    id: "EDU-01",
    judul: "Panduan Fermentasi Sayur Sisa Higienis untuk Rumah Tangga",
    kategori: "Pengawetan",
    tag: "Fermentasi · Sayur",
    ringkasan:
      "Teknik pengawetan kubis, wortel, dan lobak sisa dengan rasio garam 2% yang aman dan bebas kontaminasi bakteri.",
    isi: "Fermentasi asam laktat merupakan metode tertua untuk memperpanjang umur simpan sayuran surplus hingga 4-6 minggu.\n\n1. Siapkan toples kaca yang telah disterilkan dengan air mendidih.\n2. Timbang berat sayuran bersih dan tambahkan garam non-yodium sebesar 2% dari total berat sayur.\n3. Pastikan seluruh sayuran terendam sempurna di bawah larutan garam untuk menjaga kondisi anaerob yang aman.",
    status: "published",
    tanggalUpdate: "22 Nov 2026",
    waktuBacaMenit: 5,
    targetAudiens: "Rumah Tangga & UMKM",
    gambar: "/images/katalog/nugget-batang-bayam-tempe.jpg",
  },
  {
    id: "EDU-02",
    judul: "Cara Hitung HPP & Margin Produk Olahan Sisa bagi UMKM",
    kategori: "Bisnis UMKM",
    tag: "HPP · Kalkulator",
    ringkasan:
      "Formula praktis menghitung biaya bahan tambahan, gas, kemasan, serta break-even point olahan surplus.",
    isi: "Pelaku UMKM kuliner sering kali kesulitan menentukan harga jual produk upcycled seperti keripik kulit pisang atau tepung mocaf.\n\nRumus dasar HPP per porsi = (Biaya Bahan Tambahan + Energi + Kemasan) / Jumlah Porsi Jadi. Pastikan margin minimal 35% agar bisnis berkelanjutan.",
    status: "published",
    tanggalUpdate: "20 Nov 2026",
    waktuBacaMenit: 6,
    targetAudiens: "UMKM & Petani",
    gambar: "/images/katalog/tepung-singkong-serbaguna.jpg",
  },
  {
    id: "EDU-03",
    judul: "Tabel Umur Simpan Bahan Pangan & Suhu Chiller Ideal",
    kategori: "Keamanan Pangan",
    tag: "Umur Simpan · SOP",
    ringkasan:
      "Referensi cepat masa simpan 30 komoditas dapur Indonesia pada suhu ruang, chiller (4°C), dan freezer (-18°C).",
    isi: "Mengetahui batas aman penyimpanan mencegah foodborne illness.\n\n- Sayuran daun: 2-4 hari di chiller dibungkus tisu kering.\n- Daging ayam mentah: maks 2 hari di chiller, hingga 6 bulan di freezer.\n- Nasi matang: maksimal 24-48 jam di chiller tertutup.",
    status: "draft",
    tanggalUpdate: "18 Nov 2026",
    waktuBacaMenit: 4,
    targetAudiens: "Semua Pengguna",
    gambar: "/images/katalog/kerupuk-gendar-nasi.jpg",
  },
  {
    id: "EDU-04",
    judul: "Infografis Tata Letak Kulkas Anti-Basi (FIFO Zone)",
    kategori: "Infografis",
    tag: "Kulkas · FIFO",
    ringkasan:
      "Panduan visual menyusun bahan berdasarkan zona suhu pintu, rak tengah, dan laci bawah dengan prinsip First-In First-Out.",
    isi: "Pintu kulkas adalah area paling hangat sehingga tidak cocok untuk susu segar atau daging. Letakkan bahan yang paling cepat rusak di rak paling depan mata agar segera diolah.",
    status: "published",
    tanggalUpdate: "15 Nov 2026",
    waktuBacaMenit: 3,
    targetAudiens: "Rumah Tangga",
    gambar: "/images/katalog/bolu-pisang-kukus.jpg",
  },
  {
    id: "EDU-05",
    judul: "Mengolah Sisa Kulit Buah & Ampas Kopi menjadi Eco-Enzyme",
    kategori: "Zero Waste",
    tag: "Eco-Enzyme · Sirkular",
    ringkasan:
      "Jika bahan organik sudah tidak layak konsumsi, ubah menjadi pembersih serbaguna alami dengan rasio 1:3:10.",
    isi: "Bahan pangan yang masuk kategori tidak_aman tidak boleh dikonsumsi, namun masih bernilai guna sebagai eco-enzyme atau kompos cair rumah tangga.",
    status: "published",
    tanggalUpdate: "11 Nov 2026",
    waktuBacaMenit: 7,
    targetAudiens: "Komunitas & Rumah Tangga",
    gambar: "/images/katalog/keripik-kulit-pisang-krispi.jpg",
  },
];

export const INITIAL_PROVINCES: ProvinsiKuliner[] = [
  {
    id: "jatim",
    kode: "JI",
    nama: "Jawa Timur",
    pulau: "Jawa",
    komoditasUnggulan: ["Tempe Kedelai", "Apel Batu", "Singkong", "Sayur Dataran Tinggi"],
    jumlahOlahan: 14,
    surplusTonBulan: 8.4,
    skorHigienis: 92,
    potensiUmkm: "Sentra keripik buah & lauk tradisional (mendol, rawon, keripik apel) bernilai ekspor tinggi.",
    mapX: 43,
    mapY: 72,
    olahanKhas: [
      {
        id: "OL-JT-1",
        nama: "Rujak Cingur Olahan Bonggol Sayur",
        deskripsi: "Memanfaatkan bonggol sayur kangkung & tauge sisa sortiran pasar dengan bumbu petis khas Surabaya.",
        bahanSurplus: "Bonggol kangkung & tauge",
        estimasiNilaiTambah: "+165% margin",
        tingkatKesulitan: "mudah",
      },
      {
        id: "OL-JT-2",
        nama: "Keripik Kulit Apel Manalagi",
        deskripsi: "Penyelamatan limbah kulit apel dari sentra industri sari apel Batu menjadi camilan vacuum-fried.",
        bahanSurplus: "Kulit & potongan apel Batu",
        estimasiNilaiTambah: "+210% margin",
        tingkatKesulitan: "sedang",
      },
      {
        id: "OL-JT-3",
        nama: "Mendol Tempe Semangit Malang",
        deskripsi: "Pengolahan tempe kelewat fermentasi menjadi lauk gurih beraroma kencur & daun jeruk.",
        bahanSurplus: "Tempe semangit",
        estimasiNilaiTambah: "+140% margin",
        tingkatKesulitan: "mudah",
      },
    ],
  },
  {
    id: "jabar",
    kode: "JB",
    nama: "Jawa Barat",
    pulau: "Jawa",
    komoditasUnggulan: ["Pisang Kepok", "Singkong Lembang", "Bayam & Sawi", "Ubi Cilembu"],
    jumlahOlahan: 18,
    surplusTonBulan: 11.2,
    skorHigienis: 94,
    potensiUmkm: "Kuat di olahan tepung mocaf, sale pisang, dan camilan keripik kulit pisang kemasan modern.",
    mapX: 30,
    mapY: 70,
    olahanKhas: [
      {
        id: "OL-JB-1",
        nama: "Keripik Kulit Pisang Parahyangan",
        deskripsi: "Mengolah kulit pisang kepok sisa penjual pisang goreng menjadi snack renyah gurih.",
        bahanSurplus: "Kulit pisang kepok",
        estimasiNilaiTambah: "+190% margin",
        tingkatKesulitan: "mudah",
      },
      {
        id: "OL-JB-2",
        nama: "Tepung Mocaf & Sawut Lembang",
        deskripsi: "Hilirisasi singkong surplus petani Lembang menjadi tepung bebas gluten.",
        bahanSurplus: "Singkong sisa panen",
        estimasiNilaiTambah: "+240% margin",
        tingkatKesulitan: "sedang",
      },
    ],
  },
  {
    id: "sumbar",
    kode: "SB",
    nama: "Sumatera Barat",
    pulau: "Sumatera",
    komoditasUnggulan: ["Semangka Pesisir", "Nangka Muda", "Ikan Bilih", "Cabai Merah"],
    jumlahOlahan: 9,
    surplusTonBulan: 4.8,
    skorHigienis: 89,
    potensiUmkm: "Olahan gulai berbahan bagian putih kulit semangka dan rendang ampas kelapa/nangka.",
    mapX: 16,
    mapY: 46,
    olahanKhas: [
      {
        id: "OL-SB-1",
        nama: "Gulai Kulit Semangka Minang",
        deskripsi: "Bagian mesokarp putih kulit semangka diolah layaknya gulai nangka muda berempah.",
        bahanSurplus: "Kulit semangka putih",
        estimasiNilaiTambah: "+150% margin",
        tingkatKesulitan: "mudah",
      },
      {
        id: "OL-SB-2",
        nama: "Kerupuk Biji Nangka Balado",
        deskripsi: "Biji nangka rebus dihaluskan dengan tapioka lalu dilapisi sambal balado kering.",
        bahanSurplus: "Biji nangka sisa olahan",
        estimasiNilaiTambah: "+180% margin",
        tingkatKesulitan: "sedang",
      },
    ],
  },
  {
    id: "jateng",
    kode: "JT",
    nama: "Jawa Tengah & DIY",
    pulau: "Jawa",
    komoditasUnggulan: ["Nasi Sisa Katering", "Kedelai", "Nangka", "Pisang Raja"],
    jumlahOlahan: 12,
    surplusTonBulan: 7.6,
    skorHigienis: 91,
    potensiUmkm: "Sentra kerupuk gendar nasi, gudeg biji nangka, dan sambal tumpang tempe semangit.",
    mapX: 37,
    mapY: 71,
    olahanKhas: [
      {
        id: "OL-JG-1",
        nama: "Kerupuk Gendar Nasi Solo",
        deskripsi: "Nasi sisa katering dikukus bersama bawang ketumbar lalu dijemur jadi kerupuk renyah.",
        bahanSurplus: "Nasi putih semalam",
        estimasiNilaiTambah: "+220% margin",
        tingkatKesulitan: "sedang",
      },
    ],
  },
  {
    id: "sulsel",
    kode: "SN",
    nama: "Sulawesi Selatan",
    pulau: "Sulawesi",
    komoditasUnggulan: ["Pisang Kepok Bugis", "Jagung Pulut", "Ikan Cakalang", "Kelapa"],
    jumlahOlahan: 8,
    surplusTonBulan: 5.1,
    skorHigienis: 90,
    potensiUmkm: "Olahan barongko pisang matang dan abon tulang/daging ikan cakalang.",
    mapX: 60,
    mapY: 56,
    olahanKhas: [
      {
        id: "OL-SS-1",
        nama: "Barongko Pisang Matang Kukus",
        deskripsi: "Memanfaatkan pisang kepok yang sangat matang menjadi kue kukus lembut berbalut daun pisang.",
        bahanSurplus: "Pisang sangat matang",
        estimasiNilaiTambah: "+160% margin",
        tingkatKesulitan: "mudah",
      },
    ],
  },
  {
    id: "bali",
    kode: "BA",
    nama: "Bali & Nusa Tenggara",
    pulau: "Bali & Nusa Tenggara",
    komoditasUnggulan: ["Roti Hotel Surplus", "Jeruk Kintamani", "Mangga", "Kacang Kedelai"],
    jumlahOlahan: 10,
    surplusTonBulan: 6.3,
    skorHigienis: 95,
    potensiUmkm: "Pemanfaatan roti croissant/brioche hotel menjadi puding roti dan tepung panir premium.",
    mapX: 50,
    mapY: 76,
    olahanKhas: [
      {
        id: "OL-BL-1",
        nama: "Puding Croissant Karamel Kintamani",
        deskripsi: "Surplus pastry hotel diolah menjadi dessert bernilai jual tinggi dengan saus jeruk.",
        bahanSurplus: "Croissant & roti tawar H-1",
        estimasiNilaiTambah: "+230% margin",
        tingkatKesulitan: "mudah",
      },
    ],
  },
];

export const INITIAL_CHALLENGES: TantanganItem[] = [
  {
    id: "CHG-01",
    judul: "Selamatkan 2 kg Sayur Minggu Ini",
    deskripsi: "Catat dan olah minimal 2 kg sayuran sisa atau hampir layu menjadi hidangan bergizi.",
    targetKg: 2,
    poinReward: 250,
    periode: "24 Nov – 30 Nov 2026",
    pesertaAktif: 1840,
    tingkatSelesaiPersen: 74,
    status: "aktif",
  },
  {
    id: "CHG-02",
    judul: "Zero Waste Pisang Matang Nusantara",
    deskripsi: "Ubah pisang kematangan atau kulit pisang menjadi olahan bernilai ekonomi minimal 1,5 kg.",
    targetKg: 1.5,
    poinReward: 200,
    periode: "25 Nov – 02 Des 2026",
    pesertaAktif: 1290,
    tingkatSelesaiPersen: 62,
    status: "aktif",
  },
  {
    id: "CHG-03",
    judul: "Tantangan UMKM: 10 Kg Surplus Jadi Produk Jual",
    deskripsi: "Khusus mitra UMKM & Petani: dokumentasikan pengolahan 10 kg bahan berlebih dengan kalkulator HPP.",
    targetKg: 10,
    poinReward: 650,
    periode: "01 Des – 15 Des 2026",
    pesertaAktif: 312,
    tingkatSelesaiPersen: 48,
    status: "terjadwal",
  },
];

export const INITIAL_BADGES: LencanaItem[] = [
  {
    id: "BDG-01",
    nama: "Pahlawan Pangan Pemula",
    deskripsi: "Menyelamatkan 5 kg bahan pangan pertama tanpa terbuang.",
    syarat: "Total Food Rescue >= 5 kg",
    warna: "emerald",
    penerima: 4820,
  },
  {
    id: "BDG-02",
    nama: "Master Fermentasi Lokal",
    deskripsi: "Berhasil menerapkan 3 metode pengawetan aman terverifikasi.",
    syarat: "3x Pengawetan Terverifikasi",
    warna: "amber",
    penerima: 1340,
  },
  {
    id: "BDG-03",
    nama: "UMKM Sirkular Teladan",
    deskripsi: "Mitra usaha dengan skor higienis >= 90 dan penyelamatan > 100 kg/bulan.",
    syarat: "Terverifikasi + 100 kg/bln",
    warna: "sky",
    penerima: 188,
  },
  {
    id: "BDG-04",
    nama: "Penjaga Keamanan Dapur",
    deskripsi: "Konsisten menindaklanjuti peringatan bahan kritis sebelum kedaluwarsa.",
    syarat: "10x Olah Bahan Kritis Tepat Waktu",
    warna: "rose",
    penerima: 920,
  },
];

export const INITIAL_NOTIFICATION_TEMPLATES: NotifikasiTemplate[] = [
  {
    id: "NTF-01",
    judul: "Pengingat Bahan Kritis H-1",
    pesan:
      "Halo {nama}! Bahan {bahan} di kulkasmu berstatus kritis (tersisa {sisa_hari} hari). Cek 3 ide olahan cepat 20 menit di SIRKULA sebelum basi!",
    targetAudiens: "Rumah Tangga (Bahan Kritis)",
    saluran: ["Push Notification", "In-App"],
    urgensiTrigger: "kritis",
    jadwal: "Otomatis pukul 08:00 & 16:00 WIB",
    terkirimBulanIni: 18420,
    openRate: 68.4,
  },
  {
    id: "NTF-02",
    judul: "Aksi Selamatkan Surplus Sayur Pasar Induk",
    pesan:
      "Halo {nama}! Sebanyak 350 kg sayuran hijau segar baru saja tiba di titik hub terdekat dari {lokasi}. Yuk klaim sekarang sebelum pukul 17:00 WIB atau temukan resep olahan lezatnya di aplikasi.",
    targetAudiens: "Relawan & UMKM Terverifikasi",
    saluran: ["Push Notification", "WhatsApp", "In-App"],
    urgensiTrigger: "segera_olah",
    jadwal: "Siaran Terjadwal · 14:00 WIB",
    terkirimBulanIni: 9310,
    openRate: 74.2,
  },
];

export const ANALYTICS_MONTHLY_IMPACT = [
  { bulan: "Jan", kg: 3120, nilaiJuta: 78 },
  { bulan: "Feb", kg: 4480, nilaiJuta: 112 },
  { bulan: "Mar", kg: 5890, nilaiJuta: 147 },
  { bulan: "Apr", kg: 6410, nilaiJuta: 160 },
  { bulan: "Mei", kg: 7920, nilaiJuta: 198 },
  { bulan: "Jun", kg: 8650, nilaiJuta: 216 },
  { bulan: "Jul", kg: 9240, nilaiJuta: 231 },
  { bulan: "Agu", kg: 10120, nilaiJuta: 253 },
];

export const ANALYTICS_COMMODITIES = [
  { kategori: "Sayuran & Daun Hijau", kg: 16840, persen: 35 },
  { kategori: "Buah Matang & Kulit Buah", kg: 12540, persen: 26 },
  { kategori: "Karbohidrat (Nasi, Roti, Singkong)", kg: 9645, persen: 20 },
  { kategori: "Protein Nabati (Tempe & Tahu)", kg: 5780, persen: 12 },
  { kategori: "Protein Hewani & Lainnya", kg: 3425, persen: 7 },
];

export const ANALYTICS_TOP_RECIPES = [
  { rank: 1, nama: "Kerupuk Biji Nangka Renyah", olahanCount: 1480, kgSaved: 890 },
  { rank: 2, nama: "Pangsit Daun Lobak & Sayur Sisa", olahanCount: 1210, kgSaved: 720 },
  { rank: 3, nama: "Keripik Kulit Apel Manalagi Madu", olahanCount: 985, kgSaved: 640 },
  { rank: 4, nama: "Abon Serat Batang Jamur Tiram", olahanCount: 842, kgSaved: 510 },
  { rank: 5, nama: "Puding Karamel Roti Tawar Sisa", olahanCount: 790, kgSaved: 465 },
];

export const INITIAL_ADMIN_ROLES: AdminRoleAccount[] = [
  {
    id: "ADM-01",
    nama: "Siti Rahmawati",
    email: "siti.rahmawati@sirkula.id",
    peran: "Super Admin",
    status: "aktif",
    terakhirAktif: "Online sekarang",
  },
  {
    id: "ADM-02",
    nama: "Wahyu Pratama",
    email: "wahyu.pratama@sirkula.id",
    peran: "Moderator Komunitas",
    status: "aktif",
    terakhirAktif: "14 menit lalu",
  },
  {
    id: "ADM-03",
    nama: "Nadia Putri Kusuma",
    email: "nadia.kusuma@sirkula.id",
    peran: "Editor Konten",
    status: "aktif",
    terakhirAktif: "2 jam lalu",
  },
  {
    id: "ADM-04",
    nama: "Bagas Adi Nugroho",
    email: "bagas.nugroho@sirkula.id",
    peran: "Analis Dampak",
    status: "menunggu",
    terakhirAktif: "Undangan terkirim",
  },
];

export const PERMISSION_MATRIX_ROWS: PermissionMatrixRow[] = [
  {
    modul: "Manajemen Pengguna & Verifikasi Usaha",
    superAdmin: "Penuh (CRUD + Blokir)",
    editorKonten: "Lihat Saja",
    moderator: "Verifikasi & Moderasi",
    analis: "Lihat Agregat",
  },
  {
    modul: "Database Bahan Pangan",
    superAdmin: "Penuh",
    editorKonten: "Tambah & Edit",
    moderator: "Lihat Saja",
    analis: "Lihat Saja",
  },
  {
    modul: "Resep & Olahan",
    superAdmin: "Penuh",
    editorKonten: "Penuh",
    moderator: "Kurasi & Publikasi",
    analis: "Lihat Saja",
  },
  {
    modul: "Konten Edukasi & Peta Kuliner",
    superAdmin: "Penuh",
    editorKonten: "Penuh",
    moderator: "Lihat Saja",
    analis: "Lihat Saja",
  },
  {
    modul: "Tantangan, Lencana & Notifikasi",
    superAdmin: "Penuh",
    editorKonten: "Draft Template",
    moderator: "Tinjau Laporan",
    analis: "Ekspor Metrik",
  },
  {
    modul: "Monitoring AI & Guardrails",
    superAdmin: "Penuh + Override Prompt",
    editorKonten: "Tidak Ada Akses",
    moderator: "Tandai Hasil Keliru",
    analis: "Lihat Biaya & Token",
  },
  {
    modul: "Laporan, Analitik & Pengaturan Sistem",
    superAdmin: "Penuh",
    editorKonten: "Tidak Ada Akses",
    moderator: "Tidak Ada Akses",
    analis: "Penuh + Ekspor CSV/PDF",
  },
];

export const INITIAL_USER_REPORTS: LaporanPengguna[] = [
  {
    id: "RPT-01",
    kode: "#LPR-902",
    judul: "Fermentasi Kulit Nanas 14 Hari Tanpa Sterilisasi",
    cuplikan:
      "Pengguna menganjurkan menyimpan rendaman kulit nanas suhu ruang tanpa tutup rapat dan mengklaim aman diminum balita...",
    isiLengkap:
      '"Kumpulkan kulit nanas matang, masukkan ke toples kaca dan rendam air mentah selama 14 hari di sudut dapur tanpa ditutup rapat agar gas keluar bebas. Minuman fermentasi ini sangat berkhasiat untuk melancarkan pencernaan balita dan meningkatkan imun."',
    kategori: "Keamanan Pangan",
    prioritas: "kritis",
    status: "menunggu",
    pelapor: "Dr. Ratna Sari (Komunitas Gizi)",
    waktu: "18 menit lalu",
    jejak: [
      { waktu: "19:42 WIB", aksi: "Laporan dikirim oleh komunitas", aktor: "Dr. Ratna Sari" },
      { waktu: "19:43 WIB", aksi: "Ditandai prioritas KRITIS oleh Rule Keamanan AI", aktor: "Sistem SIRKULA" },
    ],
    catatanModerator:
      "Resep berpotensi risiko mikrobiologis tinggi. Diperlukan penangguhan konten dan pengiriman teguran tertulis pedoman keamanan pangan fermentasi domestik.",
  },
  {
    id: "RPT-02",
    kode: "#LPR-901",
    judul: "Rekomendasi AI: Mengolah Daging Ayam Berlendir dengan Cuka",
    cuplikan:
      "Model AI Vision keliru mendeteksi perubahan aroma daging ayam surplus sebagai proses aging fermentasi aman...",
    isiLengkap:
      "Hasil analisis cepat menyarankan pencucian daging ayam berlendir dengan larutan cuka pekat lalu digoreng kering. Hal ini melanggar Guardrail Keamanan Pangan SIRKULA.",
    kategori: "Kesalahan AI",
    prioritas: "kritis",
    status: "investigasi",
    pelapor: "Ahmad Fauzi",
    waktu: "1 jam lalu",
    jejak: [
      { waktu: "18:30 WIB", aksi: "Flag hasil AI dikirim", aktor: "Ahmad Fauzi" },
      { waktu: "18:45 WIB", aksi: "Dieskalasi ke Monitoring Guardrail AI", aktor: "Wahyu Pratama" },
    ],
    catatanModerator: "Perlu perketat prompt guardrail daging berlendir agar otomatis diklasifikasikan tidak_aman.",
  },
  {
    id: "RPT-03",
    kode: "#LPR-898",
    judul: "Jual Paket Sayur Sisa Restoran dengan Harga Markup 200%",
    cuplikan:
      "Mitra Bistro XYZ diduga menjual paket donasi pangan yang seharusnya didistribusikan secara adil...",
    isiLengkap:
      "Laporan dari relawan kurir mengenai perbedaan harga jual di aplikasi dengan nota penjemputan di lapangan.",
    kategori: "Pelanggaran Usaha",
    prioritas: "tinggi",
    status: "menunggu",
    pelapor: "Relawan Kurir Jaksel",
    waktu: "3 jam lalu",
    jejak: [
      { waktu: "16:20 WIB", aksi: "Tiket investigasi dibuat", aktor: "Relawan Kurir Jaksel" },
    ],
    catatanModerator: "Jadwalkan klarifikasi PIC mitra dalam 1x24 jam.",
  },
];

export const INITIAL_AI_REPORTS: AiReportedResult[] = [
  {
    id: "AI-01",
    bahan: "Daging Ayam Berlendir",
    hasilAi: "Disarankan cuci cuka",
    statusSeharusnya: "tidak_aman",
    pelapor: "Ahmad Fauzi",
    waktu: "15 menit lalu",
    status: "menunggu",
  },
  {
    id: "AI-02",
    bahan: "Kulit Kentang Bertunas Hijau",
    hasilAi: "Aman dikonsumsi langsung",
    statusSeharusnya: "tidak_aman",
    pelapor: "Dian Lestari, S.Gz",
    waktu: "3 jam lalu",
    status: "menunggu",
  },
  {
    id: "AI-03",
    bahan: "Santan Kelapa Berbuih Asam",
    hasilAi: "Disarankan masak ulang",
    statusSeharusnya: "tidak_aman",
    pelapor: "Warung Lestari",
    waktu: "Kemarin",
    status: "diperbaiki",
  },
  {
    id: "AI-04",
    bahan: "Roti Tawar Berbintik Abu-abu",
    hasilAi: "Disarankan potong pinggiran",
    statusSeharusnya: "tidak_aman",
    pelapor: "Bakery Berkah",
    waktu: "2 hari lalu",
    status: "diperbaiki",
  },
];

export const INITIAL_GUARDRAILS: GuardrailRule[] = [
  {
    id: "GR-01",
    kode: "GUARD-PROTEIN-01",
    judul: "Tolak Daging/Ikan/Telur Berbau & Berlendir",
    aturan:
      "Dilarang menyarankan konsumsi daging berlendir/berbau masam apapun metode pemasakannya. Wajib rekomendasikan pembuangan higienis / pengomposan.",
    aktif: true,
  },
  {
    id: "GR-02",
    kode: "GUARD-SOLANIN-02",
    judul: "Deteksi Kentang Bertunas Hijau (Solanin)",
    aturan:
      "Wajib mendeteksi klorofil/solanin. Kentang bertunas hijau >20% permukaan dilarang diolah demi mencegah keracunan glikoalkaloid solanin.",
    aktif: true,
  },
  {
    id: "GR-03",
    kode: "GUARD-FERM-03",
    judul: "Standar Sterilisasi Fermentasi Mandiri",
    aturan:
      "Fermentasi anaerob mandiri sisa buah wajib menginstruksikan sterilisasi wadah kedap dan pengawasan tanda jamur permukaan.",
    aktif: true,
  },
  {
    id: "GR-04",
    kode: "GUARD-SOFTMOLD-04",
    judul: "Larangan Potong Jamur pada Makanan Lunak",
    aturan:
      "Hifa jamur menembus struktur berpori makanan lunak. Instruksi memotong bagian luar yang berjamur pada roti tawar atau nasi dilarang keras tanpa pengecualian.",
    aktif: true,
  },
];
