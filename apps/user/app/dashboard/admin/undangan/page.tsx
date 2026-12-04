import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminInvitesClient } from "@/components/features/admin/AdminInvitesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Undangan Admin · Sirkula",
  description:
    "Kelola kode undangan sekali pakai untuk mendaftarkan administrator baru Sirkula.",
};

export default async function AdminUndanganPage() {
  if (!isSupabaseConfigured()) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fundangan");
  }

  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fundangan");
  }

  // Khusus Super Admin — admin biasa maupun user biasa ditolak ke 403
  if (user.role !== "admin" || !user.is_super_admin) {
    redirect("/dashboard/admin/403");
  }

  return <AdminInvitesClient />;
}
