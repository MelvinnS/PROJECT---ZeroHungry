"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Users,
  ShieldCheck,
  Apple,
  UtensilsCrossed,
  ClipboardCheck,
  BookOpen,
  MapPin,
  Sparkles,
  Award,
  Flag,
  Cpu,
  Bell,
  BarChart3,
  Settings,
  X,
} from "lucide-react";
import { ADMIN_NAV_GROUPS, type NavItem } from "@/lib/navigation";
import { Logo } from "@/components/ui/Logo";

const ICON_MAP: Record<NavItem["iconName"], React.ComponentType<{ className?: string }>> = {
  layout: LayoutGrid,
  users: Users,
  shield: ShieldCheck,
  apple: Apple,
  utensils: UtensilsCrossed,
  clipboard: ClipboardCheck,
  book: BookOpen,
  map: MapPin,
  sparkles: Sparkles,
  award: Award,
  flag: Flag,
  cpu: Cpu,
  bell: Bell,
  chart: BarChart3,
  settings: Settings,
};

interface AdminSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();

  const isRouteActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin" || pathname === "/admin/dashboard";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-[#112419] border-r border-[#E2E8F0] dark:border-emerald-900/50">
      {/* Brand Header */}
      <div className="h-[72px] px-5 border-b border-[#E2E8F0] dark:border-emerald-900/50 flex items-center justify-between shrink-0">
        <Link
          href="/admin"
          onClick={() => isMobile && onCloseMobile()}
          className="flex items-center gap-3 group"
        >
          <Logo size={36} />
          <div className="leading-tight">
            <p className="text-base font-extrabold tracking-tight text-[#14532D] dark:text-emerald-300">
              Food Rescue
            </p>
            <p className="text-[11px] font-medium text-[#64748B] dark:text-emerald-200/70">
              Admin Panel
            </p>
          </div>
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-emerald-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Nav Groups */}
      <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-5">
        {ADMIN_NAV_GROUPS.map((group, idx) => (
          <div key={group.title || `group-${idx}`}>
            {group.title && (
              <p className="px-3 mb-2 text-[10px] font-bold tracking-wider uppercase text-[#64748B] dark:text-emerald-300/60">
                {group.title}
              </p>
            )}
            <nav className="space-y-1.5" aria-label={group.title || "Navigasi Utama"}>
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.iconName];
                const active = isRouteActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => isMobile && onCloseMobile()}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all duration-150 ${
                      active
                        ? "bg-[#DCFCE7] text-[#14532D] font-bold shadow-2xs dark:bg-[#15803D]/25 dark:text-emerald-300 dark:border dark:border-emerald-700/40"
                        : "text-slate-600 hover:text-[#14532D] hover:bg-[#F0FDF4] dark:text-emerald-100/75 dark:hover:text-emerald-200 dark:hover:bg-emerald-950/60 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 ${
                          active
                            ? "text-[#14532D] dark:text-emerald-300"
                            : "text-slate-400 dark:text-emerald-400/70"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          active
                            ? "bg-[#14532D] text-white dark:bg-emerald-500 dark:text-[#0B1911]"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom SDG Status & Admin Profile */}
      <div className="p-3.5 border-t border-[#E2E8F0] dark:border-emerald-900/50 space-y-2.5 shrink-0">
        <div className="rounded-full bg-[#F0FDF4] dark:bg-emerald-950/70 border border-[#DCFCE7] dark:border-emerald-800/50 px-3.5 py-2 flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 font-medium text-[#111827] dark:text-emerald-100">
            <span className="w-2 h-2 rounded-full bg-[#15803D] animate-pulse" />
            SDG 12.3 Aktif
          </span>
          <span className="font-bold text-[#14532D] dark:text-emerald-300">-48% Limbah</span>
        </div>

        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0E1F15] border border-[#E2E8F0] dark:border-emerald-900/40">
          <div className="w-8 h-8 rounded-full bg-[#14532D] text-white text-xs font-bold flex items-center justify-center shrink-0">
            SR
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
              Siti Rahmawati
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-emerald-200/70 truncate">
              Super Admin · Nasional
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen z-30">
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/55 z-40 lg:hidden backdrop-blur-[1px]"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-[280px] max-w-[85vw] lg:hidden transition-transform duration-250 ease-out shadow-2xl ${
          mobileOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
        aria-label="Navigasi Admin Mobile"
      >
        {renderNavContent(true)}
      </aside>
    </>
  );
};
