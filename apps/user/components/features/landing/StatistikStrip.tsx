import React from "react";
import { Reveal } from "./Reveal";

// TODO: Tim perlu memverifikasi angka-angka di bawah dari sumber resmi
// sebelum dipublikasikan. Lihat kolom "sumber" tiap item.
const DATA = [
  {
    angka: "1 dari 3",
    label: "makanan di dunia terbuang atau hilang",
    sumber: "FAO",
  },
  {
    angka: "± 23–48 jt ton",
    label: "sampah makanan Indonesia per tahun (rentang kajian)",
    sumber: "Bappenas (perlu verifikasi)",
  },
  {
    angka: "± 733 jt",
    label: "orang di dunia menghadapi kelaparan pada 2023",
    sumber: "PBB/SOFI (perlu verifikasi)",
  },
  {
    angka: "SDG 2 & 12",
    label: "Tanpa Kelaparan dan Konsumsi Bertanggung Jawab",
    sumber: "PBB",
  },
] as const;

export const StatistikStrip: React.FC = () => (
  <section aria-label="Statistik dampak pangan" className="py-6">
    <Reveal>
      <div className="bg-[#1B6B3A] rounded-[28px] px-6 sm:px-10 py-8 sm:py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {DATA.map((item, i) => (
            <div key={i} className="flex flex-col gap-1">
              <div className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                {item.angka}
              </div>
              <div className="text-xs sm:text-sm text-white/80 font-medium leading-snug">
                {item.label}
              </div>
              <div className="text-[10px] text-white/50 mt-auto pt-1">
                {item.sumber}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
    <p className="text-[11px] text-[#6B6B6B] mt-3 px-1 text-center">
      Sumber: FAO, Bappenas, PBB. Angka dapat berubah, cek sumber resmi untuk verifikasi terkini.
    </p>
  </section>
);
