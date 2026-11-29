import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export const Hero: React.FC = () => {
  return (
    <section className="py-12 md:py-[72px] border-b border-black/[0.06] animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Kolom Kiri: Teks & Aksi */}
        <div className="lg:col-span-6 flex flex-col justify-center text-left">
          <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-[-0.025em] lg:tracking-[-1.45px] leading-[1.12] lg:leading-[65px] mb-6">
            <span className="block text-ink lg:whitespace-nowrap">Tidak ada yang sisa.</span>
            <span className="block text-primary lg:whitespace-nowrap">Semua punya nilai.</span>
          </h1>

          <p className="text-muted text-[17px] sm:text-[19px] lg:text-[21px] leading-[1.55] max-w-[512px] mb-9">
            Ubah bahan sisa jadi makanan bernilai, aman dan mudah.
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7">
            <Button
              variant="primary"
              size="lg"
              href="/coba-cepat"
              className="w-full sm:w-auto !px-8 !py-4 !text-[16px] !font-bold shadow-[0_10px_25px_-5px_rgba(27,107,58,0.3)] hover:shadow-[0_14px_28px_-5px_rgba(27,107,58,0.38)]"
            >
              Coba Sekarang
            </Button>
            <Link
              href="/katalog"
              className="inline-flex items-center justify-center text-[15px] sm:text-[16px] font-semibold text-ink hover:text-primary transition-colors min-h-[44px] py-2 text-center"
            >
              Lihat Olahan <span className="ml-1.5 font-sans">&rarr;</span>
            </Link>
          </div>
        </div>

        {/* Kolom Kanan: Foto Makanan Utama */}
        <div className="lg:col-span-6 w-full">
          <div className="relative w-full max-w-[540px] lg:ml-auto h-[260px] sm:h-[340px] lg:h-[440px] rounded-[28px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.08)]">
            <Image
              src="/images/hero-makanan-lokal.jpg"
              alt="Mangkuk keramik berisi olahan tempe goreng, tahu, tumis kangkung, nasi merah, dan sate di atas meja kayu dengan cahaya alami"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 540px"
              className="object-cover transition-transform duration-500 motion-safe:hover:scale-[1.03]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
