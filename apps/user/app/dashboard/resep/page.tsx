import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import { ResepSayaClient } from "@/components/resep/ResepSayaClient";
import type { ResepPenggunaRecord } from "@/lib/resep-schema";

export const metadata: Metadata = {
  title: "Resep Saya | Dari Sisa Jadi Nilai",
  description: "Daftar resep olahan bahan sisa yang kamu bagikan.",
};

interface ResepSayaPageProps {
  searchParams?: Promise<{
    kirim?: string;
  }>;
}

export default async function ResepSayaPage({
  searchParams,
}: ResepSayaPageProps) {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/resep");
  }

  const [resolvedParams, supabase] = await Promise.all([
    searchParams ? searchParams : Promise.resolve({} as { kirim?: string }),
    createClient(),
  ]);

  const { data } = await supabase
    .from("resep_pengguna")
    .select(
      "id, user_id, slug, nama, bahan_sumber, kategori, deskripsi, durasi_menit, kesulitan, porsi, bahan, langkah, foto_url, status, catatan_admin, created_at, disetujui_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const items: ResepPenggunaRecord[] = Array.isArray(data)
    ? (data as ResepPenggunaRecord[])
    : [];

  return (
    <ResepSayaClient
      initialItems={items}
      kirimOk={resolvedParams?.kirim === "ok"}
    />
  );
}
