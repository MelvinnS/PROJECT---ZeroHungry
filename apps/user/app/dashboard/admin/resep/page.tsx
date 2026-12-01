import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import {
  AdminResepClient,
  type AdminResepItem,
} from "@/components/resep/AdminResepClient";
import { RESEP_STATUS, type ResepStatus } from "@/lib/resep-schema";

export const metadata: Metadata = {
  title: "Moderasi Resep | Sirkula",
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
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/admin/resep");
  }

  if (user.role !== "admin") {
    return (
      <div className="w-full max-w-2xl mx-auto py-8 animate-fade-in">
        <div className="bg-white rounded-[28px] border border-black/[0.08] p-8 sm:p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#111111] text-white flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-[#111111] mb-2">
            Halaman ini khusus Admin.
          </h1>
          <p className="text-sm text-muted">
            Kamu tidak memiliki izin untuk mengakses halaman moderasi resep.
          </p>
        </div>
      </div>
    );
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const rawStatus = resolvedParams?.status;
  const activeStatus: ResepStatus = RESEP_STATUS.includes(
    rawStatus as ResepStatus
  )
    ? (rawStatus as ResepStatus)
    : "menunggu";

  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_resep_daftar", {
    p_status: activeStatus,
  });

  const items: AdminResepItem[] = Array.isArray(data)
    ? (data as AdminResepItem[])
    : [];

  return <AdminResepClient items={items} activeStatus={activeStatus} />;
}
