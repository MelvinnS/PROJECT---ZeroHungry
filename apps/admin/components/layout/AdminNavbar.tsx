"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Search,
  Leaf,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import { useAdminTheme } from "@/components/layout/ThemeProvider";
import { QUICK_SEARCH_ROUTES } from "@/lib/navigation";

interface AdminNavbarProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/admin": "Dashboard Overview",
  "/admin/dashboard": "Dashboard Overview",
  "/admin/users": "Manajemen Pengguna & Verifikasi",
  "/admin/roles": "Peran & Hak Akses Admin",
  "/admin/ingredients": "Database Bahan Pangan",
  "/admin/recipes": "Manajemen Resep & Olahan",
  "/admin/recipes/create": "Tambah Resep & Olahan Baru",
  "/admin/moderation": "Antrean Moderasi Konten",
  "/admin/education": "Manajemen Konten Edukasi",
  "/admin/culinary-map": "Peta Kuliner Nusantara",
  "/admin/landing-editor": "Editor Landing Page",
  "/admin/gamification": "Tantangan, Lencana & Notifikasi",
  "/admin/reports": "Laporan Keamanan Pengguna",
  "/admin/ai-monitoring": "Monitoring AI & Guardrails",
  "/admin/notifications": "Notifikasi & Komposer Siaran",
  "/admin/analytics": "Laporan & Analitik Dampak",
  "/admin/settings": "Pengaturan Sistem",
};

const INITIAL_NOTIFS = [
  {
    id: "n1",
    title: "Verifikasi Usaha Baru",
    desc: "Warung Lestari Sejahtera mengunggah NIB & sertifikat Dinkes.",
    time: "12 menit lalu",
    href: "/admin/users",
    unread: true,
    type: "warning" as const,
  },
  {
    id: "n2",
    title: "Kiriman Resep Menunggu Kurasi",
    desc: "Gulai Kulit Semangka oleh Chef Budi siap ditinjau.",
    time: "24 menit lalu",
    href: "/admin/moderation",
    unread: true,
    type: "info" as const,
  },
  {
    id: "n3",
    title: "Peringatan Keamanan AI",
    desc: "1 laporan komunitas terkait rekomendasi fermentasi kulit nanas.",
    time: "1 jam lalu",
    href: "/admin/reports",
    unread: false,
    type: "success" as const,
  },
];

export const AdminNavbar: React.FC<AdminNavbarProps> = ({ onOpenMobileMenu }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { isDark, toggleTheme } = useAdminTheme();

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState(INITIAL_NOTIFS);

  const pageTitle = ROUTE_TITLES[pathname] ?? "SIRKULA Admin";
  const unreadCount = notifs.filter((n) => n.unread).length;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return QUICK_SEARCH_ROUTES.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query]);

  const markAllRead = () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  return (
    <header className="h-[72px] sticky top-0 z-20 bg-white/95 dark:bg-[#112419]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-emerald-900/50 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      {/* Left: Hamburger + Breadcrumb / Search */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu sidebar"
          className="lg:hidden w-10 h-10 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0E1F15] flex items-center justify-center text-slate-700 dark:text-emerald-200 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Title */}
        <div className="sm:hidden min-w-0">
          <p className="text-sm font-bold text-[#111827] dark:text-white truncate">{pageTitle}</p>
          <p className="text-[11px] text-[#64748B] dark:text-emerald-200/70">SIRKULA Admin</p>
        </div>

        {/* Global Search Bar */}
        <div className="hidden sm:block relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-emerald-400/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Cari bahan, resep, pengguna, atau laporan..."
            aria-label="Pencarian cepat panel admin"
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-sm text-[#111827] dark:text-emerald-50 placeholder:text-slate-400 dark:placeholder:text-emerald-200/45 focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 focus:border-[#15803D]"
          />

          {searchFocused && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-12 bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-800/60 rounded-2xl shadow-xl p-2 z-50">
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-emerald-300/60">
                Navigasi Cepat
              </p>
              {searchResults.map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onMouseDown={() => {
                    router.push(item.href);
                    setQuery("");
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/80 flex items-center justify-between text-sm text-[#111827] dark:text-emerald-50 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Metrics Chip + Theme Toggle + Notifications + Admin Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0FDF4] dark:bg-emerald-950/70 border border-[#DCFCE7] dark:border-emerald-800/50 text-xs">
          <Leaf className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
          <span className="text-[#64748B] dark:text-emerald-200/70">Penyelamatan:</span>
          <strong className="font-bold text-[#14532D] dark:text-emerald-200 tabular-nums">
            1.240 kg
          </strong>
        </div>

        {/* Toggle Light/Dark Mode */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Aktifkan Light Mode" : "Aktifkan Dark Mode"}
          title={isDark ? "Beralih ke Light Mode" : "Beralih ke Dark Mode"}
          className="w-10 h-10 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0E1F15] hover:bg-[#F0FDF4] dark:hover:bg-emerald-950 text-slate-700 dark:text-amber-300 flex items-center justify-center transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Buka notifikasi admin"
            className="relative w-10 h-10 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0E1F15] hover:bg-[#F0FDF4] dark:hover:bg-emerald-950 text-slate-700 dark:text-emerald-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#15803D] ring-2 ring-white dark:ring-[#112419]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/60 rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-emerald-900/50 flex items-center justify-between">
                <span className="text-sm font-bold text-[#111827] dark:text-white">
                  Notifikasi Sistem ({unreadCount})
                </span>
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[#15803D] dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  Tandai dibaca
                </button>
              </div>
              <div className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 max-h-80 overflow-y-auto">
                {notifs.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => setNotifOpen(false)}
                    className={`flex items-start gap-3 p-3.5 hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/50 transition-colors ${
                      n.unread ? "bg-[#F0FDF4]/60 dark:bg-emerald-950/30" : ""
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                      {n.type === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      ) : n.type === "info" ? (
                        <UserCheck className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#111827] dark:text-white">{n.title}</p>
                      <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5 leading-relaxed">
                        {n.desc}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-emerald-300/50 mt-1">
                        {n.time}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="hidden md:block h-7 w-px bg-[#E2E8F0] dark:bg-emerald-900/60" />

        {/* Profile Pill */}
        <Link
          href="/admin/roles"
          className="hidden md:flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-[#F8FAFC] dark:bg-[#0E1F15] border border-[#E2E8F0] dark:border-emerald-900/60 hover:border-[#15803D]/40 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-[#14532D] text-white text-xs font-bold flex items-center justify-center shrink-0">
            SR
          </div>
          <div className="leading-tight">
            <p className="text-xs font-bold text-[#111827] dark:text-white">Siti Rahmawati</p>
            <p className="text-[11px] text-[#64748B] dark:text-emerald-200/70">Super Admin</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-emerald-300/70" />
        </Link>
      </div>
    </header>
  );
};
