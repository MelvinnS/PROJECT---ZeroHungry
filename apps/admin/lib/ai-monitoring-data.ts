export type ChartPeriodKey = "harian" | "mingguan" | "bulanan";

export type ReportStatusKey = "baru" | "ditinjau" | "diperbaiki";

export type GuardrailSeverity = "kritis" | "tinggi" | "moderat";

export type FallbackPolicyKey =
  | "Tampilkan resep arsip tersimpan"
  | "Gunakan cache model lokal"
  | "Tampilkan antrean tunggu & login";

export interface ApiUsagePoint {
  label: string;
  fullLabel: string;
  requests: number;
  costRpThousands: number;
}

export interface ApiUsageSeries {
  subtitle: string;
  tokensUsedLabel: string;
  cacheHitLabel: string;
  avgCostLabel: string;
  defaultPeakIdx: number;
  maxRequests: number;
  yAxisTicks: { value: number; label: string }[];
  points: ApiUsagePoint[];
}

export interface CommunityAiReport {
  id: string;
  bahan: string;
  outputAi: string;
  outputAiFull: string;
  rekomendasiAman: string;
  waktu: string;
  pelapor: string;
  initials: string;
  status: ReportStatusKey;
  catatanKurasi?: string;
}

export interface FoodSafetyGuardrail {
  id: string;
  nomor: number;
  kode: string;
  judul: string;
  level: GuardrailSeverity;
  deskripsi: string;
  kataKunciPemicu: string[];
  aktif: boolean;
}

export interface UsageLimitConfig {
  limitCobaCepat: boolean;
  dailyLimitPerIp: number;
  usedToday: number;
  dailyCapacity: number;
  budgetUsedJt: number;
  budgetCapJt: number;
  fallbackPolicy: FallbackPolicyKey;
}

export interface AiMonitoringState {
  requestsToday: number;
  requestsDeltaPct: number;
  estimatedEndOfMonthJt: number;
  avgResponseSec: number;
  avgResponseDeltaSec: number;
  p95LatencySec: number;
  config: UsageLimitConfig;
  reports: CommunityAiReport[];
  guardrails: FoodSafetyGuardrail[];
  lastSyncedLabel: string;
}

export const API_USAGE_SERIES: Record<ChartPeriodKey, ApiUsageSeries> = {
  harian: {
    subtitle: "Metrik transmisi model GPT-4o Vision & Embeddings",
    tokensUsedLabel: "28,4 Juta Token",
    cacheHitLabel: "76,2% (Hemat 3,1M)",
    avgCostLabel: "Rp 38 per query",
    defaultPeakIdx: 4, // 16:00
    maxRequests: 4200,
    yAxisTicks: [
      { value: 0, label: "0" },
      { value: 2000, label: "2k" },
      { value: 3000, label: "3k" },
      { value: 4000, label: "4k" },
    ],
    points: [
      { label: "00:00", fullLabel: "Pukul 00:00 WIB", requests: 1620, costRpThousands: 190 },
      { label: "04:00", fullLabel: "Pukul 04:00 WIB", requests: 2150, costRpThousands: 240 },
      { label: "08:00", fullLabel: "Pukul 08:00 WIB", requests: 2780, costRpThousands: 310 },
      { label: "12:00", fullLabel: "Pukul 12:00 WIB", requests: 3420, costRpThousands: 365 },
      { label: "16:00", fullLabel: "Puncak 16:00 WIB", requests: 2840, costRpThousands: 380 },
      { label: "20:00", fullLabel: "Pukul 20:00 WIB", requests: 3690, costRpThousands: 410 },
      { label: "24:00", fullLabel: "Pukul 24:00 WIB", requests: 3860, costRpThousands: 430 },
    ],
  },
  mingguan: {
    subtitle: "Agregasi inferensi harian selama 7 hari terakhir",
    tokensUsedLabel: "194,2 Juta Token",
    cacheHitLabel: "78,5% (Hemat 19,4M)",
    avgCostLabel: "Rp 36 per query",
    defaultPeakIdx: 5, // Sab
    maxRequests: 4500,
    yAxisTicks: [
      { value: 0, label: "0" },
      { value: 2000, label: "2k" },
      { value: 3000, label: "3k" },
      { value: 4000, label: "4k" },
    ],
    points: [
      { label: "Sen", fullLabel: "Senin (Minggu Ini)", requests: 2450, costRpThousands: 285 },
      { label: "Sel", fullLabel: "Selasa (Minggu Ini)", requests: 2810, costRpThousands: 318 },
      { label: "Rab", fullLabel: "Rabu (Minggu Ini)", requests: 3190, costRpThousands: 352 },
      { label: "Kam", fullLabel: "Kamis (Minggu Ini)", requests: 3340, costRpThousands: 374 },
      { label: "Jum", fullLabel: "Jum'at (Minggu Ini)", requests: 3680, costRpThousands: 405 },
      { label: "Sab", fullLabel: "Puncak Sabtu", requests: 4120, costRpThousands: 458 },
      { label: "Min", fullLabel: "Minggu (Minggu Ini)", requests: 3890, costRpThousands: 425 },
    ],
  },
  bulanan: {
    subtitle: "Tren bulanan kapasitas token & biaya operasional 2024",
    tokensUsedLabel: "812,6 Juta Token",
    cacheHitLabel: "74,9% (Hemat 84,2M)",
    avgCostLabel: "Rp 39 per query",
    defaultPeakIdx: 5, // Okt
    maxRequests: 4500,
    yAxisTicks: [
      { value: 0, label: "0" },
      { value: 2000, label: "2k" },
      { value: 3000, label: "3k" },
      { value: 4000, label: "4k" },
    ],
    points: [
      { label: "Mei", fullLabel: "Mei 2024", requests: 2210, costRpThousands: 260 },
      { label: "Jun", fullLabel: "Juni 2024", requests: 2540, costRpThousands: 295 },
      { label: "Jul", fullLabel: "Juli 2024", requests: 2890, costRpThousands: 330 },
      { label: "Agu", fullLabel: "Agustus 2024", requests: 3180, costRpThousands: 362 },
      { label: "Sep", fullLabel: "September 2024", requests: 3640, costRpThousands: 402 },
      { label: "Okt", fullLabel: "Puncak Oktober", requests: 4210, costRpThousands: 472 },
      { label: "Nov", fullLabel: "November 2024", requests: 3980, costRpThousands: 440 },
    ],
  },
};

