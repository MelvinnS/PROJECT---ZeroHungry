export type SidebarMenuId =
  | "dashboard"
  | "pengguna"
  | "bahan"
  | "resep"
  | "edukasi"
  | "peta"
  | "tantangan"
  | "laporan"
  | "pengaturan";

export type AdminRoute = SidebarMenuId | "resep-baru" | "login";

export interface SidebarMenuItem {
  id: SidebarMenuId;
  label: string;
}

export interface StatCardData {
  id: string;
  title: string;
  trend: string;
  value: number;
  description: string;
  icon: "users" | "activity" | "utensils" | "store";
  targetRoute: SidebarMenuId;
}

export type ChartPeriod = "Mingguan" | "Bulanan" | "Tahunan";

export interface GrowthPoint {
  label: string;
  shortValue: string;
  actual: number;
  projected: number;
  highlight?: boolean;
}

export interface ChartPeriodSeries {
  targetLabel: string;
  actualLegend: string;
  projectedLegend: string;
  points: GrowthPoint[];
  maxScale: number;
}

export type ActivityCategory = "user" | "recipe" | "partner";
export type ActivityStatus = "pending" | "approved" | "rejected" | "info";

export interface ActivityFeedItemData {
  id: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  category: ActivityCategory;
  status: ActivityStatus;
  badge?: {
    label: string;
    variant: "amber" | "blue" | "green" | "red";
  };
  icon: "user-plus" | "chef-hat" | "store" | "check-circle";
  detailNote?: string;
  isNew?: boolean;
}

export interface NotificationItemData {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  read: boolean;
  targetRoute: SidebarMenuId;
}

export type StorageTemperature = "room" | "fridge" | "freezer";

export type IngredientCategory =
  | "Buah Segar & Olahan"
  | "Sayuran Hijau"
  | "Protein Hewani"
  | "Protein Nabati"
  | "Produk Dairy"
  | "Beras & Karbohidrat";

export interface IngredientItem {
  id: string;
  sku: string;
  name: string;
  category: IngredientCategory;
  shelfLife: string;
  temperature: StorageTemperature;
  portionFactor: number;
  carbonFactor: number;
  notes: string;
  photoUrl: string;
  isNew?: boolean;
}

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  "Buah Segar & Olahan",
  "Sayuran Hijau",
  "Protein Hewani",
  "Protein Nabati",
  "Produk Dairy",
  "Beras & Karbohidrat",
];

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export const SIDEBAR_MENU_ITEMS: SidebarMenuItem[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "pengguna", label: "Manajemen Pengguna" },
  { id: "bahan", label: "Database Bahan" },
  { id: "resep", label: "Resep & Olahan" },
  { id: "edukasi", label: "Konten Edukasi" },
  { id: "peta", label: "Peta Kuliner" },
  { id: "tantangan", label: "Tantangan & Lencana" },
  { id: "laporan", label: "Laporan & Analitik" },
  { id: "pengaturan", label: "Pengaturan" },
];

export const ADMIN_PROFILE = {
  name: "Siti Rahmawati",
  role: "Super Admin",
  email: "siti.rahmawati@foodrescue.id",
  initials: "SR",
  dailyRescueKg: 1240,
  dailyTargetKg: 1500,
};

export const INITIAL_STAT_CARDS: StatCardData[] = [
  {
    id: "total-pengguna",
    title: "Total Pengguna",
    trend: "+14.2%",
    value: 12480,
    description: "Relawan, mitra dapur & pegiat",
    icon: "users",
    targetRoute: "pengguna",
  },
  {
    id: "aktif-hari-ini",
    title: "Aktif Hari Ini",
    trend: "+8.4%",
    value: 1326,
    description: "Interaksi aplikasi & penjemputan",
    icon: "activity",
    targetRoute: "pengguna",
  },
  {
    id: "total-resep",
    title: "Total Resep",
    trend: "+18.1%",
    value: 842,
    description: "Kreasi olahan sisa konsumsi",
    icon: "utensils",
    targetRoute: "resep",
  },
  {
    id: "usaha-terverifikasi",
    title: "Usaha Terverifikasi",
    trend: "+5.2%",
    value: 214,
    description: "Restoran, bakery & ritel resmi",
    icon: "store",
    targetRoute: "peta",
  },
];

