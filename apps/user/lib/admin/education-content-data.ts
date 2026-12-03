import { createLocalStorageAdapter } from "@/lib/admin/data/local-adapter";
import type {
  EducationStatusHistoryEntry,
  VideoMetadataContract,
} from "@/lib/admin/data/education-types";

export type EducationType =
  | "Artikel"
  | "Infografis"
  | "Tabel Umur Simpan"
  | "Panduan"
  | "Video";

export type EducationStatus =
  | "draft"
  | "pending_review"
  | "scheduled"
  | "published"
  | "archived";

export const EDUCATION_STATUS_LABELS: Record<EducationStatus, string> = {
  draft: "Draf",
  pending_review: "Menunggu Tinjauan",
  scheduled: "Dijadwalkan",
  published: "Terbit",
  archived: "Diarsipkan",
};

export interface EducationContentItem {
  id: string;
  code: string;
  title: string;
  summary: string;
  type: EducationType;
  status: EducationStatus;
  dateLabel: string;
  scheduledAtWib?: string;
  authorName: string;
  authorInitials: string;
  coverUrl: string;
  tags: string[];
  audience: "Rumah Tangga" | "UMKM Kuliner" | "Relawan Dapur" | "Semua Segmen";
  contentHtml: string;
  video?: VideoMetadataContract;
  history?: EducationStatusHistoryEntry[];
  isHighlighted?: boolean;
}

export function sanitizeEditorHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/on\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}

