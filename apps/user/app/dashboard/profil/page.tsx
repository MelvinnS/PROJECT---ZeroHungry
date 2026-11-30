import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { getRingkasan, getRiwayat } from "@/server/services/riwayat";
import { ProfilClient } from "@/components/features/dashboard/ProfilClient";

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

  const [ringkasan, riwayat] = await Promise.all([
    getRingkasan(),
    getRiwayat({ limit: 6 }),
  ]);

  return (
    <ProfilClient
      profil={user}
      ringkasan={ringkasan}
      riwayat={riwayat}
    />
  );
}
