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

export interface SidebarMenuItem {
  id: SidebarMenuId;
  label: string;
  href: string;
}

export interface StatCardData {
  id: string;
  title: string;
  trend: string;
  value: number;
  description: string;
  icon: "users" | "activity" | "utensils" | "store";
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

export interface ActivityFeedItemData {
  id: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  badge?: {
    label: string;
    variant: "amber" | "blue";
  };
  icon: "user-plus" | "chef-hat" | "store" | "check-circle";
}

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export const SIDEBAR_MENU_ITEMS: SidebarMenuItem[] = [
  { id: "dashboard", label: "Dashboard", href: "#dashboard" },
  { id: "pengguna", label: "Manajemen Pengguna", href: "#pengguna" },
  { id: "bahan", label: "Database Bahan", href: "#bahan" },
  { id: "resep", label: "Resep & Olahan", href: "#resep" },
  { id: "edukasi", label: "Konten Edukasi", href: "#edukasi" },
  { id: "peta", label: "Peta Kuliner", href: "#peta" },
  { id: "tantangan", label: "Tantangan & Lencana", href: "#tantangan" },
  { id: "laporan", label: "Laporan & Analitik", href: "#laporan" },
  { id: "pengaturan", label: "Pengaturan", href: "#pengaturan" },
];

export const ADMIN_PROFILE = {
  name: "Siti Rahmawati",
  role: "Super Admin",
  initials: "SR",
  dailyRescueKg: 1240,
};

export const STAT_CARDS: StatCardData[] = [
  {
    id: "total-pengguna",
    title: "Total Pengguna",
    trend: "+14.2%",
    value: 12480,
    description: "Relawan, mitra dapur & pegiat",
    icon: "users",
  },
  {
    id: "aktif-hari-ini",
    title: "Aktif Hari Ini",
    trend: "+8.4%",
    value: 1326,
    description: "Interaksi aplikasi & penjemputan",
    icon: "activity",
  },
  {
    id: "total-resep",
    title: "Total Resep",
    trend: "+18.1%",
    value: 842,
    description: "Kreasi olahan sisa konsumsi",
    icon: "utensils",
  },
  {
    id: "usaha-terverifikasi",
    title: "Usaha Terverifikasi",
    trend: "+5.2%",
    value: 214,
    description: "Restoran, bakery & ritel resmi",
    icon: "store",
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

export const ACTIVITY_FEED_ITEMS: ActivityFeedItemData[] = [
  {
    id: "act-1",
    title: "Dian Lestari",
    subtitle: "Mendaftar sebagai relawan dapur",
    timeAgo: "5 mnt lalu",
    icon: "user-plus",
  },
  {
    id: "act-2",
    title: "Resep baru diajukan",
    subtitle: "Gulai Kulit Semangka oleh Chef Budi",
    timeAgo: "24 mnt lalu",
    badge: {
      label: "Menunggu Kurasi",
      variant: "amber",
    },
    icon: "chef-hat",
  },
  {
    id: "act-3",
    title: "Warung Lestari Sejahtera",
    subtitle: "Mengajukan verifikasi mitra resto",
    timeAgo: "1 jam lalu",
    badge: {
      label: "Menunggu Verifikasi",
      variant: "blue",
    },
    icon: "store",
  },
  {
    id: "act-4",
    title: "Resep disetujui",
    subtitle: "Puding Roti Apel Karamel disetujui",
    timeAgo: "2 jam lalu",
    icon: "check-circle",
  },
];
