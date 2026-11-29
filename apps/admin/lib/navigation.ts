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
      { label: "Dashboard", href: "/admin", iconName: "layout" },
      { label: "Manajemen Pengguna", href: "/admin/users", iconName: "users" },
      { label: "Database Bahan", href: "/admin/ingredients", iconName: "apple" },
      { label: "Resep & Olahan", href: "/admin/recipes", iconName: "utensils" },
      { label: "Konten Edukasi", href: "/admin/education", iconName: "book" },
      { label: "Peta Kuliner", href: "/admin/culinary-map", iconName: "map" },
      { label: "Tantangan & Lencana", href: "/admin/gamification", iconName: "award" },
      { label: "Laporan & Analitik", href: "/admin/analytics", iconName: "chart" },
      { label: "Pengaturan", href: "/admin/settings", iconName: "settings" },
    ],
  },
];

export const QUICK_SEARCH_ROUTES = [
  { label: "Dashboard Overview", href: "/admin", keywords: "dashboard ringkasan kpi" },
  { label: "Manajemen Pengguna & Verifikasi", href: "/admin/users", keywords: "user umkm petani verifikasi" },
  { label: "Database Bahan Pangan", href: "/admin/ingredients", keywords: "bahan pisang tomat ayam umur simpan" },
  { label: "Katalog Resep & Olahan", href: "/admin/recipes", keywords: "resep olahan kuliner" },
  { label: "Tambah Resep Baru", href: "/admin/recipes/create", keywords: "tambah resep baru buat" },
  { label: "Antrean Moderasi Kiriman", href: "/admin/moderation", keywords: "moderasi review resep umkm" },
  { label: "Manajemen Konten Edukasi", href: "/admin/education", keywords: "edukasi artikel infografis fermentasi hpp" },
  { label: "Peta Kuliner Nusantara", href: "/admin/culinary-map", keywords: "peta kuliner provinsi daerah" },
  { label: "Tantangan, Lencana & Notifikasi", href: "/admin/gamification", keywords: "tantangan lencana gamifikasi notifikasi" },
  { label: "Laporan & Analitik Nasional (P1)", href: "/admin/analytics", keywords: "analitik laporan porsi valuasi" },
  { label: "Peran & Hak Akses Admin (P3)", href: "/admin/roles", keywords: "peran hak akses matriks admin" },
  { label: "Laporan Keamanan Pengguna (P4)", href: "/admin/reports", keywords: "laporan keamanan fermentasi ayam" },
  { label: "Monitoring AI & Guardrails (P5)", href: "/admin/ai-monitoring", keywords: "monitoring ai token guardrail" },
  { label: "Editor Landing Page (P6)", href: "/admin/landing-editor", keywords: "landing page hero counter preview" },
  { label: "Komposer Notifikasi & Siaran (P7)", href: "/admin/notifications", keywords: "notifikasi broadcast mockup hp" },
  { label: "Pengaturan Sistem", href: "/admin/settings", keywords: "pengaturan dark mode sla" },
];