export function estimateReadingTimeMinutes(htmlOrText: string): number {
  const plain = htmlOrText.replace(/<[^>]+>/g, " ").trim();
  if (!plain) return 1;
  const words = plain.split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function filterEducationItems(
  items: EducationContentItem[],
  params: {
    searchQuery: string;
    typeFilter: "all" | EducationType;
    statusFilter: "all" | EducationStatus;
  }
): EducationContentItem[] {
  const q = params.searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (params.statusFilter !== "archived" && item.status === "archived") {
      return false;
    }
    if (params.typeFilter !== "all" && item.type !== params.typeFilter) {
      return false;
    }
    if (
      params.statusFilter !== "all" &&
      item.status !== params.statusFilter
    ) {
      return false;
    }
    if (q) {
      const hay =
        `${item.title} ${item.summary} ${item.authorName} ${item.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export const INITIAL_EDUCATION_CONTENTS: EducationContentItem[] = [
  {
    id: "edu-1",
    code: "#EDU-2024-089",
    title: "Panduan FIFO & Penyimpanan Suhu Kulkas 4°C untuk Sayuran Daun",
    summary:
      "Standar operasional menata bahan pangan agar kesegaran bertahan hingga 2x lebih lama.",
    type: "Panduan",
    status: "published",
    dateLabel: "24 Okt 2024, 09:30",
    authorName: "Dr. Ratna Dewi",
    authorInitials: "RD",
    coverUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    tags: ["FIFO", "Rantai Dingin", "Sayuran"],
    audience: "UMKM Kuliner",
    contentHtml:
      "<h2>Prinsip First-In, First-Out (FIFO)</h2><p>Selalu tempatkan bahan pangan yang lebih dahulu masuk di baris depan rak kulkas agar segera diolah sebelum mengalami penurunan mutu.</p><div class='sanitation-callout'><strong>Catatan Standar Sanitasi Pangan:</strong> Jaga suhu chiller stabil di 2°C–4°C dan pisahkan sayuran mentah dari protein hewani.</div>",
  },
  {
    id: "edu-2",
    code: "#EDU-2024-090",
    title: "Infografis: Membedakan Jamur Berbahaya vs Layak Potong pada Bahan Keras",
    summary:
      "Panduan visual cepat memilah wortel, kentang, dan kubis yang masih aman diselamatkan.",
    type: "Infografis",
    status: "published",
    dateLabel: "22 Okt 2024, 14:15",
    authorName: "Tim Nutrisi FR",
    authorInitials: "TN",
    coverUrl: "/images/katalog/keripik-singkong-renyah.jpg",
    tags: ["Keamanan Pangan", "Sortasi", "Visual"],
    audience: "Rumah Tangga",
    contentHtml:
      "<h2>Aturan Pemotongan 2,5 cm</h2><p>Pada bahan bertekstur keras seperti wortel dan kentang, potong minimal 2,5 cm di sekitar titik jamur. Bahan lunak seperti roti wajib dibuang seluruhnya.</p>",
  },
  {
    id: "edu-3",
    code: "#EDU-2024-091",
    title: "Tabel Umur Simpan Komoditas Pasar Tradisional & Ritel Modern",
    summary:
      "Referensi baku durasi simpan 35 bahan pokok di suhu ruang, kulkas, dan freezer.",
    type: "Tabel Umur Simpan",
    status: "published",
    dateLabel: "19 Okt 2024, 11:00",
    authorName: "Siti Rahmawati",
    authorInitials: "SR",
    coverUrl: "/images/katalog/tepung-singkong-serbaguna.jpg",
    tags: ["Tabel SOP", "Umur Simpan"],
    audience: "Semua Segmen",
    contentHtml:
      "<h2>Standar Durasi Simpan</h2><p>Gunakan tabel ini untuk menentukan prioritas distribusi harian mitra dapur komunitas.</p>",
  },
  {
    id: "edu-4",
    code: "#EDU-2024-092",
    title: "Mengolah Kulit Buah & Biji Pangan Menjadi Camilan Bernilai Ekonomi",
    summary:
      "Studi kasus UMKM Surabaya meningkatkan margin 28% dari pemanfaatan limbah dapur.",
    type: "Artikel",
    status: "published",
    dateLabel: "15 Okt 2024, 16:40",
    authorName: "Dewi Sartika",
    authorInitials: "DS",
    coverUrl: "/images/katalog/keripik-kulit-pisang-krispi.jpg",
    tags: ["UMKM", "Ekonomi Sirkular"],
    audience: "UMKM Kuliner",
    contentHtml:
      "<h2>Nilai Tambah Edible Waste</h2><p>Bagian kulit pisang dan biji nangka mengandung serat pangan tinggi dan dapat diolah menjadi keripik bernilai jual.</p>",
  },
  {
    id: "edu-5",
    code: "#EDU-2024-093",
    title: "Checklist Sanitasi Relawan Sebelum Penjemputan Donasi Roti & Bakery",
    summary:
      "Prosedur wajib wadah food-grade, sarung tangan, dan pencatatan suhu angkut.",
    type: "Panduan",
    status: "draft",
    dateLabel: "12 Okt 2024, 08:20",
    authorName: "Ahmad Fauzi",
    authorInitials: "AF",
    coverUrl: "/images/katalog/bolu-pisang-kukus.jpg",
    tags: ["Relawan", "Bakery", "SOP"],
    audience: "Relawan Dapur",
    contentHtml:
      "<h2>Persiapan Armada Penjemputan</h2><p>Pastikan kotak kontainer tertutup rapat, bebas bau, dan sudah disanitasi sebelum berangkat ke mitra bakery.</p>",
  },
  {
    id: "edu-6",
    code: "#EDU-2024-094",
    title: "Cara Membaca Label 'Baik Digunakan Sebelum' vs 'Kedaluwarsa'",
    summary:
      "Mengurangi pembuangan makanan layak konsumsi akibat salah tafsir tanggal kemasan.",
    type: "Artikel",
    status: "draft",
    dateLabel: "10 Okt 2024, 10:05",
    authorName: "Dr. Ratna Dewi",
    authorInitials: "RD",
    coverUrl: "/images/katalog/kering-tempe-manis.jpg",
    tags: ["Literasi", "Label Pangan"],
    audience: "Rumah Tangga",
    contentHtml:
      "<h2>Best Before Bukan Tanggal Basi</h2><p>Label Baik Digunakan Sebelum menunjukkan mutu puncak rasa dan tekstur, bukan batas keamanan konsumsi.</p>",
  },
  {
    id: "edu-7",
    code: "#EDU-2025-095",
    title: "Video: Teknik Blanching Sayuran Layu agar Segar & Siap Olah Kembali",
    summary:
      "Demonstrasi singkat merendam sayuran berdaun dalam air es untuk mengembalikan kerenyahan sebelum dimasak.",
    type: "Video",
    status: "published",
    dateLabel: "18 Feb 2025, 10:15",
    authorName: "Siti Rahmawati",
    authorInitials: "SR",
    coverUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    tags: ["Video", "Blanching", "Sayuran"],
    audience: "Rumah Tangga",
    contentHtml:
      "<p>Video tutorial berdurasi 3 menit untuk mengolah sayuran layu agar kembali segar dan aman dikonsumsi.</p>",
    video: {
      sourceType: "embed",
      externalUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      durationSeconds: 185,
      thumbnailUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg",
      language: "id",
      audience: "Umum",
      transcript:
        "Langkah pertama, potong ujung batang bayam sekitar 1 cm lalu rendam dalam air dingin selama 10 menit.",
      relatedIngredientName: "Bayam Hijau",
      relatedRecipeTitle: "Nugget Batang Bayam Tempe",
    },
    history: [
      {
        status: "draft",
        changedBy: "Siti Rahmawati",
        changedAt: "18 Feb 2025, 09:00 WIB",
        note: "Draf video dibuat",
      },
      {
        status: "published",
        changedBy: "Siti Rahmawati",
        changedAt: "18 Feb 2025, 10:15 WIB",
        note: "Diterbitkan setelah tinjauan",
      },
    ],
  },
];

export const educationContentAdapter =
  createLocalStorageAdapter<EducationContentItem>(
    "zerohungry_admin_education_v1",
    INITIAL_EDUCATION_CONTENTS
  );
