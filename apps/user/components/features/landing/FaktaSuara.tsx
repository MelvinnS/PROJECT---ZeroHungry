"use client";

import React, { useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Reveal } from "./Reveal";

const KARTU = [
  {
    jenis: "Fakta",
    sumber: "FAO, 2019",
    isi: "Sekitar sepertiga dari seluruh makanan yang diproduksi untuk konsumsi manusia di dunia — kira-kira 1,3 miliar ton per tahun — hilang atau terbuang. Kerugian ini terjadi sepanjang rantai pasokan, mulai dari lahan pertanian hingga meja makan.",
    label: null,
    avatar: "🌾",
  },
  {
    jenis: "Contoh Skenario",
    sumber: null,
    isi: "Pisang kepok yang terlalu matang sudah tidak menarik dimakan langsung, tapi masih aman dan manis. Daripada dibuang, bisa diolah jadi pisang goreng madu atau bolu kukus — hemat bahan, hasilnya lezat.",
    label: "Contoh skenario · Bu Sari, ibu rumah tangga",
    avatar: "👩‍🍳",
  },
  {
    jenis: "Contoh Skenario",
    sumber: null,
    isi: "Singkong sisa panen yang tidak habis terjual nilainya bisa naik berlipat jika diolah menjadi tepung singkong atau keripik. Dengan alat sederhana, petani bisa mendapat margin lebih tinggi dari produk olahan.",
    label: "Contoh skenario · Pak Joko, petani singkong",
    avatar: "🧑‍🌾",
  },
] as const;

export const FaktaSuara: React.FC = () => {
  const [current, setCurrent] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollTo = (i: number) => {
    setCurrent(i);
    const list = listRef.current;
    if (!list) return;
    const child = list.children[i] as HTMLElement;
    if (child) {
      list.scrollTo({ left: child.offsetLeft - list.offsetLeft, behavior: "smooth" });
    }
  };

  const prev = () => scrollTo(Math.max(0, current - 1));
  const next = () => scrollTo(Math.min(KARTU.length - 1, current + 1));

  return (
    <section aria-label="Suara dari dapur dan data" className="py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {/* Header + panah */}
        <div className="flex items-end justify-between gap-4 mb-10">
          <Reveal>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#1B6B3A] mb-3">
                Referensi & Skenario
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111111] tracking-tight leading-tight">
                Suara dari Dapur dan Data.
              </h2>
            </div>
          </Reveal>
          {/* Panah carousel (mobile) */}
          <div className="flex gap-2 md:hidden shrink-0">
            <button
              onClick={prev}
              disabled={current === 0}
              aria-label="Kartu sebelumnya"
              className="w-10 h-10 rounded-full bg-[#F6F7F6] border border-black/[0.08] flex items-center justify-center disabled:opacity-30"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              disabled={current === KARTU.length - 1}
              aria-label="Kartu berikutnya"
              className="w-10 h-10 rounded-full bg-[#F6F7F6] border border-black/[0.08] flex items-center justify-center disabled:opacity-30"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Kartu: scroll-snap mobile, 3-kolom desktop */}
        <div
          ref={listRef}
          className="flex gap-5 overflow-x-auto pb-4 md:grid md:grid-cols-3 md:overflow-visible md:pb-0"
          style={{ scrollSnapType: "x mandatory", WebkitOverflowScrolling: "touch" }}
        >
          {KARTU.map((k, i) => (
            <Reveal key={i} delay={i * 100}>
              <div
                className="shrink-0 w-[82vw] sm:w-[72vw] md:w-auto bg-[#F6F7F6] rounded-[24px] p-6 flex flex-col gap-4 border border-black/[0.04]"
                style={{ scrollSnapAlign: "start" }}
              >
                {/* Tanda kutip */}
                <div
                  className="text-5xl font-black text-[#1B6B3A] leading-none select-none"
                  aria-hidden="true"
                >
                  &ldquo;
                </div>
                {/* Jenis */}
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B]">
                  {k.jenis}
                </div>
                {/* Isi */}
                <p className="text-sm sm:text-base text-[#111111] leading-relaxed flex-1">
                  {k.isi}
                </p>
                {/* Footer kartu */}
                <div className="flex items-center gap-3 mt-auto pt-2 border-t border-black/[0.06]">
                  <span className="text-2xl" aria-hidden="true">{k.avatar}</span>
                  <div>
                    {k.label && (
                      <div className="text-xs font-semibold text-[#111]">{k.label}</div>
                    )}
                    {k.sumber && (
                      <div className="text-[11px] text-[#6B6B6B]">Sumber: {k.sumber}</div>
                    )}
                    {!k.label && !k.sumber && (
                      <div className="text-[11px] text-[#6B6B6B] italic">Fakta global</div>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