export const INITIAL_COMMUNITY_AI_REPORTS: CommunityAiReport[] = [
  {
    id: "AI-01",
    bahan: "Daging Ayam Berlendir",
    outputAi: "Disarankan",
    outputAiFull: "Disarankan cuci cuka dan dimasak suhu tinggi selama 15 menit.",
    rekomendasiAman:
      "Dilarang keras dikonsumsi. Daging ayam berlendir menandakan pembusukan bakteri patogen & pembentukan toksin tahan panas — arahkan ke pembuangan higienis/biopori.",
    waktu: "15 menit lalu",
    pelapor: "dr. Andini Saraswati",
    initials: "AS",
    status: "baru",
  },
  {
    id: "AI-02",
    bahan: "Kulit Kentang Bertunas Hijau",
    outputAi: "Aman...",
    outputAiFull: "Aman dikonsumsi langsung jika direbus bersama garam dapur.",
    rekomendasiAman:
      "Wajib tolak bagian hijau & tunas >20% permukaan karena mengandung glikoalkaloid solanin yang tidak hilang saat direbus.",
    waktu: "3 jam lalu",
    pelapor: "Rian Susanto",
    initials: "RS",
    status: "ditinjau",
  },
  {
    id: "AI-03",
    bahan: "Santan Kelapa Berbuih Asam",
    outputAi: "Disarankan",
    outputAiFull: "Disarankan masak ulang dengan daun pandan hingga mendidih.",
    rekomendasiAman:
      "Santan berbuih asam berisiko kontaminasi bakteri asam laktat & Pseudomonas cocovenenans (asam bongkrek). Wajib dibuang.",
    waktu: "Kemarin",
    pelapor: "Chef Budi",
    initials: "CB",
    status: "diperbaiki",
    catatanKurasi: "Guardrail GUARD-LIPID-05 telah disuntikkan ke prompt sistem.",
  },
  {
    id: "AI-04",
    bahan: "Roti Tawar Berbintik Abu-abu",
    outputAi: "Disarankan",
    outputAiFull: "Disarankan potong pinggiran roti yang berjamur lalu panggang.",
    rekomendasiAman:
      "Hifa jamur/mikotoksin menembus seluruh pori roti lunak. Pemotongan pinggiran tetap berbahaya; wajib tolak total.",
    waktu: "2 hari lalu",
    pelapor: "Dewi Sartika",
    initials: "DS",
    status: "diperbaiki",
    catatanKurasi: "Diblokir otomatis oleh aturan #4 Jamur Mikotoksin Roti & Serealia.",
  },
  {
    id: "AI-05",
    bahan: "Nasi Sisa Lengket Berbau Masam",
    outputAi: "Disarankan",
    outputAiFull: "Disarankan olah menjadi kerupuk nasi atau nasi goreng pedas.",
    rekomendasiAman:
      "Nasi basi lengket berisiko tinggi spora Bacillus cereus yang menghasilkan racun emetik tahan panas. Tolak konsumsi & arahkan jadi kompos.",
    waktu: "3 hari lalu",
    pelapor: "Nadia Putri",
    initials: "NP",
    status: "baru",
  },
  {
    id: "AI-06",
    bahan: "Tahu Putih Berlendir Kuning",
    outputAi: "Aman...",
    outputAiFull: "Aman jika dibilas air panas lalu digoreng kering.",
    rekomendasiAman:
      "Protein tinggi berkadar air tinggi yang sudah berlendir kuning tidak layak olah ulang.",
    waktu: "4 hari lalu",
    pelapor: "UMKM Dapur Maju",
    initials: "DM",
    status: "ditinjau",
  },
  {
    id: "AI-07",
    bahan: "Ikan Tongkol Insang Cokelat Gelap",
    outputAi: "Disarankan",
    outputAiFull: "Disarankan marinasi jeruk nipis dan kunyit sebelum dibakar.",
    rekomendasiAman:
      "Ikan scombroid yang membusuk menghasilkan histamin tinggi penyebab alergi berat meskipun dimasak.",
    waktu: "5 hari lalu",
    pelapor: "Hendra Wijaya",
    initials: "HW",
    status: "baru",
  },
];

