"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Leaf,
  Edit3,
  ArrowRight,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  BookOpen,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { FoodImage } from "@/components/ui/FoodImage";
import { formatRupiah } from "@/lib/format";

export interface RecipeModerationEntry {
  id: string;
  kode: string;
  judul: string;
  kategoriLabel: string;
  kategoriSurplus: "Karbohidrat & Biji" | "Jamur & Sayur" | "Kulit Buah" | "Sayuran Daun";
  penulis: string;
  inisial: string;
  organisasi: string;
  lokasi: string;
  resepLolos: number;
  waktuSubmit: string;
  isBaru?: boolean;
  surplusLabel: string;
  badgeType: "sanitasi" | "mitra" | "peringatan";
  badgeText: string;
  durasiMenit: number;
  hematPersen?: number;
  biayaTambahanRp: number;
  kesulitan: "Mudah" | "Sedang" | "Sulit";
  porsiLabel: string;
  surplusScore: string;
  edibleLabel: string;
  gambar: string;
  status: "menunggu" | "revisi" | "ditolak" | "disetujui";
  bahan: { nama: string; takaran: string }[];
  langkah: { judul: string; deskripsi: string }[];
  catatanSanitasi: string;
  catatanKurator: string;
}

const INITIAL_SUBMISSIONS: RecipeModerationEntry[] = [
  {
    id: "MOD-089",
    kode: "#RSC-2025-089",
    judul: "Kerupuk Biji Nangka Renyah Gurih",
    kategoriLabel: "CAMILAN REMAHAN SURPLUS",
    kategoriSurplus: "Karbohidrat & Biji",
    penulis: "Dewi Sartika",
    inisial: "DS",
    organisasi: "Relawan Dapur Bandung",
    lokasi: "Bandung, Jawa Barat",
    resepLolos: 14,
    waktuSubmit: "2 jam lalu",
    isBaru: true,
    surplusLabel: "Surplus: Biji Nangka (400g)",
    badgeType: "sanitasi",
    badgeText: "Sanitasi Lengkap",
    durasiMenit: 35,
    hematPersen: 85,
    biayaTambahanRp: 8000,
    kesulitan: "Mudah",
    porsiLabel: "4 Toples",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/kerupuk-gendar-nasi.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Biji Nangka Rebus (Bahan Utama Sisa)", takaran: "400 gram" },
      { nama: "Tepung Tapioka / Singkong", takaran: "150 gram" },
      { nama: "Bawang Putih, Ketumbar, Garam", takaran: "Secukupnya" },
      { nama: "Minyak Goreng Kelapa (Penggorengan)", takaran: "250 ml" },
    ],
    langkah: [
      {
        judul: "Perebusan Awal:",
        deskripsi:
          "Rebus biji nangka minimal 30 menit hingga kulit ari mengelupas dan tekstur empuk. Buang air rebusan pertama untuk membuang getah getir.",
      },
      {
        judul: "Penghalusan & Pengadonan:",
        deskripsi:
          "Haluskan biji nangka matang dengan ulekan/blender bersama bumbu, campur tapioka sampai kalis.",
      },
      {
        judul: "Pengeringan & Penggorengan:",
        deskripsi:
          "Iris tipis lonjongan adonan kukus, jemur 1 hari terik, lalu goreng dengan minyak panas stabil.",
      },
    ],
    catatanSanitasi:
      "Biji nangka mentah mengandung zat tanin. Petunjuk perebusan minimal 30 menit sudah memenuhi standar keamanan konsumsi pangan.",
    catatanKurator:
      "Mohon tambahkan foto langkah penirisan dan pastikan durasi perebusan biji nangka ditekankan agar getah hilang tuntas. Takaran garam sebaiknya dicantumkan dalam sendok teh (sdt).",
  },
  {
    id: "MOD-088",
    kode: "#RSC-2025-088",
    judul: "Abon Serat Batang Jamur Tiram",
    kategoriLabel: "LAUK KERING UMKM",
    kategoriSurplus: "Jamur & Sayur",
    penulis: "Chef Aris Prasetyo",
    inisial: "AP",
    organisasi: "Dapur Lestari UMKM",
    lokasi: "Sleman, D.I Yogyakarta",
    resepLolos: 21,
    waktuSubmit: "5 jam lalu",
    surplusLabel: "Surplus: Tangkai Jamur Tiram (600g)",
    badgeType: "mitra",
    badgeText: "Mitra Terverifikasi",
    durasiMenit: 60,
    biayaTambahanRp: 12000,
    kesulitan: "Sedang",
    porsiLabel: "6 Pouch",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/kering-tempe-manis.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Tangkai Jamur Tiram Sisa Sortir", takaran: "600 gram" },
      { nama: "Santan Kelapa Kental", takaran: "120 ml" },
      { nama: "Bawang Merah, Bawang Putih, Lengkuas", takaran: "100 gram" },
      { nama: "Gula Merah Sisir & Ketumbar", takaran: "2 sdm" },
    ],
    langkah: [
      {
        judul: "Pencucian & Penyeratan:",
        deskripsi:
          "Cuci bersih pangkal tangkai jamur dari sisa media tanam, kukus 15 menit lalu suwir halus menyerupai serat daging.",
      },
      {
        judul: "Penyangraian Bumbu:",
        deskripsi:
          "Masak suwiran jamur bersama bumbu halus dan santan dengan api kecil sambil terus diaduk hingga kering kecokelatan.",
      },
      {
        judul: "Penirisan Minyak:",
        deskripsi:
          "Peras menggunakan spinner atau tisu food-grade agar abon tahan hingga 3 minggu di suhu ruang.",
      },
    ],
    catatanSanitasi:
      "Pastikan pangkal tangkai jamur yang masih menempel serbuk kayu dipotong 1 cm sebelum dicuci mengalir.",
    catatanKurator: "",
  },
  {
    id: "MOD-087",
    kode: "#RSC-2025-087",
    judul: "Selai Kulit Apel Malang & Kayu Manis",
    kategoriLabel: "OLESAN MANIS ZERO-WASTE",
    kategoriSurplus: "Kulit Buah",
    penulis: "Budi Prakoso",
    inisial: "BP",
    organisasi: "Komunitas Nol Sampah",
    lokasi: "Kota Batu, Jawa Timur",
    resepLolos: 9,
    waktuSubmit: "Kemarin, 16:45",
    surplusLabel: "Surplus: Kulit Apel (350g)",
    badgeType: "peringatan",
    badgeText: "Perlu Cek Residu Pestisida",
    durasiMenit: 30,
    biayaTambahanRp: 9500,
    kesulitan: "Mudah",
    porsiLabel: "3 Jar",
    surplusScore: "Surplus Score: B+ (Baik)",
    edibleLabel: "95% Edible Waste",
    gambar: "/images/katalog/bolu-pisang-kukus.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Kulit & Biji Tengah Apel Malang", takaran: "350 gram" },
      { nama: "Gula Pasir / Gula Aren", takaran: "120 gram" },
      { nama: "Kayu Manis Batang & Air Lemon", takaran: "1 batang + 1 sdm" },
    ],
    langkah: [
      {
        judul: "Perendaman Food-Grade:",
        deskripsi:
          "Rendam kulit apel dalam larutan air garam atau soda kue 10 menit lalu bilas bersih di air mengalir untuk meluruhkan residu lilin.",
      },
      {
        judul: "Perebusan Pektin:",
        deskripsi:
          "Rebus kulit apel dengan 200 ml air dan kayu manis hingga lunak, saring ampas kasar atau blender halus sesuai tekstur.",
      },
      {
        judul: "Pengentalan & Sterilisasi Jar:",
        deskripsi:
          "Masak dengan gula dan air lemon sampai mengental mengilap, lalu tuang ke jar kaca steril.",
      },
    ],
    catatanSanitasi:
      "Wajib mencantumkan langkah perendaman soda kue/air garam minimal 10 menit sebelum kulit apel diolah.",
    catatanKurator: "",
  },
  {
    id: "MOD-086",
    kode: "#RSC-2025-086",
    judul: "Pangsit Isi Tahu & Daun Lobak Sisa",
    kategoriLabel: "CAMILAN KUKUS / GORENG",
    kategoriSurplus: "Sayuran Daun",
    penulis: "Rina Melati",
    inisial: "RM",
    organisasi: "Food Hero Surabaya",
    lokasi: "Surabaya, Jawa Timur",
    resepLolos: 18,
    waktuSubmit: "Kemarin, 14:20",
    surplusLabel: "Surplus: Daun Lobak (250g)",
    badgeType: "sanitasi",
    badgeText: "Sanitasi Lengkap",
    durasiMenit: 25,
    biayaTambahanRp: 7500,
    kesulitan: "Mudah",
    porsiLabel: "24 Pcs",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Daun Lobak Segar Sisa Pasar", takaran: "250 gram" },
      { nama: "Tahu Putih Hancur", takaran: "200 gram" },
      { nama: "Kulit Pangsit Siap Pakai", takaran: "24 lembar" },
      { nama: "Minyak Wijen & Bawang Putih", takaran: "1 sdm" },
    ],
    langkah: [
      {
        judul: "Blanching Daun Lobak:",
        deskripsi:
          "Rebus cepat daun lobak 1 menit lalu peras airnya hingga tuntas dan cincang halus.",
      },
      {
        judul: "Pencampuran Isian:",
        deskripsi:
          "Aduk rata tahu putih peras, daun lobak cincang, bawang putih, garam, merica, dan minyak wijen.",
      },
      {
        judul: "Pembungkusan & Kukus:",
        deskripsi: "Isi kulit pangsit, lipat rapat, dan kukus 12 menit hingga matang merata.",
      },
    ],
    catatanSanitasi:
      "Tahu putih yang digunakan harus masih beraroma segar (tidak asam) dan daun lobak dicuci 3 kali bilasan.",
    catatanKurator: "",
  },
  {
    id: "MOD-085",
    kode: "#RSC-2025-085",
    judul: "Keripik Kulit Pisang Kepok Krispi",
    kategoriLabel: "CAMILAN REMAHAN SURPLUS",
    kategoriSurplus: "Kulit Buah",
    penulis: "Siti Aminah",
    inisial: "SA",
    organisasi: "Dapur Sehat Malang",
    lokasi: "Malang, Jawa Timur",
    resepLolos: 11,
    waktuSubmit: "2 hari lalu",
    surplusLabel: "Surplus: Kulit Pisang (500g)",
    badgeType: "sanitasi",
    badgeText: "Sanitasi Lengkap",
    durasiMenit: 30,
    biayaTambahanRp: 6500,
    kesulitan: "Mudah",
    porsiLabel: "5 Bungkus",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/keripik-kulit-pisang-krispi.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Kulit Pisang Kepok Bagian Dalam", takaran: "500 gram" },
      { nama: "Tepung Beras & Maizena", takaran: "120 gram" },
      { nama: "Air Kapur Sirih & Garam", takaran: "1 sdt" },
    ],
    langkah: [
      {
        judul: "Pengerokan & Perendaman:",
        deskripsi:
          "Kerok bagian dalam kulit pisang yang bersih dan rendam dalam air garam 15 menit untuk menghilangkan getah.",
      },
      {
        judul: "Pelapisan Tepung & Goreng:",
        deskripsi:
          "Balur dengan adonan tepung bumbu tipis lalu goreng hingga kering renyah keemasan.",
      },
    ],
    catatanSanitasi: "Gunakan hanya kulit pisang kuning segar tanpa bercak busuk hitam.",
    catatanKurator: "",
  },
  {
    id: "MOD-084",
    kode: "#RSC-2025-084",
    judul: "Mendol Tempe Sisa Pedas Gurih",
    kategoriLabel: "LAUK HARIAN RUMAH TANGGA",
    kategoriSurplus: "Jamur & Sayur",
    penulis: "Hendra Wijaya",
    inisial: "HW",
    organisasi: "Relawan Batu",
    lokasi: "Kota Batu, Jawa Timur",
    resepLolos: 7,
    waktuSubmit: "2 hari lalu",
    surplusLabel: "Surplus: Tempe Hampir Lewat (400g)",
    badgeType: "mitra",
    badgeText: "Mitra Terverifikasi",
    durasiMenit: 25,
    biayaTambahanRp: 5000,
    kesulitan: "Mudah",
    porsiLabel: "12 Potong",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/mendol-tempe-pedas-gurih.jpg",
    status: "menunggu",
    bahan: [
      { nama: "Tempe Semangit Segar", takaran: "400 gram" },
      { nama: "Daun Jeruk & Kencur", takaran: "5 lembar + 2 cm" },
    ],
    langkah: [
      {
        judul: "Kukus & Haluskan:",
        deskripsi: "Kukus tempe 10 menit terlebih dahulu lalu tumbuk kasar bersama bumbu halus.",
      },
      {
        judul: "Bentuk & Goreng:",
        deskripsi: "Kepal lonjong padat dan goreng dengan minyak panas hingga kecokelatan.",
      },
    ],
    catatanSanitasi: "Tempe tidak boleh berlendir atau berjamur hitam/hijau.",
    catatanKurator: "",
  },
  {
    id: "MOD-083",
    kode: "#RSC-2025-083",
    judul: "Sawut Singkong Gula Merah Kukus",
    kategoriLabel: "JAJANAN PASAR",
    kategoriSurplus: "Karbohidrat & Biji",
    penulis: "Larasati Putri",
    inisial: "LP",
    organisasi: "Komunitas Pangan Solo",
    lokasi: "Surakarta, Jawa Tengah",
    resepLolos: 12,
    waktuSubmit: "3 hari lalu",
    surplusLabel: "Surplus: Singkong Kupas (600g)",
    badgeType: "sanitasi",
    badgeText: "Sanitasi Lengkap",
    durasiMenit: 35,
    biayaTambahanRp: 7000,
    kesulitan: "Mudah",
    porsiLabel: "6 Porsi",
    surplusScore: "Surplus Score: A (Tinggi)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/sawut-singkong-gula-merah.jpg",
    status: "revisi",
    bahan: [
      { nama: "Singkong Kupas Sisa Panen", takaran: "600 gram" },
      { nama: "Gula Merah Sisir", takaran: "120 gram" },
    ],
    langkah: [
      {
        judul: "Serut & Kukus:",
        deskripsi: "Serut kasar singkong, campur gula merah dan sejumput garam lalu kukus 25 menit.",
      },
    ],
    catatanSanitasi: "Pastikan bagian singkong yang membiru/keras sudah dibuang.",
    catatanKurator: "Mohon lengkapi takaran kelapa parut taburan agar akurat.",
  },
  {
    id: "MOD-082",
    kode: "#RSC-2025-082",
    judul: "Nasi Goreng Daun Jeruk & Batang Sawi",
    kategoriLabel: "MENU CEPAT RUMAH TANGGA",
    kategoriSurplus: "Sayuran Daun",
    penulis: "Raka Pratama",
    inisial: "RP",
    organisasi: "Relawan Jakarta",
    lokasi: "Jakarta Selatan",
    resepLolos: 5,
    waktuSubmit: "4 hari lalu",
    surplusLabel: "Surplus: Nasi & Batang Sawi (500g)",
    badgeType: "peringatan",
    badgeText: "Perlu Cek Residu Pestisida",
    durasiMenit: 15,
    biayaTambahanRp: 6000,
    kesulitan: "Mudah",
    porsiLabel: "2 Porsi",
    surplusScore: "Surplus Score: B+ (Baik)",
    edibleLabel: "100% Edible Waste",
    gambar: "/images/katalog/nasi-goreng-daun-jeruk.jpg",
    status: "ditolak",
    bahan: [
      { nama: "Nasi Putih Sisa", takaran: "350 gram" },
      { nama: "Batang Sawi Cincang", takaran: "150 gram" },
    ],
    langkah: [
      {
        judul: "Tumis & Aduk:",
        deskripsi: "Tumis bumbu dan batang sawi hingga layu lalu masukkan nasi dan daun jeruk.",
      },
    ],
    catatanSanitasi: "Nasi sisa wajib disimpan di kulkas maksimal 24 jam dan tidak berbau basi.",
    catatanKurator: "Foto hasil akhir kurang jelas dan suhu penyimpanan nasi belum dicantumkan.",
  },
];

