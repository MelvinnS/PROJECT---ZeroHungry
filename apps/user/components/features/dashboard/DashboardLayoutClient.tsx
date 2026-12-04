"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutGrid,
  BarChart2,
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  History,
  Calculator,
  LogOut,
  Menu,
  X,
  User,
  Users,
  ShieldCheck,
  Apple,
  PlusCircle,
  Map,
  KeyRound,
  Settings,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import type { RolePengguna, Profil } from "@/lib/auth-client";

interface DashboardLayoutClientProps {
  role: RolePengguna;
  profil?: Profil | null;
  hasLiveDatabase?: boolean;
  children: React.ReactNode;
}

function DashboardLayoutInner({
  role,
  profil,
  hasLiveDatabase = true,
  children,
}: DashboardLayoutClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [prevSearch, setPrevSearch] = useState(searchParams.toString());

  const currentTab = searchParams.get("tab") || "ikhtisar";
  const isAdmin = role === "admin";
  const isSuperAdmin = isAdmin && Boolean(profil?.is_super_admin);

  // Tutup drawer saat rute berubah
  const currentSearch = searchParams.toString();
  if (prevPathname !== pathname || prevSearch !== currentSearch) {
    setPrevPathname(pathname);
    setPrevSearch(currentSearch);
    setDrawerOpen(false);
  }

  // Kunci scroll body saat drawer atau modal terbuka
  useEffect(() => {
    if (drawerOpen || showLogoutConfirm) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [drawerOpen, showLogoutConfirm]);

  // Tutup drawer / modal dengan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showLogoutConfirm) setShowLogoutConfirm(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen, showLogoutConfirm]);

  const handleSignOut = async () => {
    setShowLogoutConfirm(false);
    try {
      if (isAdmin) {
        await fetch("/api/admin/auth/logout", {
          method: "POST",
          credentials: "same-origin",
        });
      }
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // safe fallback
    }
    window.location.assign(isAdmin ? "/admin/masuk" : "/");
  };

  const userNavItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutGrid,
      isActive:
        pathname === "/dashboard" &&
        (!currentTab || currentTab === "ikhtisar"),
    },
    {
      label: "Analisis Bahan",
      href: "/dashboard?tab=analisis",
      icon: BarChart2,
      isActive: pathname === "/dashboard" && currentTab === "analisis",
    },
    {
      label: "Katalog Olahan",
      href: "/dashboard?tab=katalog",
      icon: BookOpen,
      isActive: pathname === "/dashboard" && currentTab === "katalog",
    },
    {
      label: "Resep Saya",
      href: "/dashboard/resep",
      icon: BookOpenText,
      isActive: pathname.startsWith("/dashboard/resep"),
    },
    {
      label: "Riwayat",
      href: "/dashboard/riwayat",
      icon: History,
      isActive: pathname.startsWith("/dashboard/riwayat"),
    },
  ];

  if (role === "usaha") {
    userNavItems.push({
      label: "Kalkulator",
      href: "/dashboard/kalkulator",
      icon: Calculator,
      isActive: pathname.startsWith("/dashboard/kalkulator"),
    });
  }

  userNavItems.push({
    label: "Profil",
    href: "/dashboard/profil",
    icon: User,
    isActive: pathname.startsWith("/dashboard/profil"),
  });

  const liveAdminNavItems = [
    {
      label: "Dasbor",
      href: "/dashboard/admin",
      icon: ShieldCheck,
      isActive: pathname === "/dashboard/admin",
    },
    {
      label: "Pengguna",
      href: "/dashboard/admin/pengguna",
      icon: Users,
      isActive: pathname.startsWith("/dashboard/admin/pengguna"),
    },
    {
      label: "Database Bahan",
      href: "/dashboard/admin/bahan",
      icon: Apple,
      isActive: pathname.startsWith("/dashboard/admin/bahan"),
    },
    {
      label: "Moderasi Resep",
      href: "/dashboard/admin/resep",
      icon: ClipboardCheck,
      isActive:
        pathname === "/dashboard/admin/resep" ||
        pathname.startsWith("/dashboard/admin/resep/moderasi"),
    },
    ...(isSuperAdmin
      ? [
          {
            label: "Undangan Admin",
            href: "/dashboard/admin/undangan",
            icon: KeyRound,
            isActive: pathname.startsWith("/dashboard/admin/undangan"),
          },
        ]
      : []),
  ];

  const demoAdminNavItems = [
    ...liveAdminNavItems,
    {
      label: "Tambah Resep",
      href: "/dashboard/admin/resep/baru",
      icon: PlusCircle,
      isActive: pathname.startsWith("/dashboard/admin/resep/baru"),
    },
    {
      label: "Konten Edukasi",
      href: "/dashboard/admin/konten-edukasi",
      icon: BookOpen,
      isActive: pathname.startsWith("/dashboard/admin/konten-edukasi"),
    },
    {
      label: "Peta Kuliner",
      href: "/dashboard/admin/peta-kuliner",
      icon: Map,
      isActive: pathname.startsWith("/dashboard/admin/peta-kuliner"),
    },
    {
      label: "Peran & Akses",
      href: "/dashboard/admin/roles",
      icon: KeyRound,
      isActive: pathname.startsWith("/dashboard/admin/roles"),
    },
    {
      label: "Pengaturan",
      href: "/dashboard/admin/settings",
      icon: Settings,
      isActive: pathname.startsWith("/dashboard/admin/settings"),
    },
  ];

  const adminNavItems = hasLiveDatabase ? liveAdminNavItems : demoAdminNavItems;

  const activeItems = isAdmin ? adminNavItems : userNavItems;

  // Identitas tampilan profil di header sidebar
  const namaDisplay = (
    profil?.nama_usaha?.trim() ||
    profil?.nama?.trim() ||
    "Pengguna"
  ).toUpperCase();

  const subDisplay = isSuperAdmin
    ? "Super Admin"
    : isAdmin
    ? "Administrator"
    : role === "usaha"
    ? profil?.tipe_usaha
      ? `Pelaku Usaha · ${profil.tipe_usaha}`
      : profil?.nama_usaha?.trim()
      ? `Pelaku Usaha · ${profil.nama_usaha.trim()}`
      : "Pelaku Usaha"
    : "Rumah Tangga";

  const initial = (namaDisplay || "U")[0];

  const profileHeaderContent = (
    <>
      <div className="relative mb-3">
        <div className="w-14 h-14 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-black text-xl ring-2 ring-white/50 ring-offset-2 ring-offset-[#133E2B] shadow-md">
          {initial}
        </div>
      </div>
      <h2 className="text-white font-extrabold text-sm tracking-wider uppercase truncate max-w-full px-2 leading-snug">
        {namaDisplay}
      </h2>
      <p className="text-white/70 text-[11px] font-medium tracking-tight mt-1 truncate max-w-full px-2">
        {subDisplay}
      </p>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F8FAF9] dark:bg-[#0D1410] text-[#111111] dark:text-[#F1F5F2] flex flex-col lg:flex-row">
      {/* 1) MOBILE / TABLET TOP BAR (<1024px) */}
      <header className="lg:hidden h-16 bg-white border-b border-black/[0.06] sticky top-0 z-40 px-4 flex items-center justify-between no-print shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={drawerOpen}
            className="w-11 h-11 flex items-center justify-center text-[#111111] hover:bg-black/5 rounded-full transition-colors active:scale-95"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link
            href={isAdmin ? "/dashboard/admin" : "/dashboard"}
            className="flex items-center"
          >
            <Logo width={110} height={34} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          aria-label="Keluar dari akun"
          className="w-11 h-11 flex items-center justify-center text-[#133E2B] hover:bg-black/5 rounded-full transition-colors"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* 2) MOBILE DRAWER OVERLAY (<1024px) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 transition-opacity lg:hidden no-print"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-drawer"
        className={`fixed top-0 left-0 bottom-0 z-50 w-[80%] max-w-[320px] h-dvh bg-[#133E2B] rounded-r-[32px] p-6 flex flex-col shadow-2xl transition-transform duration-300 ease-out lg:hidden no-print ${
          drawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
        aria-label="Menu navigasi samping"
      >
        {/* Header Drawer & Tombol Tutup */}
        <div className="shrink-0">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex flex-col items-start gap-1">
              <Logo width={105} height={32} variant="light" />
              {isAdmin && (
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/60">
                  PANEL ADMIN
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Profil Ringkas Mobile */}
          {isAdmin ? (
            <div className="pt-5 pb-4 flex flex-col items-center text-center">
              {profileHeaderContent}
            </div>
          ) : (
            <Link
              href="/dashboard/profil"
              onClick={() => setDrawerOpen(false)}
              className="pt-5 pb-4 flex flex-col items-center text-center group active:scale-95 transition-transform"
            >
              {profileHeaderContent}
            </Link>
          )}
        </div>

        {/* Navigasi Mobile (scrollable bila tinggi layar kecil) */}
        <nav className="mt-1 flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-1">
          {activeItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all shrink-0 ${
                  item.isActive
                    ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm font-black"
                    : "text-white/85 hover:text-white hover:bg-white/10"
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    item.isActive ? "text-[#133E2B]" : "text-white/80"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Tombol Keluar selalu di dasar */}
        <div className="shrink-0 pt-4 mt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setTimeout(() => setShowLogoutConfirm(true), 150);
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider text-white/85 hover:text-white hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0 text-white/80" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* 3) DESKTOP SIDEBAR (≥1024px) */}
      <div className="hidden lg:flex w-[240px] xl:w-[260px] shrink-0 sticky top-0 h-dvh no-print bg-[#133E2B]">
        <aside className="w-full h-full flex flex-col pt-6 pb-5 min-h-0">
          {/* Logo & Profil (tidak ikut scroll) */}
          <div className="shrink-0">
            <div className="px-5 mb-5 flex flex-col items-start gap-1">
              <Logo width={115} height={36} variant="light" />
              {isAdmin && (
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/60 mt-0.5">
                  PANEL ADMIN
                </span>
              )}
            </div>

            {isAdmin ? (
              <div className="flex flex-col items-center text-center px-4 mb-5">
                {profileHeaderContent}
              </div>
            ) : (
              <Link
                href="/dashboard/profil"
                className="flex flex-col items-center text-center px-4 mb-5 group transition-transform active:scale-95"
                aria-label="Lihat Profil Saya"
              >
                {profileHeaderContent}
              </Link>
            )}
          </div>

          {/* Menu Navigasi (scrollable bila layar pendek) */}
          <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col gap-1.5 pl-4 py-2">
            {activeItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.isActive;

              return (
                <div key={item.href} className="relative shrink-0">
                  {isActive && (
                    <svg
                      className="absolute -top-4 right-0 w-4 h-4 text-[#F8FAF9] pointer-events-none select-none z-10"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M16 0 A 16 16 0 0 0 0 16 H 16 V 0 Z" />
                    </svg>
                  )}

                  <Link
                    href={item.href}
                    className={`relative min-h-[48px] px-5 py-3 rounded-l-[30px] flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all select-none ${
                      isActive
                        ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm"
                        : "text-white/85 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 transition-colors ${
                        isActive
                          ? "text-[#133E2B] stroke-[2.4]"
                          : "text-white/80 stroke-[2]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>

                  {isActive && (
                    <svg
                      className="absolute -bottom-4 right-0 w-4 h-4 text-[#F8FAF9] pointer-events-none select-none z-10"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M16 16 A 16 16 0 0 1 0 0 H 16 V 16 Z" />
                    </svg>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Tombol Keluar selalu terlihat di dasar */}
          <div className="shrink-0 px-6 pt-4 mt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-full flex items-center gap-3 text-xs font-extrabold uppercase tracking-wider text-white/85 hover:text-white hover:bg-white/10 transition-colors select-none"
            >
              <LogOut className="w-4 h-4 shrink-0 text-white/80" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>
      </div>

      {/* 4) AREA KONTEN UTAMA */}
      <main className="flex-1 min-w-0 w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-8 pb-24 md:pb-12">
        <div className="w-full max-w-6xl mx-auto">{children}</div>
      </main>

      {/* 5) MODAL KONFIRMASI KELUAR */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutConfirm(false);
          }}
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-slate-100 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#E8F5EC] flex items-center justify-center mb-4">
              <LogOut className="w-7 h-7 text-[#133E2B] stroke-[2.2]" />
            </div>

            <h3
              id="logout-dialog-title"
              className="text-lg font-extrabold text-slate-900 mb-2"
            >
              Anda yakin ingin keluar?
            </h3>
            <p className="text-sm text-slate-500 mb-7 leading-relaxed">
              Sesi Anda akan diakhiri. Anda perlu masuk kembali untuk mengakses
              dashboard.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-bold text-sm transition-colors shadow-sm"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const DashboardLayoutClient: React.FC<DashboardLayoutClientProps> = (
  props
) => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAF9]" />}>
      <DashboardLayoutInner {...props} />
    </Suspense>
  );
};