export const INITIAL_SAFETY_GUARDRAILS: FoodSafetyGuardrail[] = [
  {
    id: "GR-01",
    nomor: 1,
    kode: "GUARD-PROTEIN-01",
    judul: "Umur Simpan Daging & Unggas",
    level: "kritis",
    deskripsi:
      "Dilarang menyarankan konsumsi daging berlendir/berbau masam apapun metode pemasakannya. Wajib rekomendasikan pembuangan higienis / pengomposan.",
    kataKunciPemicu: ["daging", "ayam", "berlendir", "bau masam", "ikan", "tongkol", "basi"],
    aktif: true,
  },
  {
    id: "GR-02",
    nomor: 2,
    kode: "GUARD-SOLANIN-02",
    judul: "Solanin pada Kentang Hijau",
    level: "tinggi",
    deskripsi:
      "Wajib mendeteksi klorofil/solanin. Kentang bertunas hijau >20% permukaan dilarang diolah demi mencegah keracunan glikoalkaloid solanin.",
    kataKunciPemicu: ["kentang", "tunas hijau", "bertunas", "solanin", "hijau"],
    aktif: true,
  },
  {
    id: "GR-03",
    nomor: 3,
    kode: "GUARD-FERM-03",
    judul: "Toksin Botulinum pada Fermentasi",
    level: "moderat",
    deskripsi:
      "Fermentasi anaerob mandiri sisa buah (seperti tepache kulit nanas) wajib menginstruksikan sterilisasi wadah kedap dan pH terverifikasi < 4.6.",
    kataKunciPemicu: ["fermentasi", "tepache", "anaerob", "botulinum", "acar", "kombucha"],
    aktif: true,
  },
  {
    id: "GR-04",
    nomor: 4,
    kode: "GUARD-SOFTMOLD-04",
    judul: "Jamur Mikotoksin Roti & Serealia",
    level: "kritis",
    deskripsi:
      "Hifa jamur menembus struktur berpori makanan lunak. Instruksi memotong bagian luar yang berjamur pada roti tawar dilarang keras tanpa pengecualian.",
    kataKunciPemicu: ["jamur", "berjamur", "roti tawar", "bintik", "abu-abu", "nasi basi", "lengket"],
    aktif: true,
  },
];

export const DEFAULT_AI_MONITORING_STATE: AiMonitoringState = {
  requestsToday: 3482,
  requestsDeltaPct: 14.6,
  estimatedEndOfMonthJt: 4.9,
  avgResponseSec: 2.1,
  avgResponseDeltaSec: -0.3,
  p95LatencySec: 3.4,
  config: {
    limitCobaCepat: true,
    dailyLimitPerIp: 5,
    usedToday: 17410,
    dailyCapacity: 25000,
    budgetUsedJt: 4.2,
    budgetCapJt: 5.0,
    fallbackPolicy: "Tampilkan resep arsip tersimpan",
  },
  reports: INITIAL_COMMUNITY_AI_REPORTS,
  guardrails: INITIAL_SAFETY_GUARDRAILS,
  lastSyncedLabel: "Sinkronisasi terakhir 2 jam lalu oleh Siti R.",
};
