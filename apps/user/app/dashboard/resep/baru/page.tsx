import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getCurrentUserProfile } from "@/server/services/auth";
import { ResepForm } from "@/components/resep/ResepForm";

export const metadata: Metadata = {
  title: "Bagikan Resepmu | Dari Sisa Jadi Nilai",
  description: "Kirim resep olahan bahan sisa untuk ditinjau dan tampil di katalog.",
};

export default async function ResepBaruPage() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/resep/baru");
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
          Bagikan Resepmu
        </h1>
        <p className="text-sm text-muted mt-1">
          Bagikan ide olahan bahan sisa dapurmu agar bermanfaat bagi lebih banyak orang.
        </p>
      </div>

      <ResepForm mode="baru" userId={user.id} />
    </div>
  );
}
