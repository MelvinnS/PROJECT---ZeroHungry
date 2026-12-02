import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import { ResepForm } from "@/components/resep/ResepForm";
import type { ResepPenggunaRecord } from "@/lib/resep-schema";

export const metadata: Metadata = {
  title: "Ubah Resep | Dari Sisa Jadi Nilai",
  description: "Perbarui detail resep dan kirim ulang untuk ditinjau admin.",
};

interface EditResepPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditResepPage({ params }: EditResepPageProps) {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/resep");
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("resep_pengguna")
    .select(
      "id, user_id, slug, nama, bahan_sumber, kategori, deskripsi, durasi_menit, kesulitan, porsi, bahan, langkah, foto_url, status, catatan_admin, created_at, disetujui_at"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    notFound();
  }

  const resep = data as ResepPenggunaRecord;

  if (resep.status === "disetujui") {
    return (
      <div className="flex flex-col gap-6 pb-16 w-full max-w-3xl mx-auto animate-fade-in">
        <Link
          href="/dashboard/resep"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#133E2B] hover:text-[#0F4D2E] min-h-[44px] self-start"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke Resep Saya</span>
        </Link>
        <div className="bg-white rounded-[28px] border border-black/[0.08] p-8 text-center shadow-sm">
          <h1 className="text-xl font-extrabold text-[#111111] mb-2">
            Resep yang sudah disetujui tidak bisa diubah.
          </h1>
          <p className="text-sm text-muted mb-6">
            Resep ini sudah tampil di katalog publik.
          </p>
          <Link
            href="/dashboard/resep"
            className="inline-flex items-center justify-center bg-[#133E2B] text-white font-bold px-6 py-3 rounded-full text-sm min-h-[44px]"
          >
            Kembali ke Resep Saya
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-4xl mx-auto animate-fade-in">
      <div>
        <Link
          href="/dashboard/resep"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#133E2B] hover:text-[#0F4D2E] transition-colors min-h-[44px] mb-2"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke Resep Saya</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
          Ubah Resep
        </h1>
        <p className="text-sm text-muted mt-1">
          Perbarui resep lalu kirim ulang untuk ditinjau admin.
        </p>
      </div>

      <ResepForm mode="ubah" userId={user.id} initialData={resep} />
    </div>
  );
}
