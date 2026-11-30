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
  <section aria-label="Statistik dampak pangan" className="py-6 sm:py-8">
    <Reveal>
      {/* Kotak Hijau Forest Sesuai Foto 2 dengan Pembagi Vertikal */}
      <div className="bg-[#133E2B] rounded-[28px] sm:rounded-[36px] px-6 sm:px-10 py-8 sm:py-10 shadow-sm text-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-0 sm:divide-y sm:divide-white/10 lg:divide-y-0 lg:divide-x lg:divide-white/20">
          {DATA.map((item, i) => (
            <div
              key={i}
              className={`flex flex-col justify-between ${
                i === 0
                  ? "lg:pr-6"
                  : i === 3
                  ? "lg:pl-6"
                  : "lg:px-6 sm:pt-4 lg:pt-0"
              }`}
            >
              <div>
                <div className="text-3xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-none mb-2">
                  {item.angka}
                </div>
                <p className="text-xs sm:text-sm text-white/85 font-medium leading-relaxed">
                  {item.label}
                </p>
              </div>
              <div className="text-[11px] text-white/55 font-medium mt-4">
                {item.sumber}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
    <p className="text-[11px] text-[#6B6B6B] mt-3.5 px-2 text-center">
      Sumber: FAO, Bappenas, PBB. Angka dapat berubah, cek sumber resmi untuk verifikasi terkini.
    </p>
  </section>
);