export const IMPACT_BANNER_DATA = {
  eyebrow: "REKAP CAPAIAN BERKELANJUTAN",
  headlinePrefix: "Total dampak nasional:",
  savedKg: 48230,
  savedRupiahLabel: "Rp 1,2 M",
  ctaLabel: "Lihat Laporan",
};

export const USER_GROWTH_SERIES: Record<ChartPeriod, ChartPeriodSeries> = {
  Mingguan: {
    targetLabel: "Target Mingguan: 1.500 Akun Baru",
    actualLegend: "Pertumbuhan Riil (1.326)",
    projectedLegend: "Tren Proyeksi",
    maxScale: 1600,
    points: [
      { label: "Sen", shortValue: "780", actual: 780, projected: 820 },
      { label: "Sel", shortValue: "910", actual: 910, projected: 940 },
      { label: "Rab", shortValue: "1.02k", actual: 1020, projected: 1060 },
      { label: "Kam", shortValue: "1.14k", actual: 1140, projected: 1180 },
      { label: "Jum", shortValue: "1.25k", actual: 1250, projected: 1310 },
      { label: "Sab", shortValue: "1.33k", actual: 1326, projected: 1450, highlight: true },
    ],
  },
  Bulanan: {
    targetLabel: "Target Kuartal: 15.000 Akun",
    actualLegend: "Pertumbuhan Riil (12.480)",
    projectedLegend: "Tren Proyeksi",
    maxScale: 15000,
    points: [
      { label: "Jan", shortValue: "6.2k", actual: 6200, projected: 6500 },
      { label: "Feb", shortValue: "7.4k", actual: 7400, projected: 7800 },
      { label: "Mar", shortValue: "8.9k", actual: 8900, projected: 9200 },
      { label: "Apr", shortValue: "10.3k", actual: 10300, projected: 10800 },
      { label: "Mei", shortValue: "11.6k", actual: 11600, projected: 12300 },
      { label: "Jun", shortValue: "12.4k", actual: 12480, projected: 13800, highlight: true },
    ],
  },
  Tahunan: {
    targetLabel: "Target Tahunan: 25.000 Akun",
    actualLegend: "Pertumbuhan Riil (12.480)",
    projectedLegend: "Tren Proyeksi",
    maxScale: 20000,
    points: [
      { label: "2021", shortValue: "1.8k", actual: 1800, projected: 2100 },
      { label: "2022", shortValue: "3.4k", actual: 3400, projected: 3900 },
      { label: "2023", shortValue: "5.7k", actual: 5700, projected: 6200 },
      { label: "2024", shortValue: "8.2k", actual: 8200, projected: 8800 },
      { label: "2025", shortValue: "10.5k", actual: 10500, projected: 11400 },
      { label: "2026", shortValue: "12.4k", actual: 12480, projected: 15200, highlight: true },
    ],
  },
};