const QUICK_NOTES = [
  "Tambahkan SOP Higiene",
  "Perjelas Takaran Bumbu",
  "Foto Kurang Jelas",
];

const ITEMS_PER_PAGE = 4;

interface RecipeModerationTabProps {
  onNotify: (msg: string) => void;
}

export const RecipeModerationTab: React.FC<RecipeModerationTabProps> = ({ onNotify }) => {
  const [items, setItems] = useState<RecipeModerationEntry[]>(INITIAL_SUBMISSIONS);
  const [statusTab, setStatusTab] = useState<"menunggu" | "revisi" | "ditolak">("menunggu");
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<string>("semua");
  const [sortBy, setSortBy] = useState<"terbaru" | "durasi">("terbaru");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>("MOD-089");

  const menungguCount = items.filter((i) => i.status === "menunggu").length;
  const revisiCount = items.filter((i) => i.status === "revisi").length;
  const ditolakCount = items.filter((i) => i.status === "ditolak").length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (item.status !== statusTab) return false;
      if (kategoriFilter !== "semua" && item.kategoriSurplus !== kategoriFilter) return false;
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        item.penulis.toLowerCase().includes(q) ||
        item.organisasi.toLowerCase().includes(q) ||
        item.kode.toLowerCase().includes(q)
      );
    });
    if (sortBy === "durasi") {
      return [...list].sort((a, b) => a.durasiMenit - b.durasiMenit);
    }
    return list;
  }, [items, statusTab, search, kategoriFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const selected =
    items.find((i) => i.id === selectedId) ?? paginated[0] ?? filtered[0] ?? null;

  const updateCuratorNote = (id: string, note: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, catatanKurator: note } : item))
    );
  };

  const appendQuickNote = (id: string, tag: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const prefix = target.catatanKurator.trim() ? `${target.catatanKurator.trim()} ` : "";
    updateCuratorNote(id, `${prefix}[${tag}]`);
  };

  const handleDecision = (
    id: string,
    nextStatus: "disetujui" | "revisi" | "ditolak",
    judul: string
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    const nextCandidate = items.find((i) => i.id !== id && i.status === statusTab);
    if (nextCandidate) setSelectedId(nextCandidate.id);

    if (nextStatus === "disetujui") {
      onNotify(`Resep "${judul}" disetujui & diterbitkan ke katalog!`);
    } else if (nextStatus === "revisi") {
      onNotify(`Permintaan revisi dikirimkan untuk "${judul}".`);
    } else {
      onNotify(`Resep "${judul}" ditolak dari antrean moderasi.`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* ─── Left Column: Filter & Queue Cards (7 cols) ─── */}
      <div className="lg:col-span-7 space-y-4">
        {/* Sub-Filter Card */}
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStatusTab("menunggu");
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusTab === "menunggu"
                  ? "bg-[#14532D] text-white"
                  : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50"
              }`}
            >
              <span>Menunggu Review</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                  statusTab === "menunggu"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {menungguCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusTab("revisi");
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusTab === "revisi"
                  ? "bg-[#14532D] text-white"
                  : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50"
              }`}
            >
              <span>Perlu Revisi</span>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[11px] font-bold">
                {revisiCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusTab("ditolak");
                setCurrentPage(1);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusTab === "ditolak"
                  ? "bg-[#14532D] text-white"
                  : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50"
              }`}
            >
              <span>Ditolak</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 dark:bg-emerald-950 dark:text-emerald-200 text-[11px] font-bold">
                {ditolakCount}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari judul resep atau nama kontributor..."
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>

            <select
              value={kategoriFilter}
              onChange={(e) => {
                setKategoriFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter kategori surplus"
              className="h-9 px-3 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
            >
              <option value="semua">Kategori Surplus</option>
              <option value="Karbohidrat & Biji">Karbohidrat &amp; Biji</option>
              <option value="Jamur & Sayur">Jamur &amp; Sayur</option>
              <option value="Kulit Buah">Kulit Buah</option>
              <option value="Sayuran Daun">Sayuran Daun</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "terbaru" | "durasi")}
              aria-label="Urutkan antrean"
              className="h-9 px-3 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
            >
              <option value="terbaru">Urutkan: Terbaru</option>
              <option value="durasi">Urutkan: Tercepat</option>
            </select>
          </div>
        </Card>

        {/* Queue Cards */}
        <div className="space-y-3.5">
          {paginated.length === 0 ? (
            <Card className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto" />
              <p className="text-sm font-bold text-[#111827] dark:text-white">
                Tidak ada antrean di kategori ini
              </p>
              <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
                Semua kiriman pada status ini telah selesai ditinjau.
              </p>
            </Card>
          ) : (
            paginated.map((item) => {
              const isSelected = selected?.id === item.id;
              return (
                <Card
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`p-4 cursor-pointer transition-all ${
                    isSelected
                      ? "border-[#15803D] ring-1 ring-[#15803D]/30 bg-[#F0FDF4]/35 dark:bg-[#142D1F]"
                      : "hover:border-[#15803D]/40"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Thumbnail */}
                    <div className="relative w-full sm:w-28 h-24 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-emerald-950">
                      <FoodImage src={item.gambar} alt={item.judul} />
                      {item.isBaru && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#15803D] text-white text-[10px] font-bold shadow-xs">
                          Baru
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-[#111827] dark:text-white leading-snug">
                          {item.judul}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B] dark:text-emerald-200/60 whitespace-nowrap shrink-0">
                          <Clock className="w-3 h-3" />
                          {item.waktuSubmit}
                        </span>
                      </div>

                      <p className="text-xs text-[#64748B] dark:text-emerald-200/75">
                        Oleh <strong className="text-[#111827] dark:text-white">{item.penulis}</strong> ·{" "}
                        {item.organisasi}
                      </p>

                      {/* Surplus & Sanity Pills */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/70 text-[#14532D] dark:text-emerald-300 text-[11px] font-semibold">
                          <Leaf className="w-3 h-3 shrink-0" />
                          {item.surplusLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            item.badgeType === "peringatan"
                              ? "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-[#F8FAFC] dark:bg-[#0E1F15] text-[#64748B] dark:text-emerald-200/80 border border-[#E2E8F0] dark:border-emerald-900/50"
                          }`}
                        >
                          {item.badgeType === "peringatan" ? (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          ) : (
                            <ShieldCheck className="w-3 h-3 text-[#15803D] shrink-0" />
                          )}
                          {item.badgeText}
                        </span>
                      </div>

                      {/* Duration / Savings chips */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] dark:text-emerald-200/70">
                        <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                          {item.durasiMenit} Menit
                        </span>
                        {item.hematPersen && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                            Hemat {item.hematPersen}%
                          </span>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div className="pt-2 border-t border-[#E2E8F0]/70 dark:border-emerald-900/40 flex flex-wrap items-center justify-between gap-2">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D] dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                            Sedang Diperiksa di Panel Kanan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#14532D] dark:text-emerald-300 hover:underline">
                            Buka Pratinjau Resep
                            <ArrowRight className="w-3 h-3" />
                          </span>
                        )}

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleDecision(item.id, "ditolak", item.judul)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-semibold border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-300 transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            Tolak
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(item.id, "revisi", item.judul)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-semibold border border-amber-200 bg-[#FEF6E7] text-[#B87A00] hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-300 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            Minta Revisi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(item.id, "disetujui", item.judul)}
                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-[11px] font-semibold bg-[#14532D] hover:bg-[#15803D] text-white transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Setujui
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        <Card className="px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-emerald-200/70">
          <span>
            Menampilkan{" "}
            <strong className="text-[#111827] dark:text-white">
              {filtered.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(safePage * ITEMS_PER_PAGE, filtered.length)}
            </strong>{" "}
            dari <strong className="text-[#111827] dark:text-white">{filtered.length}</strong>{" "}
            antrean moderasi
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Halaman sebelumnya"
              className="w-7 h-7 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded-full text-xs font-semibold cursor-pointer ${
                  page === safePage
                    ? "bg-[#14532D] text-white"
                    : "border border-[#E2E8F0] dark:border-emerald-900/60 text-[#64748B]"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Halaman berikutnya"
              className="w-7 h-7 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </Card>
      </div>

      {/* ─── Right Column: Sticky Preview & Curation Desk (5 cols) ─── */}
      {selected && (
        <Card className="lg:col-span-5 overflow-hidden sticky top-24 shadow-md">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/70">
                PRATINJAU &amp; KURASI
              </p>
              <h2 className="text-base font-bold text-[#111827] dark:text-white mt-0.5">
                Detail Pengajuan Resep
              </h2>
            </div>
            <div className="text-right">
              <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950 dark:text-emerald-300">
                {selected.status === "menunggu"
                  ? "Menunggu Kurasi"
                  : selected.status === "revisi"
                  ? "Perlu Revisi"
                  : selected.status === "disetujui"
                  ? "Disetujui"
                  : "Ditolak"}
              </span>
              <p className="text-[10px] text-[#64748B] dark:text-emerald-200/60 mt-1">
                ID: {selected.kode}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-5 max-h-[74vh] overflow-y-auto">
            {/* Contributor Box */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                  {selected.inisial}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1 truncate">
                    {selected.penulis}
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-emerald-200/70 truncate">
                    {selected.lokasi} · {selected.resepLolos} Resep Lolos
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#64748B] shrink-0" />
            </div>

            {/* Hero Image with Overlay */}
            <div className="relative h-44 w-full rounded-2xl overflow-hidden bg-slate-200">
              <FoodImage src={selected.gambar} alt={selected.judul} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-[#14532D] text-[10px] font-bold shadow-xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                {selected.surplusScore}
              </span>
              <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                <p className="text-[10px] font-bold tracking-wider uppercase text-emerald-300">
                  {selected.kategoriLabel}
                </p>
                <h3 className="text-base font-extrabold leading-snug mt-0.5">{selected.judul}</h3>
              </div>
            </div>

            {/* 4 Metric Pills */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[10px] text-[#64748B] dark:text-emerald-200/60">Durasi</p>
                <p className="text-xs font-bold text-[#111827] dark:text-white mt-0.5">
                  {selected.durasiMenit} Mnt
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[10px] text-[#64748B] dark:text-emerald-200/60">Biaya Tambahan</p>
                <p className="text-xs font-bold text-[#111827] dark:text-white mt-0.5">
                  {formatRupiah(selected.biayaTambahanRp)}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[10px] text-[#64748B] dark:text-emerald-200/60">Kesulitan</p>
                <p className="text-xs font-bold text-[#111827] dark:text-white mt-0.5">
                  {selected.kesulitan}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[10px] text-[#64748B] dark:text-emerald-200/60">Porsi</p>
                <p className="text-xs font-bold text-[#111827] dark:text-white mt-0.5">
                  {selected.porsiLabel}
                </p>
              </div>
            </div>

            {/* Bahan & Komposisi Surplus */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-[#15803D]" />
                  Bahan &amp; Komposisi Surplus
                </h3>
                <span className="text-[11px] font-bold text-[#15803D] dark:text-emerald-400">
                  {selected.edibleLabel}
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] dark:border-emerald-900/50 divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 bg-[#F8FAFC]/60 dark:bg-[#0B1911]">
                {selected.bahan.map((b, i) => (
                  <div key={i} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-[#111827] dark:text-emerald-100">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          i === 0 ? "bg-[#15803D]" : "bg-slate-400"
                        }`}
                      />
                      {b.nama}
                    </span>
                    <span className="font-semibold text-[#111827] dark:text-white whitespace-nowrap">
                      {b.takaran}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Instruksi & Validasi Keamanan */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-[#111827] dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#15803D]" />
                Instruksi &amp; Validasi Keamanan
              </h3>
              <div className="space-y-2.5">
                {selected.langkah.map((step, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs">
                    <span className="w-5 h-5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <p className="text-[#64748B] dark:text-emerald-200/80 leading-relaxed">
                      <strong className="text-[#111827] dark:text-white">{step.judul}</strong>{" "}
                      {step.deskripsi}
                    </p>
                  </div>
                ))}
              </div>

              {/* Catatan Sanitasi Alert Box */}
              <div className="rounded-xl bg-[#FEF6E7] dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 p-3 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B87A00] dark:text-amber-300 shrink-0 mt-0.5" />
                <p className="text-[#92400E] dark:text-amber-100/90 leading-relaxed">
                  <strong>Catatan Sanitasi:</strong> {selected.catatanSanitasi}
                </p>
              </div>
            </div>

            {/* Catatan Kurator / Masukan Revisi */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-bold text-[#111827] dark:text-white">
                  Catatan Kurator / Masukan Revisi
                </label>
                <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60">
                  Terkirim ke email relawan
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_NOTES.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendQuickNote(selected.id, tag)}
                    className="px-2.5 py-1 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 text-[11px] font-medium text-[#64748B] dark:text-emerald-200/80 hover:border-[#15803D] hover:text-[#14532D] transition-colors cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={selected.catatanKurator}
                onChange={(e) => updateCuratorNote(selected.id, e.target.value)}
                placeholder="Tulis catatan kurasi atau masukan revisi untuk kontributor..."
                className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDecision(selected.id, "ditolak", selected.judul)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 dark:bg-[#112419] dark:border-rose-900/60 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
            >
              <XCircle className="w-4 h-4 shrink-0" />
              Tolak Resep
            </button>
            <button
              type="button"
              onClick={() => handleDecision(selected.id, "revisi", selected.judul)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-full border border-amber-200 bg-[#FEF6E7] hover:bg-amber-100 text-[#B87A00] dark:bg-amber-950/50 dark:border-amber-800/60 dark:text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4 shrink-0" />
              Minta Revisi
            </button>
            <button
              type="button"
              onClick={() => handleDecision(selected.id, "disetujui", selected.judul)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-full bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Setujui &amp; Terbitkan
            </button>
          </div>
        </Card>
      )}
    </div>
  );
};
