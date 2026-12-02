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
import {
  getResepKomunitas,
  getProfilStatistikServer,
} from "@/lib/resep-publik";
import { getCurrentUserProfile } from "@/server/services/auth";
import { FoodImage } from "@/components/ui/FoodImage";
import { AksiResep } from "@/components/katalog/AksiResep";
import { FollowButton } from "@/components/katalog/FollowButton";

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

  const isKomunitas = olahan.sumber === "komunitas";

  return {
    title: `${olahan.nama} | Dari Sisa Jadi Nilai`,
    description: olahan.deskripsi,
    ...(isKomunitas
      ? {
          openGraph: {
            title: olahan.nama,
            description: olahan.deskripsi,
            ...(olahan.gambar ? { images: [olahan.gambar] } : {}),
          },
        }
      : {}),
  };
}

export default async function OlahanDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [olahan, currentUser] = await Promise.all([
    findOlahan(slug),
    getCurrentUserProfile(),
  ]);

  if (!olahan) {
    notFound();
  }

  const isKomunitas = olahan.sumber === "komunitas" && Boolean(olahan.pembuat);
  const profilStat =
    isKomunitas && olahan.pembuat
      ? await getProfilStatistikServer(olahan.pembuat.id)
      : null;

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
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B6B6B] hover:text-[#0F4D2E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4D2E] rounded-lg px-2 py-1 -ml-2 min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>

      {/* Gambar Utama */}
      <div className="relative aspect-[16/9] sm:aspect-[2/1] lg:aspect-[21/9] w-full rounded-[28px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.04)] mb-8 bg-[#F6F7F6]">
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
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#0F4D2E] text-white">
            {olahan.kategori}
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border border-[#0F4D2E] bg-white text-[#0F4D2E]">
            {olahan.kesulitan}
          </span>
          {isKomunitas && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border border-[#0F4D2E] bg-white text-[#0F4D2E]">
              Komunitas
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111111] tracking-tight mb-3">
          {olahan.nama}
        </h1>

        {/* Kartu Dibuat Oleh (khusus resep komunitas) */}
        {isKomunitas && olahan.pembuat && (
          <div className="my-5 rounded-[22px] border border-black/[0.08] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#0F4D2E] text-white font-black text-base flex items-center justify-center shrink-0">
                {(olahan.pembuat.nama[0] || "P").toUpperCase()}
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6B6B] block">
                  Dibuat oleh
                </span>
                <div className="font-bold text-sm sm:text-base text-[#111111] truncate">
                  {olahan.pembuat.nama}
                </div>
                {(olahan.pembuat.tipe || olahan.pembuat.usaha) && (
                  <p className="text-xs text-[#6B6B6B] truncate">
                    {[olahan.pembuat.tipe, olahan.pembuat.usaha]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {profilStat && (
                  <p className="text-xs text-[#6B6B6B] mt-0.5">
                    {profilStat.jumlah_pengikut} pengikut &middot;{" "}
                    {profilStat.jumlah_like} suka
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {profilStat && (
                <FollowButton
                  userId={olahan.pembuat.id}
                  currentUserId={currentUser?.id ?? null}
                  awalMengikuti={profilStat.aku_mengikuti}
                  awalJumlah={profilStat.jumlah_pengikut}
                />
              )}
              <Link
                href={`/profil/${olahan.pembuat.id}`}
                aria-label={`Lihat profil ${olahan.pembuat.nama}`}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full border border-[#0F4D2E] text-[#0F4D2E] text-xs sm:text-sm font-bold hover:bg-[#F6F7F6] transition-colors shrink-0"
              >
                Lihat Profil
              </Link>
            </div>
          </div>
        )}

        <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed max-w-3xl mb-6">
          {olahan.deskripsi}
        </p>

        {/* Highlight Pills */}
        <div className="flex flex-wrap items-center gap-3 pt-2 mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#0F4D2E] text-xs sm:text-sm font-semibold text-[#0F4D2E]">
            <Clock className="w-4 h-4 text-[#0F4D2E] stroke-[2]" />
            <span>Waktu: {olahan.durasiLabel}</span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#0F4D2E] text-xs sm:text-sm font-semibold text-[#0F4D2E]">
            <Utensils className="w-4 h-4 text-[#0F4D2E] stroke-[2]" />
            <span>Porsi: {olahan.porsi} Porsi</span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#0F4D2E] text-xs sm:text-sm font-semibold text-[#0F4D2E]">
            <Sparkles className="w-4 h-4 text-[#0F4D2E] stroke-[2]" />
            <span>Bahan Utama: {olahan.bahanSumber}</span>
          </div>
        </div>

        {/* Tombol Suka, Simpan, Bagikan */}
        <AksiResep
          resepId={isKomunitas ? (olahan.id ?? null) : null}
          judul={olahan.nama}
          pembuatId={isKomunitas && olahan.pembuat ? olahan.pembuat.id : null}
          currentUserId={currentUser?.id ?? null}
        />
      </header>

      {/* Konten 2 Kolom: Bahan & Langkah */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Kolom Kiri: Daftar Bahan */}
        <section className="lg:col-span-5" aria-labelledby="heading-bahan">
          <div className="h-full rounded-[24px] bg-[#F6F7F6] border border-black/[0.06] p-6 sm:p-7">
            <h2
              id="heading-bahan"
              className="text-lg sm:text-xl font-bold text-[#111111] mb-5 flex items-center gap-2"
            >
              <span>Bahan yang Dibutuhkan</span>
            </h2>
            <ul className="space-y-3">
              {olahan.bahan.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm sm:text-base text-[#111111] leading-relaxed"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#0F4D2E] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Kolom Kanan: Langkah Pembuatan */}
        <section className="lg:col-span-7" aria-labelledby="heading-langkah">
          <div className="h-full rounded-[24px] bg-[#F6F7F6] border border-black/[0.06] p-6 sm:p-7">
            <h2
              id="heading-langkah"
              className="text-lg sm:text-xl font-bold text-[#111111] mb-5"
            >
              Langkah Pembuatan
            </h2>
            <ol className="space-y-5">
              {olahan.langkah.map((step, idx) => (
                <li key={idx} className="flex items-start gap-4">
                  <span className="w-8 h-8 rounded-full bg-[#0F4D2E] text-white font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <p className="text-sm sm:text-base text-[#111111] leading-relaxed pt-1">
                    {step}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      {/* Catatan Resep Komunitas */}
      {isKomunitas && (
        <div className="mb-8 rounded-2xl bg-[#F6F7F6] border border-black/[0.06] px-5 py-3.5 text-xs sm:text-sm text-[#6B6B6B]">
          Resep ini dibuat pengguna dan sudah ditinjau admin. Pastikan bahan
          layak dan masakan matang sempurna.
        </div>
      )}

      {/* Bottom CTA */}
      <div className="flex justify-center pt-2">
        <Link
          href={analisisHref}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1B6B3A] hover:bg-[#0F4D2E] text-white px-8 py-3.5 text-base font-bold min-h-[48px] transition-colors"
        >
          <span>Coba Analisis Bahanmu</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
