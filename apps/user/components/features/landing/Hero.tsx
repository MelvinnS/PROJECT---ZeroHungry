"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ChefHat, ArrowRight } from "lucide-react";

/* ── Underline SVG animasi menggambar ─────────────────────────── */
const AnimatedUnderline: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 320 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="absolute -bottom-2 left-0 w-full h-5 pointer-events-none"
    style={{ overflow: "visible" }}
  >
    <path
      d="M4 18 C60 6, 180 4, 316 14"
      stroke="#F7B731"
      strokeWidth="5"
      strokeLinecap="round"
      strokeDasharray="360"
      strokeDashoffset="360"
      style={{ animation: "draw-underline 0.9s ease 0.5s forwards" }}
    />
  </svg>
);

/* ── Mockup Ponsel ────────────────────────────────────────────── */
const PhoneMockup: React.FC = () => (
  <div className="relative flex items-center justify-center select-none">
    {/* Lingkaran latar belakang dekoratif */}
    <div
      aria-hidden="true"
      className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-gradient-to-br from-[#E8F5EC] to-[#d4ede0] opacity-80"
    />

    {/* Bezel ponsel */}
    <div
      className="relative z-10 w-[200px] sm:w-[220px] bg-[#111111] rounded-[36px] shadow-2xl"
      style={{ padding: "10px 8px 14px" }}
    >
      {/* Notch */}
      <div className="flex justify-center mb-2">
        <div className="w-16 h-4 bg-[#1a1a1a] rounded-full" />
      </div>

      {/* Layar */}
      <div className="bg-[#F6F7F6] rounded-[28px] overflow-hidden">
        {/* Status bar mini */}
        <div className="bg-white px-3 py-1.5 flex justify-between items-center">
          <span className="text-[9px] font-bold text-[#111]">9:41</span>
          <div className="flex gap-1">
            <div className="w-3 h-1.5 bg-[#1B6B3A] rounded-sm" />
            <div className="w-1 h-1.5 bg-[#ccc] rounded-sm" />
          </div>
        </div>

        {/* Konten layar */}
        <div className="px-3 py-3 flex flex-col gap-2">
          {/* Badge aman */}
          <div className="flex items-center gap-1.5 bg-[#E8F5EC] rounded-xl px-2.5 py-2">
            <div className="w-5 h-5 rounded-full bg-[#1B6B3A] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 12 12" className="w-3 h-3 text-white fill-current">
                <path d="M5 8.5L2.5 6l.7-.7L5 7.1l3.8-3.8.7.7z" />
              </svg>
            </div>
            <div>
              <div className="text-[9px] font-bold text-[#1B6B3A]">Aman Dikonsumsi</div>
              <div className="text-[8px] text-[#555]">Pisang kepok · sisa 1–3 hari</div>
            </div>
          </div>

          {/* Label ide olahan */}
          <div className="text-[8px] font-bold text-[#6B6B6B] uppercase tracking-wider mt-1">
            2 Ide Olahan
          </div>

          {/* Kartu ide 1 */}
          <div className="bg-white rounded-xl p-2 flex items-center gap-2 shadow-sm">
            <div className="w-7 h-7 rounded-lg bg-[#E8F5EC] flex items-center justify-center shrink-0">
              <ChefHat className="w-3.5 h-3.5 text-[#1B6B3A]" />
            </div>
            <div>
              <div className="text-[8px] font-bold text-[#111]">Pisang Goreng Madu</div>
              <div className="text-[7px] text-[#888]">20 menit · Sangat Mudah</div>
            </div>
          </div>

          {/* Kartu ide 2 */}
          <div className="bg-white rounded-xl p-2 flex items-center gap-2 shadow-sm">
            <div className="w-7 h-7 rounded-lg bg-[#E8F5EC] flex items-center justify-center shrink-0">
              <ChefHat className="w-3.5 h-3.5 text-[#1B6B3A]" />
            </div>
            <div>
              <div className="text-[8px] font-bold text-[#111]">Bolu Pisang Kukus</div>
              <div className="text-[7px] text-[#888]">40 menit · Mudah</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Kartu melayang: 3 ide olahan */}
    <div
      aria-hidden="true"
      className="absolute top-0 -right-8 sm:-right-10 bg-white rounded-2xl shadow-lg px-3 py-2 flex items-center gap-2 z-20"
      style={{ animation: "float-a 5s ease-in-out infinite" }}
    >
      <div className="w-7 h-7 rounded-full bg-[#E8F5EC] flex items-center justify-center">
        <ChefHat className="w-3.5 h-3.5 text-[#1B6B3A]" />
      </div>
      <div className="text-[10px] font-bold text-[#111]">3 ide olahan</div>
    </div>

    {/* Kartu melayang: Cek keamanan */}
    <div
      aria-hidden="true"
      className="absolute -left-10 sm:-left-12 top-1/3 bg-[#1B6B3A] text-white rounded-2xl shadow-lg px-3 py-2 z-20"
      style={{ animation: "float-b 6s ease-in-out infinite" }}
    >
      <div className="text-[10px] font-bold">Cek keamanan</div>
      <div className="text-[9px] opacity-80">AI pangan lokal</div>
    </div>

    {/* Kartu melayang: kg selamat */}
    <div
      aria-hidden="true"
      className="absolute -bottom-4 -right-6 sm:-right-8 bg-[#F7B731] rounded-2xl shadow-lg px-3 py-2 z-20"
      style={{ animation: "float-c 4.5s ease-in-out infinite" }}
    >
      <div className="text-[10px] font-bold text-[#111]">+0,95 kg selamat</div>
    </div>
  </div>
);

