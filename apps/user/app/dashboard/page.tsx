import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { getRingkasan, getRiwayat } from "@/server/services/riwayat";
import { DashboardView } from "@/components/features/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard | Dari Sisa Jadi Nilai",
  description:
    "Pantau analitik penyelamatan pangan, skor dampak, dan riwayat analisis dapurmu.",
};

interface DashboardPageProps {
  searchParams?: Promise<{
    tab?: string;
    mode?: string;
  }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await getCurrentUserProfile();

  if (!user) {
    redirect("/masuk?next=/dashboard");
  }

  if (user.role === "admin") {
    redirect("/dashboard/admin");
  }

  const [resolvedParams, ringkasan, riwayat] = await Promise.all([
    searchParams ? searchParams : Promise.resolve({} as { tab?: string; mode?: string }),
    getRingkasan(),
    getRiwayat({ limit: 20 }),
  ]);

  return (
    <DashboardView
      profil={user}
      ringkasan={ringkasan}
      riwayat={riwayat}
      initialTab={resolvedParams?.tab}
      initialMode={resolvedParams?.mode}
    />
  );
}