export const INITIAL_ACTIVITY_FEED: ActivityFeedItemData[] = [
  {
    id: "act-1",
    title: "Dian Lestari",
    subtitle: "Mendaftar sebagai relawan dapur",
    timeAgo: "5 mnt lalu",
    category: "user",
    status: "info",
    icon: "user-plus",
    detailNote: "Wilayah Jakarta Selatan • Ketersediaan akhir pekan & shift sore.",
  },
  {
    id: "act-2",
    title: "Resep baru diajukan",
    subtitle: "Gulai Kulit Semangka oleh Chef Budi",
    timeAgo: "24 mnt lalu",
    category: "recipe",
    status: "pending",
    badge: {
      label: "Menunggu Kurasi",
      variant: "amber",
    },
    icon: "chef-hat",
    detailNote: "Menggunakan 450g kulit semangka bagian putih + santan encer.",
  },
  {
    id: "act-3",
    title: "Warung Lestari Sejahtera",
    subtitle: "Mengajukan verifikasi mitra resto",
    timeAgo: "1 jam lalu",
    category: "partner",
    status: "pending",
    badge: {
      label: "Menunggu Verifikasi",
      variant: "blue",
    },
    icon: "store",
    detailNote: "Dokumen NIB & sertifikat laik higiene sanitasi telah diunggah.",
  },
  {
    id: "act-4",
    title: "Resep disetujui",
    subtitle: "Puding Roti Apel Karamel disetujui",
    timeAgo: "2 jam lalu",
    category: "recipe",
    status: "approved",
    icon: "check-circle",
    detailNote: "Dikurasi oleh Tim Nutrisi • Estimasi penyelamatan 3 porsi/kg.",
  },
];

