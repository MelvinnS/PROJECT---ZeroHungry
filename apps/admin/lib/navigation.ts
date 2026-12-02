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
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    title: "",
    items: [
      { label: "Dasbor", href: "/admin", iconName: "layout" },
      { label: "Manajemen Pengguna", href: "/admin/users", iconName: "users" },
      { label: "Database Bahan", href: "/admin/ingredients", iconName: "apple" },
      { label: "Resep & Olahan", href: "/admin/recipes", iconName: "utensils" },
      { label: "Konten Edukasi", href: "/admin/konten-edukasi", iconName: "book" },
      { label: "Peta Kuliner", href: "/admin/peta-kuliner", iconName: "map" },
      { label: "Pengaturan", href: "/admin/settings", iconName: "settings" },
    ],
  },
];

export const QUICK_SEARCH_ROUTES = [
  { label: "Ringkasan Dasbor", href: "/admin", keywords: "dasbor ringkasan kpi" },
  { label: "Manajemen Pengguna & Verifikasi", href: "/admin/pengguna", keywords: "user umkm petani verifikasi" },
  { label: "Database Bahan Pangan", href: "/admin/bahan", keywords: "bahan pisang tomat ayam umur simpan" },
  { label: "Katalog Resep & Olahan", href: "/admin/recipes", keywords: "resep olahan kuliner" },
  { label: "Tambah Resep Baru", href: "/admin/resep/baru", keywords: "tambah resep baru buat" },
  { label: "Antrean Moderasi Kiriman", href: "/admin/resep/moderasi", keywords: "moderasi review resep umkm" },
  { label: "Manajemen Konten Edukasi", href: "/admin/konten-edukasi", keywords: "edukasi artikel infografis fermentasi hpp" },
  { label: "Peta Kuliner Nusantara", href: "/admin/peta-kuliner", keywords: "peta kuliner provinsi daerah" },
  { label: "Peran & Hak Akses Admin", href: "/admin/roles", keywords: "peran hak akses matriks admin" },
  { label: "Laporan Keamanan Pengguna", href: "/admin/reports", keywords: "laporan keamanan fermentasi ayam" },
  { label: "Monitoring AI & Guardrails", href: "/admin/ai-monitoring", keywords: "monitoring ai token guardrail" },
  { label: "Editor Landing Page", href: "/admin/landing-editor", keywords: "landing page hero counter preview" },
  { label: "Komposer Notifikasi & Siaran", href: "/admin/notifications", keywords: "notifikasi broadcast mockup hp" },
  { label: "Pengaturan Sistem", href: "/admin/settings", keywords: "pengaturan dark mode sla" },
];