/* ── Hero ─────────────────────────────────────────────────────── */
export const Hero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @keyframes draw-underline {
        to { stroke-dashoffset: 0; }
      }
      @keyframes float-a {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-8px); }
      }
      @keyframes float-b {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(8px); }
      }
      @keyframes float-c {
        0%, 100% { transform: translateY(0px) rotate(-2deg); }
        50% { transform: translateY(-6px) rotate(2deg); }
      }
      @media (prefers-reduced-motion: reduce) {
        [style*="animation"] { animation: none !important; }
        path[style*="animation"] { stroke-dashoffset: 0 !important; }
      }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative py-14 md:py-24 overflow-hidden"
      aria-label="Hero"
    >
      {/* Gradient sudut dekoratif */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 90% 10%, #E8F5EC55, transparent), radial-gradient(ellipse 40% 40% at 10% 90%, #E8F5EC33, transparent)",
        }}
      />

      {/* Doodle SVG dekoratif */}
      <svg
        aria-hidden="true"
        className="absolute top-10 left-4 opacity-20 pointer-events-none"
        width="80"
        height="80"
        viewBox="0 0 80 80"
        fill="none"
      >
        <path
          d="M10 40 Q20 10, 40 20 Q60 30, 70 10"
          stroke="#1B6B3A"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="20" cy="60" r="4" stroke="#1B6B3A" strokeWidth="1.5" fill="none" />
        <path d="M55 55 L65 45 M60 55 L70 55" stroke="#1B6B3A" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <svg
        aria-hidden="true"
        className="absolute bottom-10 right-10 opacity-10 pointer-events-none hidden md:block"
        width="100"
        height="60"
        viewBox="0 0 100 60"
        fill="none"
      >
        <path
          d="M5 50 Q30 10, 50 30 Q70 50, 95 20"
          stroke="#1B6B3A"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>

      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Kolom Kiri */}
          <div className="flex flex-col items-start">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-[#111111] mb-5">
              Ubah Sisa Dapur{" "}
              <span className="relative inline-block text-[#111111]">
                Jadi Nilai
                <AnimatedUnderline />
              </span>
              {", "}
              <br className="hidden sm:block" />
              Bukan Sampah.
            </h1>

            <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed max-w-lg mb-8">
              Cek keamanan bahan sisa, dapatkan ide olahan, dan ukur dampakmu
              untuk mengurangi pemborosan pangan.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
              <Link
                href="/coba-cepat"
                className="inline-flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#000] text-white font-bold px-7 py-3.5 rounded-full text-sm sm:text-base transition-all min-h-[48px] shadow-sm"
              >
                Mulai Sekarang
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center font-semibold text-sm sm:text-base text-[#111111] hover:text-[#1B6B3A] transition-colors min-h-[48px] py-2"
              >
                Lihat Olahan →
              </Link>
            </div>
          </div>

          {/* Kolom Kanan: Ponsel */}
          <div className="flex justify-center lg:justify-end py-6 lg:py-0">
            <div style={{ maxHeight: 420 }} className="relative">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
