import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { getAdminPengguna } from "@/server/services/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminUsersHub } from "@/components/admin/features/users/AdminUsersHub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manajemen Pengguna · Sirkula",
  description: "Manajemen akun pengguna, verifikasi mitra, dan peran di Sirkula.",
};

export default async function AdminPenggunaPage() {
  const isDemoAllowed =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (isDemoAllowed) {
    return (
      <AdminUsersHub
        liveItems={[]}
        liveError={null}
        hasLiveDatabase={false}
      />
    );
  }

  if (!isSupabaseConfigured()) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fpengguna");
  }

  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fpengguna");
  }
  if (user.role !== "admin") {
    redirect("/dashboard/admin/403");
  }

  const { data, error } = await getAdminPengguna();

  return (
    <AdminUsersHub
      liveItems={data}
      liveError={error}
      hasLiveDatabase={true}
    />
  );
}
