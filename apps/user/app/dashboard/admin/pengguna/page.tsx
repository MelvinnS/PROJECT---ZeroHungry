import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserProfile } from "@/server/services/auth";
import { getAdminPengguna } from "@/server/services/admin";
import { AdminPenggunaClient } from "@/components/features/admin/AdminPenggunaClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Pengguna | Dari Sisa Jadi Nilai",
  description: "Daftar pengguna terdaftar di platform.",
};

export default async function AdminPenggunaPage() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/admin/pengguna");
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
            Kamu tidak memiliki izin untuk mengakses daftar pengguna.
          </p>
        </div>
      </div>
    );
  }

  const { data, error } = await getAdminPengguna();

  return <AdminPenggunaClient items={data} loadError={error} />;
}
