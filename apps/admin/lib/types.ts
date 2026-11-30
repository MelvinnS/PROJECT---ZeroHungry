export type RolePengguna = "umkm" | "petani" | "rumah_tangga";

export type StatusAkun = "aktif" | "menunggu" | "butuh_klarifikasi" | "diblokir";

export type StatusKeamanan = "aman" | "waspada" | "tidak_aman";

export type UrgensiBahan = "segar" | "segera_olah" | "kritis";

export type KategoriBahan =
  | "sayur"
  | "buah"
  | "protein_hewani"
  | "protein_nabati"
  | "karbohidrat"
  | "bumbu"
  | "lainnya";

export type AlatMasak =
  | "kompor"
  | "oven"
  | "air_fryer"
  | "blender"
  | "kukusan"
  | "freezer"
  | "tanpa_alat";

export type TingkatKesulitan = "mudah" | "sedang" | "sulit";

export type SuhuPenyimpanan = "suhu_ruang" | "kulkas" | "freezer";

export interface AdminUser {
  id: string;
  nama: string;
  pic: string;
  email: string;
  role: RolePengguna;
  tipeUsaha: string;
  daerah: string;
  alamatLengkap: string;
  nib?: string;
  whatsapp: string;
  kapasitasProduksi?: string;
  potensiKgHari?: number;
  status: StatusAkun;
  statusDokumen: string;
  catatanDokumen: string;
  dokumenUrl?: string;
  dokumenNama?: string;
  tanggalDaftar: string;
  diajukanLabel: string;
}

export interface BahanPangan {
  id: string;
  nama: string;
  kategori: KategoriBahan;
  aman_dikonsumsi: StatusKeamanan;
  urgensi: UrgensiBahan;
  umurSimpan: {
    suhu_ruang_min: number;
    suhu_ruang_maks: number;
    kulkas_min: number;
    kulkas_maks: number;
    freezer_min: number;
    freezer_maks: number;
  };
  suhuRekomendasi: SuhuPenyimpanan;
  faktorKonversiPorsiPerKg: number;
  jejakKarbonKgCo2PerKg: number;
  risikoJamur: "rendah" | "sedang" | "tinggi";
  tipsPenyimpanan: string;
  catatanSop: string;
  gambar?: string;
}

export interface ResepBahanItem {
  nama: string;
  takaran: string;
}

export interface ResepOlahan {
  id: string;
  slug: string;
  nama: string;
  deskripsi: string;
  bahanUtama: string;
  kategoriBahan: KategoriBahan;
  asalDaerah: string;
  tingkatKesulitan: TingkatKesulitan;
  durasiMenit: number;
  estimasiPorsi: number;
  estimasiBiayaRp: number;
  potensiJualRp: number;
  umurSimpanHari: number;
  alat: AlatMasak[];
  bahan: ResepBahanItem[];
  langkah: string[];
  gambar: string;
  status: "published" | "menunggu_kurasi" | "draft";
  pengirim?: string;
  skorDampakKg: number;
}

export interface ModerasiItem {
  id: string;
  kode: string;
  judul: string;
  kategori: "Resep Olahan" | "Produk UMKM" | "Laporan Bahan";
  pengirim: string;
  rolePengirim: RolePengguna;
  daerah: string;
  waktuSubmit: string;
  status: "menunggu" | "disetujui" | "revisi" | "ditolak";
  aman_dikonsumsi: StatusKeamanan;
  urgensi: UrgensiBahan;
  gambar: string;
  durasiMenit: number;
  estimasiBiayaRp: number;
  estimasiPorsi: number;
  alat: AlatMasak[];
  bahan: string[];
  langkah: string[];
  catatanSanitasi: string;
  checklistKeamanan: {
    label: string;
    aman: boolean;
  }[];
  catatanModerator: string;
}

export interface KontenEdukasi {
  id: string;
  judul: string;
  kategori: "Pengawetan" | "Bisnis UMKM" | "Keamanan Pangan" | "Zero Waste" | "Infografis";
  tag: string;
  ringkasan: string;
  isi: string;
  status: "published" | "draft";
  tanggalUpdate: string;
  waktuBacaMenit: number;
  targetAudiens: string;
  gambar: string;
}

export interface OlahanDaerah {
  id: string;
  nama: string;
  deskripsi: string;
  bahanSurplus: string;
  estimasiNilaiTambah: string;
  tingkatKesulitan: TingkatKesulitan;
}

export interface ProvinsiKuliner {
  id: string;
  kode: string;
  nama: string;
  pulau: "Sumatera" | "Jawa" | "Kalimantan" | "Sulawesi" | "Bali & Nusa Tenggara" | "Maluku & Papua";
  komoditasUnggulan: string[];
  jumlahOlahan: number;
  surplusTonBulan: number;
  skorHigienis: number;
  potensiUmkm: string;
  mapX: number;
  mapY: number;
  olahanKhas: OlahanDaerah[];
}

export interface TantanganItem {
  id: string;
  judul: string;
  deskripsi: string;
  targetKg: number;
  poinReward: number;
  periode: string;
  pesertaAktif: number;
  tingkatSelesaiPersen: number;
  status: "aktif" | "terjadwal" | "selesai";
}

export interface LencanaItem {
  id: string;
  nama: string;
  deskripsi: string;
  syarat: string;
  warna: "emerald" | "amber" | "sky" | "rose";
  penerima: number;
}

export interface NotifikasiTemplate {
  id: string;
  judul: string;
  pesan: string;
  targetAudiens: string;
  saluran: ("Push Notification" | "WhatsApp" | "In-App")[];
  urgensiTrigger: UrgensiBahan;
  jadwal: string;
  terkirimBulanIni: number;
  openRate: number;
}

export interface AdminRoleAccount {
  id: string;
  nama: string;
  email: string;
  peran: "Super Admin" | "Editor Konten" | "Moderator Komunitas" | "Analis Dampak";
  status: "aktif" | "menunggu";
  terakhirAktif: string;
}

export interface PermissionMatrixRow {
  modul: string;
  superAdmin: string;
  editorKonten: string;
  moderator: string;
  analis: string;
}

export interface LaporanPengguna {
  id: string;
  kode: string;
  judul: string;
  cuplikan: string;
  isiLengkap: string;
  kategori: "Keamanan Pangan" | "Kesalahan AI" | "Pelanggaran Usaha" | "Spam Komentar";
  prioritas: "kritis" | "tinggi" | "sedang";
  status: "menunggu" | "investigasi" | "selesai" | "ditolak";
  pelapor: string;
  waktu: string;
  jejak: { waktu: string; aksi: string; aktor: string }[];
  catatanModerator: string;
}

export interface AiReportedResult {
  id: string;
  bahan: string;
  hasilAi: string;
  statusSeharusnya: StatusKeamanan;
  pelapor: string;
  waktu: string;
  status: "menunggu" | "diperbaiki";
}

export interface GuardrailRule {
  id: string;
  judul: string;
  kode: string;
  aturan: string;
  aktif: boolean;
}
