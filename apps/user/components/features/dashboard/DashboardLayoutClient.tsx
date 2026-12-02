"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import type { RolePengguna, Profil } from "@/lib/auth-client";

interface DashboardLayoutClientProps {
  role: RolePengguna;
  profil?: Profil | null;
  children: React.ReactNode;
}

// Komponen dalam yang menggunakan useSearchParams (perlu Suspense)
function DashboardLayoutInner({
  role,
  profil,
  children,
}: DashboardLayoutClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [prevSearch, setPrevSearch] = useState(searchParams.toString());

  const currentTab = searchParams.get("tab") || "ikhtisar";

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
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // safe fallback
    }
    router.push("/");
    router.refresh();
  };

  const navItems = [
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

  if (role === "usaha" || role === "admin") {
    navItems.push({
      label: "Kalkulator",
      href: "/dashboard/kalkulator",
      icon: Calculator,
      isActive: pathname.startsWith("/dashboard/kalkulator"),
    });
  }

  navItems.push({
    label: "Profil",
    href: "/dashboard/profil",
    icon: User,
    isActive: pathname.startsWith("/dashboard/profil"),
  });

  const adminNavItems =
    role === "admin"
      ? [
          {
            label: "Ringkasan",
            href: "/dashboard/admin",
            icon: ShieldCheck,
            isActive: pathname === "/dashboard/admin",
          },
          {
            label: "Moderasi Resep",
            href: "/dashboard/admin/resep",
            icon: ClipboardCheck,
            isActive: pathname.startsWith("/dashboard/admin/resep"),
          },
          {
            label: "Pengguna",
            href: "/dashboard/admin/pengguna",
            icon: Users,
            isActive: pathname.startsWith("/dashboard/admin/pengguna"),
          },
        ]
      : [];

  // Identitas tampilan profil di header sidebar
  const namaDisplay = (
    profil?.nama_usaha?.trim() ||
    profil?.nama?.trim() ||
    "Pengguna"
  ).toUpperCase();

  const subDisplay =
    profil?.tipe_usaha
      ? `${profil.tipe_usaha} · Dashboard Usaha`
      : role === "usaha"
      ? "UMKM · Usaha"
      : "Rumah Tangga";

  const initial = (namaDisplay || "U")[0];

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#111111] flex flex-col lg:flex-row">
      {/* ─────────────────────────────────────────────────────────────
          1) MOBILE / TABLET TOP BAR (<1024px)
         ───────────────────────────────────────────────────────────── */}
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
          <Link href="/dashboard" className="flex items-center">
            <Logo width={110} height={34} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          aria-label="Keluar dari akun"
          className="w-11 h-11 flex items-center justify-center text-[#6B6B6B] hover:text-[#111111] hover:bg-black/5 rounded-full transition-colors"
        >
          <LogOut className="w-5 h-5 text-[#F7B731]" />
        </button>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          2) MOBILE DRAWER OVERLAY (<1024px)
         ───────────────────────────────────────────────────────────── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 transition-opacity lg:hidden no-print"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="mobile-drawer"
        className={`fixed top-0 left-0 bottom-0 z-50 w-[80%] max-w-[320px] h-[100dvh] bg-[#133E2B] rounded-r-[32px] p-6 flex flex-col justify-between shadow-2xl transition-transform duration-300 ease-out lg:hidden no-print ${
          drawerOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
        aria-label="Menu navigasi samping"
      >
        <div>
          {/* Header Drawer & Tombol Tutup */}
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <Logo width={110} height={34} variant="light" />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="w-9 h-9 flex items-center justify-center text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Profil Ringkas Mobile */}
          <Link
            href="/dashboard/profil"
            onClick={() => setDrawerOpen(false)}
            className="pt-6 pb-6 flex flex-col items-center text-center group active:scale-95 transition-transform"
          >
            <div className="w-16 h-16 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-black text-xl ring-2 ring-[#F7B731] ring-offset-2 ring-offset-[#133E2B] shadow-md mb-3 group-hover:ring-amber-300">
              {initial}
            </div>
            <div className="text-white font-extrabold text-sm tracking-wider uppercase truncate max-w-full px-2 group-hover:text-amber-200">
              {namaDisplay}
            </div>
            <div className="text-white/60 text-xs mt-0.5 truncate max-w-full px-2">
              {subDisplay}
            </div>
          </Link>

          {/* Navigasi Mobile */}
          <nav className="mt-2 flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all ${
                    item.isActive
                      ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm font-black"
                      : "text-white/85 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      item.isActive ? "text-[#133E2B]" : "text-[#F7B731]"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {adminNavItems.length > 0 && (
              <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-2">
                <span className="px-4 text-[10px] font-extrabold uppercase tracking-widest text-white/50">
                  Admin
                </span>
                {adminNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all ${
                        item.isActive
                          ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm font-black"
                          : "text-white/85 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 ${
                          item.isActive ? "text-[#133E2B]" : "text-white/85"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </nav>
        </div>

        {/* Tombol Keluar di Dasar Drawer */}
        <div className="pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setTimeout(() => setShowLogoutConfirm(true), 150);
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider text-white/85 hover:text-white hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0 text-[#F7B731]" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          3) DESKTOP SIDEBAR (≥1024px) — Konsep foto referensi
          Warna: Forest Green #133E2B | Aksen Gold #F7B731
          Active item: Cutout tab melengkung kanan (concave)
         ───────────────────────────────────────────────────────────── */}
      <div className="hidden lg:block w-[240px] xl:w-[260px] shrink-0 sticky top-0 h-screen no-print bg-[#133E2B]">
        <aside className="w-full h-full flex flex-col justify-between py-8">
          <div>
            {/* Logo di atas sidebar desktop */}
            <div className="px-5 mb-6 flex flex-col items-start gap-1">
              <Logo width={115} height={36} variant="light" />
              <span className="text-[11px] font-bold tracking-tight text-white/80">
                Dari Sisa Jadi Nilai
              </span>
            </div>

            {/* Header Profil */}
            <Link
              href="/dashboard/profil"
              className="flex flex-col items-center text-center px-4 mb-6 group transition-transform active:scale-95"
              aria-label="Lihat Profil Saya"
            >
              <div className="relative mb-3">
                <div className="w-16 h-16 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-black text-xl ring-2 ring-[#F7B731] ring-offset-2 ring-offset-[#133E2B] shadow-lg group-hover:ring-amber-300 transition-all">
                  {initial}
                </div>
              </div>
              <h2 className="text-white font-extrabold text-sm tracking-wider uppercase truncate max-w-full px-2 leading-snug group-hover:text-amber-200 transition-colors">
                {namaDisplay}
              </h2>
              <p className="text-white/60 text-[11px] font-medium tracking-tight mt-1 truncate max-w-full px-2">
                {subDisplay}
              </p>
            </Link>

            {/* Menu Navigasi (Cutout Tab Melengkung) */}
            <nav className="flex flex-col gap-1.5 pl-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.isActive;

                return (
                  <div key={item.href} className="relative">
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
                      className={`relative min-h-[50px] px-5 py-3 rounded-l-[30px] flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all select-none ${
                        isActive
                          ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm"
                          : "text-white/85 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isActive
                            ? "text-[#133E2B] stroke-[2.4]"
                            : "text-[#F7B731] stroke-[2]"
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

              {adminNavItems.length > 0 && (
                <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-1.5">
                  <span className="px-5 text-[10px] font-extrabold uppercase tracking-widest text-white/50">
                    Admin
                  </span>
                  {adminNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.isActive;

                    return (
                      <div key={item.href} className="relative">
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
                          className={`relative min-h-[50px] px-5 py-3 rounded-l-[30px] flex items-center gap-3.5 text-xs font-extrabold uppercase tracking-wider transition-all select-none ${
                            isActive
                              ? "bg-[#F8FAF9] text-[#133E2B] shadow-sm"
                              : "text-white/85 hover:text-white hover:bg-white/5"
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 shrink-0 transition-colors ${
                              isActive
                                ? "text-[#133E2B] stroke-[2.4]"
                                : "text-white/85 stroke-[2]"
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
                </div>
              )}
            </nav>
          </div>

          {/* Tombol Keluar di Bawah */}
          <div className="px-6 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-full flex items-center gap-3 text-xs font-extrabold uppercase tracking-wider text-white/80 hover:text-white hover:bg-white/10 transition-colors select-none"
            >
              <LogOut className="w-4 h-4 shrink-0 text-[#F7B731]" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4) AREA KONTEN UTAMA (KANAN — CENTERED & RESPONSIVE)
         ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 min-w-0 w-full px-4 py-6 sm:px-6 lg:px-10 lg:py-8 pb-24 md:pb-12">
        <div className="w-full max-w-6xl mx-auto">
          {children}
        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────
          5) MODAL KONFIRMASI KELUAR
         ───────────────────────────────────────────────────────────── */}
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
            {/* Icon */}
            <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 flex items-center justify-center mb-4 ring-8 ring-amber-50/50">
              <LogOut className="w-7 h-7 text-amber-500 stroke-[2.2]" />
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

// Wrapper dengan Suspense untuk useSearchParams
export const DashboardLayoutClient: React.FC<DashboardLayoutClientProps> = (
  props
) => {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAF9]" />}>
      <DashboardLayoutInner {...props} />
    </Suspense>
  );
};