export const EXTENDED_HISTORY_ACTIVITIES: ActivityFeedItemData[] = [
  ...INITIAL_ACTIVITY_FEED,
  {
    id: "act-5",
    title: "Toko Roti Harmoni",
    subtitle: "Menyelesaikan donasi 38 kg roti harian",
    timeAgo: "3 jam lalu",
    category: "partner",
    status: "approved",
    icon: "store",
    detailNote: "Dijemput oleh relawan komunitas Tebet.",
  },
  {
    id: "act-6",
    title: "Raka Pratama",
    subtitle: "Mendaftar sebagai koordinator logistik",
    timeAgo: "5 jam lalu",
    category: "user",
    status: "info",
    icon: "user-plus",
    detailNote: "Area Bandung Raya • Memiliki armada pendingin ringan.",
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItemData[] = [
  {
    id: "notif-1",
    title: "Kurasi Resep Baru",
    description: "Gulai Kulit Semangka oleh Chef Budi menunggu review Anda.",
    timeAgo: "24 mnt lalu",
    read: false,
    targetRoute: "resep",
  },
  {
    id: "notif-2",
    title: "Verifikasi Mitra Resto",
    description: "Warung Lestari Sejahtera mengirim dokumen verifikasi.",
    timeAgo: "1 jam lalu",
    read: false,
    targetRoute: "peta",
  },
  {
    id: "notif-3",
    title: "Target Harian Tercapai 82%",
    description: "1.240 kg pangan diselamatkan dari target 1.500 kg hari ini.",
    timeAgo: "3 jam lalu",
    read: true,
    targetRoute: "laporan",
  },
];

export const DEFAULT_BANANA_THUMBNAIL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
      <rect width="128" height="128" rx="20" fill="#FFF7D6"/>
      <path d="M32 88c24 8 54-10 62-42 2-7-4-11-9-6-10 18-28 31-48 33-6 1-10 11-5 15z" fill="#F4C430" stroke="#C99700" stroke-width="4" stroke-linejoin="round"/>
      <path d="M88 38l6-7" stroke="#7A5C00" stroke-width="5" stroke-linecap="round"/>
    </svg>`
  );

export const INITIAL_INGREDIENTS: IngredientItem[] = [
  {
    id: "ing-1",
    sku: "BHN-001",
    name: "Pisang Cavendish",
    category: "Buah Segar & Olahan",
    shelfLife: "4 Hari",
    temperature: "room",
    portionFactor: 3.5,
    carbonFactor: 0.86,
    notes: "Layak olah meski kulit berbintik cokelat selama daging tidak berlendir.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
  {
    id: "ing-2",
    sku: "BHN-002",
    name: "Bayam Hijau Organik",
    category: "Sayuran Hijau",
    shelfLife: "3 Hari",
    temperature: "fridge",
    portionFactor: 4.0,
    carbonFactor: 0.45,
    notes: "Simpan di wadah berlubang suhu 4°C; buang daun menguning.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
  {
    id: "ing-3",
    sku: "BHN-003",
    name: "Dada Ayam Fillet",
    category: "Protein Hewani",
    shelfLife: "30 Hari",
    temperature: "freezer",
    portionFactor: 5.2,
    carbonFactor: 6.9,
    notes: "Wajib rantai dingin konstan, cek aroma sebelum pencairan.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
  {
    id: "ing-4",
    sku: "BHN-004",
    name: "Tempe Kedelai Segar",
    category: "Protein Nabati",
    shelfLife: "5 Hari",
    temperature: "fridge",
    portionFactor: 4.5,
    carbonFactor: 0.92,
    notes: "Miselium putih merata menandakan kondisi optimal.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
  {
    id: "ing-5",
    sku: "BHN-005",
    name: "Susu Pasteurisasi",
    category: "Produk Dairy",
    shelfLife: "7 Hari",
    temperature: "fridge",
    portionFactor: 4.0,
    carbonFactor: 3.15,
    notes: "Uji bau asam dan gumpalan sebelum masuk proses olahan.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
  {
    id: "ing-6",
    sku: "BHN-006",
    name: "Beras Pandan Wangi",
    category: "Beras & Karbohidrat",
    shelfLife: "180 Hari",
    temperature: "room",
    portionFactor: 8.0,
    carbonFactor: 2.7,
    notes: "Simpan di wadah kedap udara bebas kelembapan.",
    photoUrl: DEFAULT_BANANA_THUMBNAIL,
  },
];

export interface CommandSearchEntry {
  id: string;
  group: "Bahan" | "Resep" | "Pengguna" | "Laporan";
  title: string;
  subtitle: string;
  route: SidebarMenuId;
}

export const COMMAND_SEARCH_ITEMS: CommandSearchEntry[] = [
  {
    id: "cmd-1",
    group: "Bahan",
    title: "Pisang Cavendish (BHN-001)",
    subtitle: "Buah Segar & Olahan • 4 Hari • Suhu Ruang",
    route: "bahan",
  },
  {
    id: "cmd-2",
    group: "Bahan",
    title: "Bayam Hijau Organik (BHN-002)",
    subtitle: "Sayuran Hijau • 3 Hari • Kulkas (4°C)",
    route: "bahan",
  },
  {
    id: "cmd-3",
    group: "Resep",
    title: "Gulai Kulit Semangka",
    subtitle: "Oleh Chef Budi • Menunggu Kurasi",
    route: "resep",
  },
  {
    id: "cmd-4",
    group: "Resep",
    title: "Puding Roti Apel Karamel",
    subtitle: "Disetujui • 3 porsi/kg",
    route: "resep",
  },
  {
    id: "cmd-5",
    group: "Pengguna",
    title: "Dian Lestari",
    subtitle: "Relawan Dapur • Jakarta Selatan",
    route: "pengguna",
  },
  {
    id: "cmd-6",
    group: "Pengguna",
    title: "Warung Lestari Sejahtera",
    subtitle: "Mitra Resto • Menunggu Verifikasi",
    route: "peta",
  },
  {
    id: "cmd-7",
    group: "Laporan",
    title: "Rekap Dampak Nasional SDG 12.3",
    subtitle: "48.230 kg makanan diselamatkan • Rp 1,2 M",
    route: "laporan",
  },
];

export function buildRecapCsv(periodLabel: string): string {
  const headers = ["Periode", "Metrik", "Nilai", "Satuan"];
  const rows = [
    [periodLabel, "Total Pengguna", "12480", "Akun"],
    [periodLabel, "Aktif Hari Ini", "1326", "Akun"],
    [periodLabel, "Total Resep", "842", "Resep"],
    [periodLabel, "Usaha Terverifikasi", "214", "Mitra"],
    [periodLabel, "Total Pangan Diselamatkan", "48230", "kg"],
    [periodLabel, "Estimasi Nilai Ekonomi", "1200000000", "IDR"],
  ];
  return [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\n");
}
