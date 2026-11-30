import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";

interface OlahanItem {
  slug: string;
  nama: string;
  durasi: string;
  gambar: string;
  alt: string;
}

const CONTOH_OLAHAN: OlahanItem[] = [
  {
    slug: "keripik-kulit-pisang-krispi",
    nama: "Keripik Kulit Pisang Krispi",
    durasi: "35 menit",
    gambar: "/images/olahan-keripik-kulit-pisang.jpg",
    alt: "Keripik renyah dari kulit pisang berbumbu gurih di atas mangkuk kayu",
  },
  {
    slug: "tepung-singkong-serbaguna",
    nama: "Tepung Singkong Serbaguna",
    durasi: "2 hari",
    gambar: "/images/olahan-tepung-singkong.jpg",
    alt: "Tepung singkong mocaf buatan sendiri dalam toples kaca kedap udara",
  },
  {
    slug: "nugget-batang-bayam-tempe",
    nama: "Nugget Batang Bayam & Tempe",
    durasi: "40 menit",
    gambar: "/images/olahan-nugget-bayam-tempe.jpg",
    alt: "Nugget tempe dan batang bayam goreng keemasan dengan saus cocolan",
  },
];

export const ContohOlahan: React.FC = () => {
  return (
    <section className="py-12 md:py-[72px] border-b border-black/[0.06]">
      {/* Header Baris Judul & Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8 md:mb-10 text-left">
        <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-[-0.02em] lg:tracking-[-0.95px] text-ink">
          Contoh Olahan
        </h2>
        <Link
          href="/katalog"
          className="inline-flex items-center text-[15px] sm:text-[16px] font-semibold text-primary hover:text-[#15542d] transition-colors group min-h-[44px] py-1"
        >
          <span>Lihat semua olahan</span>
          <span className="ml-1.5 transition-transform duration-200 group-hover:translate-x-1">
            &rarr;
          </span>
        </Link>
      </div>

      {/* Grid 3 Kartu Olahan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
        {CONTOH_OLAHAN.map((item, idx) => (
          <Reveal key={item.slug} delayMs={idx * 80}>
            <Link
              href={`/katalog/${item.slug}`}
              className="group flex flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-[24px] transition-transform duration-200 motion-safe:hover:-translate-y-1"
            >
              {/* Foto Tinggi 256px dengan Rounded 24px */}
              <div className="relative w-full h-[220px] sm:h-[240px] lg:h-[256px] rounded-[24px] overflow-hidden bg-surface">
                <Image
                  src={item.gambar}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 376px"
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
              </div>

              {/* Nama & Durasi */}
              <h3 className="font-bold text-[20px] text-ink mt-4 mb-1 group-hover:text-primary transition-colors leading-snug">
                {item.nama}
              </h3>
              <p className="text-muted text-[15px] font-medium">
                Durasi: {item.durasi}
              </p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
};
