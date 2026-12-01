import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Utensils,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { getOlahanBySlug, type Olahan } from "@/lib/katalog-data";
import { getResepKomunitas } from "@/lib/resep-publik";
import { FoodImage } from "@/components/ui/FoodImage";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function findOlahan(slug: string): Promise<Olahan | null> {
  const bawaan = getOlahanBySlug(slug);
  if (bawaan) {
    return { ...bawaan, sumber: "bawaan" };
  }
  const komunitas = await getResepKomunitas({ slug });
  return komunitas[0] ?? null;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const olahan = await findOlahan(slug);

  if (!olahan) {
    return {
      title: "Olahan Tidak Ditemukan | Dari Sisa Jadi Nilai",
      description: "Resep olahan yang dicari tidak ditemukan.",
    };
  }

  return {
    title: `${olahan.nama} | Dari Sisa Jadi Nilai`,
    description: olahan.deskripsi,
  };
}

export default async function OlahanDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const olahan = await findOlahan(slug);

  if (!olahan) {
    notFound();
  }

  const badgeVariant = olahan.kesulitan === "Sedang" ? "warning" : "success";
  const isKomunitas = olahan.sumber === "komunitas" && Boolean(olahan.pembuat);
  const analisisHref =
    olahan.kategori === "lainnya"
      ? "/coba-cepat"
      : `/coba-cepat?bahan=${encodeURIComponent(olahan.kategori)}`;

  return (
    <article className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Tombol Kembali ke Katalog */}
      <div className="mb-6">
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-2 py-1 -ml-2 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>

      {/* Gambar Utama */}
      <div className="relative aspect-[16/9] sm:aspect-[2/1] lg:aspect-[21/9] w-full rounded-[28px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.04)] mb-8 bg-muted-bg">
        <FoodImage
          src={olahan.gambar}
          alt={olahan.nama}
          priority
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover"
        />
      </div>

      {/* Header Info */}
      <header className="mb-10">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge variant="primary" className="text-xs uppercase tracking-wider">
            {olahan.kategori}
          </Badge>
          <Badge variant={badgeVariant} className="text-xs">
            {olahan.kesulitan}
          </Badge>
          {isKomunitas && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#E8F5EC] text-[#133E2B]">
              Komunitas
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-ink tracking-tight mb-3">
          {olahan.nama}
        </h1>

        {/* Kartu Dibuat Oleh (khusus resep komunitas) */}
        {isKomunitas && olahan.pembuat && (
          <div className="my-5 rounded-[22px] border border-black/[0.08] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#133E2B] text-white font-black text-base flex items-center justify-center shrink-0">
                {(olahan.pembuat.nama[0] || "P").toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
                  Dibuat oleh
                </span>
                <div className="font-bold text-sm sm:text-base text-ink truncate">
                  {olahan.pembuat.nama}
                </div>
                {(olahan.pembuat.tipe || olahan.pembuat.usaha) && (
                  <p className="text-xs text-muted truncate">
                    {[olahan.pembuat.tipe, olahan.pembuat.usaha]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            </div>
            <Link
              href={`/profil/${olahan.pembuat.id}`}
              aria-label={`Lihat profil ${olahan.pembuat.nama}`}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full border border-[#133E2B] text-[#133E2B] text-xs sm:text-sm font-bold hover:bg-[#E8F5EC] transition-colors shrink-0"
            >
              Lihat Profil
            </Link>
          </div>
        )}

        <p className="text-muted text-base sm:text-lg leading-relaxed max-w-3xl mb-6">
          {olahan.deskripsi}
        </p>

        {/* Highlight Pills */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-black/[0.06] text-xs sm:text-sm font-medium text-ink shadow-xs">
            <Clock className="w-4 h-4 text-primary stroke-[2]" />
            <span>Waktu: {olahan.durasiLabel}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-black/[0.06] text-xs sm:text-sm font-medium text-ink shadow-xs">
            <Utensils className="w-4 h-4 text-primary stroke-[2]" />
            <span>Porsi: {olahan.porsi} Porsi</span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-black/[0.06] text-xs sm:text-sm font-medium text-ink shadow-xs">
            <Sparkles className="w-4 h-4 text-primary stroke-[2]" />
            <span>Bahan Utama: {olahan.bahanSumber}</span>
          </div>
        </div>
      </header>

      {/* Konten 2 Kolom: Bahan & Langkah */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Kolom Kiri: Daftar Bahan */}
        <section className="lg:col-span-5" aria-labelledby="heading-bahan">
          <Card className="h-full border border-black/[0.06] shadow-sm">
            <h2
              id="heading-bahan"
              className="text-lg sm:text-xl font-bold text-ink mb-5 flex items-center gap-2"
            >
              <span>Bahan yang Dibutuhkan</span>
            </h2>
            <ul className="space-y-3">
              {olahan.bahan.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm sm:text-base text-ink/90 leading-relaxed"
                >
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        {/* Kolom Kanan: Langkah Pembuatan */}
        <section className="lg:col-span-7" aria-labelledby="heading-langkah">
          <Card className="h-full border border-black/[0.06] shadow-sm">
            <h2
              id="heading-langkah"
              className="text-lg sm:text-xl font-bold text-ink mb-5"
            >
              Langkah Pembuatan
            </h2>
            <ol className="space-y-5">
              {olahan.langkah.map((step, idx) => (
                <li key={idx} className="flex items-start gap-4">
                  <span className="w-8 h-8 rounded-full bg-primary-soft text-primary font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-sm sm:text-base text-ink/90 leading-relaxed pt-1">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </section>
      </div>

      {/* Catatan Resep Komunitas */}
      {isKomunitas && (
        <div className="mb-8 rounded-2xl bg-surface border border-black/[0.06] px-5 py-3.5 text-xs sm:text-sm text-muted">
          Resep ini dibuat pengguna dan sudah ditinjau admin. Pastikan bahan
          layak dan masakan matang sempurna.
        </div>
      )}

      {/* Bottom CTA */}
      <div className="flex justify-center pt-2">
        <Button
          variant="primary"
          size="lg"
          href={analisisHref}
          className="inline-flex items-center gap-2 px-8 font-bold shadow-sm hover:shadow"
        >
          <span>Coba Analisis Bahanmu</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </article>
  );
}
