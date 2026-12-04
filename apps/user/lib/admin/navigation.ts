export interface NavItem {
  label: string;
  href: string;
  iconName:
    | "layout"
    | "users"
    | "shield"
    | "apple"
    | "utensils"
    | "clipboard"
    | "book"
    | "map"
    | "sparkles"
    | "award"
    | "flag"
    | "cpu"
    | "bell"
    | "chart"
    | "settings";
  badge?: string;
  liveReady?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const ALL_ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Dasbor", href: "/dashboard/admin", iconName: "layout", liveReady: true },
  { label: "Manajemen Pengguna", href: "/dashboard/admin/pengguna", iconName: "users", liveReady: true },
  { label: "Database Bahan", href: "/dashboard/admin/bahan", iconName: "apple", liveReady: true },
  { label: "Moderasi Resep", href: "/dashboard/admin/resep", iconName: "utensils", liveReady: true },
  { label: "Tambah Resep", href: "/dashboard/admin/resep/baru", iconName: "clipboard", liveReady: false },
  { label: "Konten Edukasi", href: "/dashboard/admin/konten-edukasi", iconName: "book", liveReady: false },
  { label: "Peta Kuliner", href: "/dashboard/admin/peta-kuliner", iconName: "map", liveReady: false },
  { label: "Peran & Akses", href: "/dashboard/admin/roles", iconName: "shield", liveReady: false },
  { label: "Pengaturan", href: "/dashboard/admin/settings", iconName: "settings", liveReady: false },
];

export function getAdminNavGroups(hasLiveDatabase: boolean): NavGroup[] {
  return [
    {
      title: "",
      items: hasLiveDatabase
        ? ALL_ADMIN_NAV_ITEMS.filter((item) => item.liveReady)
        : ALL_ADMIN_NAV_ITEMS,
    },
  ];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = getAdminNavGroups(true);

export const ALL_QUICK_SEARCH_ROUTES = [
  { label: "Ringkasan Dasbor", href: "/dashboard/admin", keywords: "dasbor ringkasan kpi", liveReady: true },
  { label: "Manajemen Pengguna", href: "/dashboard/admin/pengguna", keywords: "pengguna umkm mitra", liveReady: true },
  { label: "Moderasi Resep", href: "/dashboard/admin/resep", keywords: "resep olahan kuliner moderasi", liveReady: true },
  { label: "Database Bahan Pangan", href: "/dashboard/admin/bahan", keywords: "bahan komoditas kategori umur simpan", liveReady: true },
  { label: "Tambah Resep Baru", href: "/dashboard/admin/resep/baru", keywords: "tambah resep baru buat", liveReady: false },
  { label: "Manajemen Konten Edukasi", href: "/dashboard/admin/konten-edukasi", keywords: "edukasi artikel infografis video", liveReady: false },
  { label: "Peta Kuliner Nusantara", href: "/dashboard/admin/peta-kuliner", keywords: "peta kuliner provinsi daerah", liveReady: false },
  { label: "Peran & Hak Akses Admin", href: "/dashboard/admin/roles", keywords: "peran hak akses matriks admin", liveReady: false },
  { label: "Laporan Keamanan Pengguna", href: "/dashboard/admin/reports", keywords: "laporan keamanan pengguna", liveReady: false },
  { label: "Monitoring AI & Guardrails", href: "/dashboard/admin/ai-monitoring", keywords: "monitoring ai guardrail", liveReady: false },
  { label: "Editor Halaman Depan", href: "/dashboard/admin/landing-editor", keywords: "halaman depan hero kampanye", liveReady: false },
  { label: "Komposer Notifikasi & Siaran", href: "/dashboard/admin/notifications", keywords: "notifikasi siaran pesan", liveReady: false },
  { label: "Pengaturan Sistem", href: "/dashboard/admin/settings", keywords: "pengaturan tema keamanan", liveReady: false },
];

export function getQuickSearchRoutes(hasLiveDatabase: boolean) {
  return hasLiveDatabase
    ? ALL_QUICK_SEARCH_ROUTES.filter((r) => r.liveReady)
    : ALL_QUICK_SEARCH_ROUTES;
}

export const QUICK_SEARCH_ROUTES = getQuickSearchRoutes(true);
