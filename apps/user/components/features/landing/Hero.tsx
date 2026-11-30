"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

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

export const Hero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @keyframes draw-underline {
        to { stroke-dashoffset: 0; }
      }
      @keyframes float-phone {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-10px); }
      }
      @media (prefers-reduced-motion: reduce) {
        [style*="animation"] { animation: none !important; }
        path[style*="animation"] { stroke-dashoffset: 0 !important; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative py-12 md:py-20 overflow-hidden"
      aria-label="Hero"
    >
      {/* Background Soft Glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 85% 20%, #E8F5EC77, transparent), radial-gradient(ellipse 40% 40% at 15% 85%, #E8F5EC44, transparent)",
        }}
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Kolom Kiri: Teks & Tombol */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            {/* Doodle kurva halus di atas judul */}
            <div className="mb-2 text-[#133E2B]/30" aria-hidden="true">
              <svg width="48" height="24" viewBox="0 0 48 24" fill="none">
                <path
                  d="M4 18 Q 16 6, 28 14 T 44 8"
                  stroke="#133E2B"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.3"
                />
              </svg>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.12] text-[#111111] mb-5">
              Ubah Sisa Dapur{" "}
              <span className="relative inline-block text-[#111111]">
                Jadi Nilai
                <AnimatedUnderline />
              </span>
              {", "}
              <br className="hidden sm:block" />
              Bukan Sampah.
            </h1>

            <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed max-w-xl mb-8">
              Cek keamanan bahan sisa, dapatkan ide olahan, dan ukur dampakmu
              untuk mengurangi pemborosan pangan.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 w-full sm:w-auto">
              {/* Tombol Hijau Forest Sesuai Foto 2 */}
              <Link
                href="/coba-cepat"
                className="inline-flex items-center justify-center gap-2 bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-extrabold px-8 py-4 rounded-full text-sm sm:text-base transition-all min-h-[48px] shadow-sm active:scale-95"
              >
                <span>Mulai Sekarang</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </Link>
              <Link
                href="/katalog"
                className="inline-flex items-center justify-center font-bold text-sm sm:text-base text-[#111111] hover:text-[#133E2B] transition-colors min-h-[48px] px-4 py-2"
              >
                <span>Lihat Olahan →</span>
              </Link>
            </div>
          </div>

          {/* Kolom Kanan: Mockup Smartphone 3D (Foto 1) di atas Lingkaran Mint (Foto 2) */}
          <div className="lg:col-span-5 flex justify-center items-center py-4 lg:py-0">
            <div className="relative flex items-center justify-center select-none w-full max-w-[380px]">
              {/* Lingkaran Mint Organik Dekoratif di Belakang HP (Foto 2) */}
              <div
                aria-hidden="true"
                className="absolute w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full bg-gradient-to-br from-[#E2F4E8] via-[#D0EED9] to-transparent opacity-85 -z-10"
              />

              {/* Asset Gambar HP yang dikirimkan user */}
              <div
                className="relative z-10 w-[240px] sm:w-[300px] md:w-[340px] drop-shadow-[0_25px_35px_rgba(0,0,0,0.18)]"
                style={{ animation: "float-phone 6s ease-in-out infinite" }}
              >
                <Image
                  src="/images/hero-phone-mockup.png"
                  alt="Aplikasi Sirkula di Smartphone"
                  width={720}
                  height={1440}
                  priority
                  className="w-full h-auto object-contain pointer-events-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
