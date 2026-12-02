import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ArrowLeft, Calendar } from "lucide-react";
import {
  getProfilPublik,
  getResepKomunitas,
  getProfilStatistikServer,
} from "@/lib/resep-publik";
import { getCurrentUserProfile } from "@/server/services/auth";
import { OlahanCard } from "@/components/features/katalog/OlahanCard";
import { FollowButton } from "@/components/katalog/FollowButton";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

const UuidSchema = z.string().uuid();

function formatBulanTahun(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  if (!UuidSchema.safeParse(id).success) {
    return {
      title: "Profil Tidak Ditemukan | Dari Sisa Jadi Nilai",
    };
  }
  const profil = await getProfilPublik(id);
  if (!profil) {
    return {
      title: "Profil Tidak Ditemukan | Dari Sisa Jadi Nilai",
    };
  }

  return {
    title: `${profil.nama} | Dari Sisa Jadi Nilai`,
    description: `Profil komunitas dan resep olahan dari ${profil.nama}.`,
  };
}

export default async function ProfilPublikPage({ params }: PageProps) {
  const { id } = await params;
  if (!UuidSchema.safeParse(id).success) {
    notFound();
  }

  const profil = await getProfilPublik(id);
  if (!profil) {
    notFound();
  }

  const [resepList, profilStat, currentUser] = await Promise.all([
    getResepKomunitas({ userId: id }),
    getProfilStatistikServer(id),
    getCurrentUserProfile(),
  ]);

  const initial = (profil.nama.trim()[0] || "P").toUpperCase();
  const namaDepan = profil.nama.trim().split(/\s+/)[0] || "Pengguna";

  const isUsaha = profil.role === "usaha";
  const subtitle =
    isUsaha && (profil.tipe_usaha || profil.nama_usaha)
      ? [profil.tipe_usaha, profil.nama_usaha].filter(Boolean).join(" · ")
      : isUsaha
      ? "Mitra Usaha Pangan"
      : "Anggota Komunitas";

  const bergabungText = formatBulanTahun(profil.created_at);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 flex flex-col gap-8">
      {/* Kembali */}
      <div>
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-[#0F4D2E] transition-colors min-h-[44px] px-2 py-1 -ml-2 rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog</span>
        </Link>
      </div>

      {/* Header Hijau Tua */}
      <div className="flex flex-col">
        <div className="relative rounded-[32px] sm:rounded-[36px] bg-[#0F4D2E] overflow-hidden shadow-sm pt-8 pb-20 sm:pb-24 px-6 text-white text-center">
          <div
            className="absolute -top-12 -right-12 w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-[#1B6B3A]/60 pointer-events-none"
            aria-hidden="true"
          />
          <div className="relative z-10 flex flex-col items-center">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/75 mb-2">
              Profil Komunitas
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Dari Sisa Jadi Nilai
            </h1>
          </div>
        </div>

        {/* Kartu Profil Putih Overlapping */}
        <div className="relative -mt-16 sm:-mt-20 mx-3 sm:mx-8 z-20">
          <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 border border-black/[0.06] shadow-md flex flex-col items-center text-center">
            <div className="-mt-16 sm:-mt-20 mb-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#0F4D2E] text-white flex items-center justify-center font-black text-3xl sm:text-4xl ring-4 ring-white shadow-xl">
                {initial}
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#111111] tracking-tight">
              {profil.nama}
            </h2>
            <p className="text-xs sm:text-sm text-muted font-medium mt-1">
              {subtitle}
            </p>

            {bergabungText && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#0F4D2E] bg-white text-[#0F4D2E] text-xs font-bold">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Bergabung {bergabungText}</span>
              </div>
            )}

            {/* Tombol Ikuti */}
            <div className="mt-4">
              <FollowButton
                userId={id}
                currentUserId={currentUser?.id ?? null}
                awalMengikuti={profilStat.aku_mengikuti}
                awalJumlah={profilStat.jumlah_pengikut}
              />
            </div>

            {/* Statistik Nyata */}
            <div className="w-full mt-6 pt-5 border-t border-black/[0.06] grid grid-cols-3 gap-2 sm:gap-4 divide-x divide-black/[0.06]">
              <div className="flex flex-col items-center px-1">
                <span className="text-base sm:text-xl font-black text-[#0F4D2E] tabular-nums">
                  {profil.jumlah_resep}
                </span>
                <span className="text-xs text-muted font-medium mt-0.5">
                  resep
                </span>
              </div>
              <div className="flex flex-col items-center px-1">
                <span className="text-base sm:text-xl font-black text-[#0F4D2E] tabular-nums">
                  {profilStat.jumlah_like}
                </span>
                <span className="text-xs text-muted font-medium mt-0.5">
                  suka diterima
                </span>
              </div>
              <div className="flex flex-col items-center px-1">
                <span className="text-base sm:text-xl font-black text-[#0F4D2E] tabular-nums">
                  {profilStat.jumlah_pengikut}
                </span>
                <span className="text-xs text-muted font-medium mt-0.5">
                  pengikut
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bagian Resep dari Pembuat */}
      <section
        aria-labelledby="heading-resep-pembuat"
        className="flex flex-col gap-5"
      >
        <h2
          id="heading-resep-pembuat"
          className="text-xl sm:text-2xl font-extrabold text-[#111111] tracking-tight"
        >
          Resep dari {namaDepan}
        </h2>

        {resepList.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-black/[0.06] p-8 text-center text-sm text-muted shadow-xs">
            Belum ada resep yang dibagikan.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {resepList.map((item) => (
              <OlahanCard key={item.slug} olahan={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
