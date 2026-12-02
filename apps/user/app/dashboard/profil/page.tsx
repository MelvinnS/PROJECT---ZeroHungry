import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { getRingkasan, getRiwayat } from "@/server/services/riwayat";
import { createClient } from "@/server/supabase/server";
import { getProfilStatistikServer } from "@/lib/resep-publik";
import { ProfilClient } from "@/components/features/dashboard/ProfilClient";
import type { ResepPenggunaRecord } from "@/lib/resep-schema";

export const metadata: Metadata = {
  title: "Profil Saya | Dari Sisa Jadi Nilai",
  description:
    "Kelola data profil, preferensi dapur, dan pantau pencapaian dampak penyelamatan pangan.",
};

export default async function ProfilPage() {
  const user = await getCurrentUserProfile();

  if (!user) {
    redirect("/masuk?next=/dashboard/profil");
  }

  const [ringkasan, riwayat, supabase, profilStat] = await Promise.all([
    getRingkasan(),
    getRiwayat({ limit: 6 }),
    createClient(),
    getProfilStatistikServer(user.id),
  ]);

  const { data: resepData } = await supabase
    .from("resep_pengguna")
    .select(
      "id, user_id, slug, nama, bahan_sumber, kategori, deskripsi, durasi_menit, kesulitan, porsi, bahan, langkah, foto_url, status, catatan_admin, created_at, disetujui_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const resepSaya: ResepPenggunaRecord[] = Array.isArray(resepData)
    ? (resepData as ResepPenggunaRecord[])
    : [];

  return (
    <ProfilClient
      profil={user}
      ringkasan={ringkasan}
      riwayat={riwayat}
      resepSaya={resepSaya}
      profilStat={profilStat}
    />
  );
}
