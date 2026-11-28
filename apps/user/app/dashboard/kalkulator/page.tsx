import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { KalkulatorClient } from "@/components/features/kalkulator/KalkulatorClient";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Store, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Kalkulator Mentah vs Olahan | Dari Sisa Jadi Nilai",
  description:
    "Bandingkan untung jual mentah langsung vs mengolahnya dulu untuk pelaku usaha pangan.",
};

interface KalkulatorPageProps {
  searchParams: Promise<{
    nama?: string;
    kg?: string;
    biaya?: string;
  }>;
}

export default async function KalkulatorPage({
  searchParams,
}: KalkulatorPageProps) {
  const [user, resolvedParams] = await Promise.all([
    getCurrentUserProfile(),
    searchParams,
  ]);

  if (!user) {
    redirect("/masuk?next=/dashboard/kalkulator");
  }

  // Hanya role "usaha" dan "admin" yang dapat mengakses kalkulator ini
  if (user.role !== "usaha" && user.role !== "admin") {
    return (
      <div className="py-12 md:py-16 max-w-lg mx-auto px-4">
        <Card className="p-8 text-center border border-black/[0.06] shadow-card">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center mb-4">
            <Store className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-ink mb-2">
            Kalkulator ini untuk Pelaku Usaha.
          </h1>
          <p className="text-sm text-muted mb-6 leading-relaxed">
            Fitur perbandingan keuntungan mentah vs olahan dirancang khusus
            untuk UMKM dan produsen pangan. Akun rumah tangga tidak memiliki
            akses ke fitur ini.
          </p>
          <Button
            variant="primary"
            size="md"
            href="/dashboard"
            className="inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </Button>
        </Card>
      </div>
    );
  }

  // Sanitasi searchParams
  let initialNama = "";
  let initialJumlahKg = "";
  let initialBiayaOlahPerKg = "";

  if (resolvedParams?.nama && typeof resolvedParams.nama === "string") {
    initialNama = resolvedParams.nama.trim().slice(0, 80);
  }
  if (resolvedParams?.kg) {
    const parsedKg = parseFloat(String(resolvedParams.kg));
    if (!isNaN(parsedKg) && parsedKg > 0) {
      initialJumlahKg = String(parsedKg);
    }
  }
  if (resolvedParams?.biaya) {
    const parsedBiaya = parseInt(
      String(resolvedParams.biaya).replace(/\D/g, ""),
      10
    );
    if (!isNaN(parsedBiaya) && parsedBiaya > 0) {
      initialBiayaOlahPerKg = parsedBiaya.toLocaleString("id-ID");
    }
  }

  const hasPrefill = Boolean(
    initialNama || initialJumlahKg || initialBiayaOlahPerKg
  );

  return (
    <KalkulatorClient
      initialValues={
        hasPrefill
          ? {
              namaBahan: initialNama,
              jumlahKg: initialJumlahKg,
              biayaOlahPerKg: initialBiayaOlahPerKg,
            }
          : undefined
      }
      hasPrefill={hasPrefill}
    />
  );
}
