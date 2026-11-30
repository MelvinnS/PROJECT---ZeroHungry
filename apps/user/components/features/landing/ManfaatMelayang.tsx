"use client";

import React, { useEffect } from "react";
import { ShieldCheck, ChefHat, Calculator } from "lucide-react";
import { Reveal } from "./Reveal";

const FITUR = [
  {
    icon: ShieldCheck,
    judul: "Cek Keamanan Pangan",
    deskripsi: "Bahan layak atau tidak, dinilai sebelum diolah.",
    delay: 0,
    floatAnim: "float-feat-a",
  },
  {
    icon: ChefHat,
    judul: "Ide Olahan Lokal",
    deskripsi: "Resep khas Indonesia sesuai alat di dapurmu.",
    delay: 100,
    floatAnim: "float-feat-b",
  },
  {
    icon: Calculator,
    judul: "Hitung Untung",
    deskripsi: "Bandingkan jual mentah dan olah dulu untuk UMKM dan petani.",
    delay: 200,
    floatAnim: "float-feat-c",
  },
] as const;

const CHIPS = ["Tanya Chef (AI)", "Food Rescue Score", "Multi-bahan"];

export const ManfaatMelayang: React.FC = () => {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @keyframes float-feat-a {
        0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}
      }
      @keyframes float-feat-b {
        0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}
      }
      @keyframes float-feat-c {
        0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}
      }
      @media(prefers-reduced-motion:reduce){
        .feat-float{animation:none!important}
      }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  return (
    <section
      aria-label="Manfaat platform"
      className="py-16 sm:py-24"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Kiri: Judul + chip */}
          <Reveal>
            <div className="max-w-lg">
              <div className="inline-block text-xs font-bold uppercase tracking-widest text-[#1B6B3A] bg-[#E8F5EC] px-3 py-1 rounded-full mb-4">
                Fitur Utama
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111111] tracking-tight leading-tight mb-4">
                Itulah Cara Mengurangi Sisa!
              </h2>
              <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed mb-6">
                Satu platform untuk mengolah, menghitung, dan melacak dampak.
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {CHIPS.map((chip) => (
                  <span
                    key={chip}
                    className="inline-block text-xs font-semibold text-[#1B6B3A] bg-[#E8F5EC] border border-[#1B6B3A]/20 px-3 py-1.5 rounded-full"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Kanan: Kartu ikon melayang */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4">
            {FITUR.map((f) => (
              <Reveal key={f.judul} delay={f.delay}>
                <div
                  className="feat-float bg-white rounded-[24px] shadow-sm border border-black/[0.06] p-5 flex flex-col items-start gap-3"
                  style={{ animation: `${f.floatAnim} ${4 + f.delay / 100}s ease-in-out infinite` }}
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F5EC] flex items-center justify-center">
                    <f.icon className="w-6 h-6 text-[#1B6B3A]" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-[#111111] mb-1">{f.judul}</div>
                    <div className="text-xs text-[#6B6B6B] leading-snug">{f.deskripsi}</div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
