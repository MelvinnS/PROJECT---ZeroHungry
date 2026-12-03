import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import { getAdminPengguna, getAdminRingkasan } from "@/server/services/admin";
import { countBahan } from "@/server/services/bahan";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminDashboardHub } from "@/components/admin/features/dashboard/AdminDashboardHub";
import {
  LiveAdminDashboard,
  type LiveRecipeSummary,
} from "@/components/admin/features/dashboard/LiveAdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dasbor Admin · Sirkula",
  description: "Ringkasan statistik platform penyelamatan pangan Sirkula.",
};

interface RpcRecipeRow {
  id?: unknown;
  nama?: unknown;
  pembuat_nama?: unknown;
  created_at?: unknown;
}

function mapRecipeRows(
  rows: unknown,
  status: LiveRecipeSummary["status"]
): LiveRecipeSummary[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => {
    const r = row as RpcRecipeRow;
    return {
      id: String(r.id ?? ""),
      nama: String(r.nama ?? "Resep"),
      status,
      pembuat_nama: String(r.pembuat_nama ?? "Pengguna"),
      created_at: String(r.created_at ?? ""),
    };
  });
}

export default async function AdminRingkasanPage() {
  const isDemoAllowed =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (isDemoAllowed) {
    return <AdminDashboardHub />;
  }

  if (!isSupabaseConfigured()) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin");
  }

  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin");
  }
  if (user.role !== "admin") {
    redirect("/dashboard/admin/403");
  }

  const supabase = await createClient();
  const [ringkasanRes, penggunaRes, menungguRes, disetujuiRes, ditolakRes, bahanCountRes] =
    await Promise.all([
      getAdminRingkasan(),
      getAdminPengguna(),
      supabase.rpc("admin_resep_daftar", { p_status: "menunggu" }),
      supabase.rpc("admin_resep_daftar", { p_status: "disetujui" }),
      supabase.rpc("admin_resep_daftar", { p_status: "ditolak" }),
      countBahan(),
    ]);

  const recipes: LiveRecipeSummary[] = [
    ...mapRecipeRows(menungguRes.data, "menunggu"),
    ...mapRecipeRows(disetujuiRes.data, "disetujui"),
    ...mapRecipeRows(ditolakRes.data, "ditolak"),
  ];

  const users = penggunaRes.data.map((u) => ({
    id: u.id,
    nama: u.nama,
    role: u.role,
    created_at: u.created_at,
  }));

  const combinedError =
    ringkasanRes.error ||
    penggunaRes.error ||
    (menungguRes.error || disetujuiRes.error || ditolakRes.error
      ? "Sebagian data resep belum bisa dimuat."
      : null);

  return (
    <LiveAdminDashboard
      ringkasan={ringkasanRes.data}
      users={users}
      recipes={recipes}
      totalBahan={bahanCountRes.count}
      bahanTableMissing={bahanCountRes.tableMissing}
      loadError={combinedError}
    />
  );
}
