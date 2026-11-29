"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Users, Apple, UtensilsCrossed, Award } from "lucide-react";
import { AdminSidebar } from "@/components/layout/AdminSidebar";
import { AdminNavbar } from "@/components/layout/AdminNavbar";

const MOBILE_BOTTOM_LINKS = [
  { label: "Dashboard", href: "/admin", icon: LayoutGrid },
  { label: "Pengguna", href: "/admin/users", icon: Users },
  { label: "Bahan", href: "/admin/ingredients", icon: Apple },
  { label: "Resep", href: "/admin/recipes", icon: UtensilsCrossed },
  { label: "Lencana", href: "/admin/gamification", icon: Award },
];

export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1911] text-[#111827] dark:text-[#ECFDF5] transition-colors duration-200">
      <AdminSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <AdminNavbar onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-12 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav Bar (referensi mobile frame Figma 380:8545) */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#112419]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-emerald-900/60 px-2 flex items-center justify-around"
      >
        {MOBILE_BOTTOM_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin" || pathname === "/admin/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[#14532D] dark:text-emerald-300"
                  : "text-slate-500 dark:text-emerald-200/60"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
