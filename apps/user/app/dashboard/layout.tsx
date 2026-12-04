import React, { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  getCurrentUserProfile,
  sanitizeAdminNext,
} from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profil } from "@/lib/auth-client";
import { DashboardLayoutClient } from "@/components/features/dashboard/DashboardLayoutClient";

export const metadata: Metadata = {
  title: "Dashboard | Dari Sisa Jadi Nilai",
  description: "Dashboard pemantauan penyelamatan pangan dan dampak dapurmu.",
};

const DEMO_ADMIN_PROFILE: Profil = {
  id: "demo-admin-sirkula",
  nama: "Admin Sirkula",
  role: "admin",
  tipe_usaha: null,
  nama_usaha: null,
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hdrs = await headers();
  const pathname = hdrs.get("x-sirkula-pathname") ?? "";
  const isAdminPath =
    pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/");

  let user = await getCurrentUserProfile();

  const isDemoAllowed =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (!user && isDemoAllowed && hdrs.get("x-sirkula-demo-admin") === "1") {
    user = DEMO_ADMIN_PROFILE;
  }

  if (!user) {
    if (isAdminPath) {
      const safeNext = sanitizeAdminNext(pathname);
      redirect(`/admin/masuk?next=${encodeURIComponent(safeNext)}`);
    }
    redirect("/masuk?next=/dashboard");
  }

  const hasLiveDatabase =
    process.env.NODE_ENV === "production" || isSupabaseConfigured();

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAF9]" />}>
      <DashboardLayoutClient
        role={user.role}
        profil={user}
        hasLiveDatabase={hasLiveDatabase}
      >
        {children}
      </DashboardLayoutClient>
    </Suspense>
  );
}
