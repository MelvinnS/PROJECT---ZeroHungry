"use client";

import React from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import {
  SIDEBAR_MENU_ITEMS,
  type AdminRoute,
} from "@/lib/dashboard-data";
import { useAdminStore } from "@/lib/admin-store";

interface AdminSectionPlaceholderProps {
  route: AdminRoute;
}

export function AdminSectionPlaceholder({
  route,
}: AdminSectionPlaceholderProps) {
  const { navigate } = useAdminStore();

  if (route === "login") {
    return (
      <section className="mx-auto max-w-md py-12">
        <div className="theme-transition rounded-[28px] bg-bg-card p-8 border border-border-subtle text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-[#1E6B43] dark:text-[#9BF5A8]">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Masuk Panel Admin</h1>
          <p className="text-sm text-muted">
            Anda telah keluar dari sesi demo Food Rescue Admin. Klik tombol di
            bawah untuk masuk kembali ke Dashboard.
          </p>
          <GlassButton
            variant="primary"
            onClick={() => navigate("dashboard")}
            className="min-h-[44px] w-full text-sm"
          >
            Masuk Kembali ke Dashboard
          </GlassButton>
        </div>
      </section>
    );
  }

  const menuInfo = SIDEBAR_MENU_ITEMS.find((m) => m.id === route);
  const title = menuInfo?.label ?? "Halaman Admin";

  return (
    <section className="space-y-6">
      <div className="theme-transition rounded-[28px] bg-bg-card p-6 sm:p-8 border border-border-subtle">
        <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8]">
          Modul Food Rescue Admin
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-ink">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted leading-relaxed">
          Halaman <strong>{title}</strong> sedang dalam tahap integrasi API
          Supabase admin. Navigasi, tema gelap/terang, dan seluruh komponen
          glassmorphism tetap aktif.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <GlassButton
            variant="primary"
            onClick={() => navigate("dashboard")}
            className="min-h-[44px] px-5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Dashboard
          </GlassButton>
          <GlassButton
            variant="outline"
            onClick={() => navigate("bahan")}
            className="min-h-[44px] px-5 text-sm"
          >
            Buka Database Bahan
          </GlassButton>
        </div>
      </div>
    </section>
  );
}
