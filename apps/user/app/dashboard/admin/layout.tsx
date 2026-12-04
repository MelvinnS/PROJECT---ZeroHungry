import React from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import "./admin-sirkula.css";
import {
  getCurrentUserProfile,
  sanitizeAdminNext,
} from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminWorkspaceShell } from "@/components/admin/layout/AdminWorkspaceShell";
import AdminForbiddenPage from "./403/page";

export const dynamic = "force-dynamic";

export default async function AdminSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isDemoMode =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (isDemoMode) {
    return <AdminWorkspaceShell isDemoMode={true}>{children}</AdminWorkspaceShell>;
  }

  const hdrs = await headers();
  const pathname = hdrs.get("x-sirkula-pathname") ?? "";
  const safeNext = sanitizeAdminNext(pathname || "/dashboard/admin");

  // Di production tanpa konfigurasi Supabase, arahkan ke /admin/masuk (menampilkan status belum dikonfigurasi)
  if (!isSupabaseConfigured()) {
    redirect(`/admin/masuk?next=${encodeURIComponent(safeNext)}`);
  }

  const isOnForbiddenPage =
    pathname === "/dashboard/admin/403" ||
    pathname.startsWith("/dashboard/admin/403/");

  const user = await getCurrentUserProfile();

  // Tamu belum login -> arahkan ke login admin terpisah (/admin/masuk)
  if (!user) {
    redirect(`/admin/masuk?next=${encodeURIComponent(safeNext)}`);
  }

  // User login biasa (bukan admin) -> arahkan ke /dashboard/admin/403
  if (user.role !== "admin") {
    if (!isOnForbiddenPage && pathname !== "") {
      redirect("/dashboard/admin/403");
    }
    return <AdminForbiddenPage />;
  }

  return (
    <AdminWorkspaceShell isDemoMode={false} adminName={user.nama}>
      {children}
    </AdminWorkspaceShell>
  );
}
