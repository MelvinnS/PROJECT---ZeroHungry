import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AdminResepItem } from "@/components/resep/AdminResepClient";
import { RESEP_STATUS, type ResepStatus } from "@/lib/resep-schema";
import { AdminRecipesHub } from "@/components/admin/features/recipes/AdminRecipesHub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderasi & Katalog Resep · Sirkula",
  description: "Halaman khusus admin untuk meninjau resep kiriman pengguna.",
};

interface AdminResepPageProps {
  searchParams?: Promise<{
    status?: string;
  }>;
}

export default async function AdminResepPage({
  searchParams,
}: AdminResepPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawStatus = resolvedParams?.status;
  const activeStatus: ResepStatus = RESEP_STATUS.includes(
    rawStatus as ResepStatus
  )
    ? (rawStatus as ResepStatus)
    : "menunggu";

  const isDemoAllowed =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (isDemoAllowed) {
    return (
      <AdminRecipesHub
        liveItems={[]}
        liveStatus={activeStatus}
        liveCounts={{ menunggu: 0, disetujui: 0, ditolak: 0 }}
        liveError={null}
        hasLiveDatabase={false}
      />
    );
  }

  if (!isSupabaseConfigured()) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fresep");
  }

  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fresep");
  }
  if (user.role !== "admin") {
    redirect("/dashboard/admin/403");
  }

  const supabase = await createClient();

  const [resMenunggu, resDisetujui, resDitolak] = await Promise.all([
    supabase.rpc("admin_resep_daftar", { p_status: "menunggu" }),
    supabase.rpc("admin_resep_daftar", { p_status: "disetujui" }),
    supabase.rpc("admin_resep_daftar", { p_status: "ditolak" }),
  ]);

  const hasError = Boolean(
    resMenunggu.error || resDisetujui.error || resDitolak.error
  );

  const mapRows = (rows: unknown): AdminResepItem[] =>
    Array.isArray(rows) ? (rows as AdminResepItem[]).slice(0, 200) : [];

  const menunggu = mapRows(resMenunggu.data);
  const disetujui = mapRows(resDisetujui.data);
  const ditolak = mapRows(resDitolak.data);

  const counts: Record<ResepStatus, number> = {
    menunggu: menunggu.length,
    disetujui: disetujui.length,
    ditolak: ditolak.length,
  };

  const items =
    activeStatus === "disetujui"
      ? disetujui
      : activeStatus === "ditolak"
      ? ditolak
      : menunggu;

  return (
    <AdminRecipesHub
      liveItems={items}
      liveStatus={activeStatus}
      liveCounts={counts}
      liveError={
        hasError ? "Data admin belum bisa dimuat. Coba muat ulang." : null
      }
      hasLiveDatabase={true}
    />
  );
}
