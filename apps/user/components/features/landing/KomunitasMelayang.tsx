"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";

/* ── Avatar SVG wajah kartun datar ───────────────────────────── */
interface AvatarSvgProps {
  color: string;
  size?: number;
}

const AvatarSvg: React.FC<AvatarSvgProps> = ({ color, size = 48 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="24" cy="24" r="22" fill={color} />
    {/* Wajah */}
    <ellipse cx="24" cy="22" rx="10" ry="12" fill="white" opacity="0.25" />
    <circle cx="20" cy="22" r="2" fill="white" opacity="0.8" />
    <circle cx="28" cy="22" r="2" fill="white" opacity="0.8" />
    <path
      d="M19 28 Q24 32 29 28"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
      opacity="0.9"
    />
  </svg>
);

const AVATARS = [
  { color: "#1B6B3A", size: 52, style: { top: "8%", left: "15%", animName: "av-a" }, delay: 0 },
  { color: "#F7B731", size: 42, style: { top: "6%", left: "55%", animName: "av-b" }, delay: 0.8 },
  { color: "#3B82F6", size: 38, style: { top: "60%", left: "8%", animName: "av-c" }, delay: 1.2 },
  { color: "#0F4D2E", size: 48, style: { top: "62%", left: "52%", animName: "av-d" }, delay: 0.4 },
  { color: "#10B981", size: 36, style: { top: "35%", left: "72%", animName: "av-e" }, delay: 1.6 },
  { color: "#F7B731", size: 44, style: { top: "35%", left: "8%", animName: "av-f" }, delay: 0.6 },
];

const GELEMBUNG = [
  { text: "Sisa nasi jadi kerupuk!", style: { top: "18%", left: "42%" }, delay: 0 },
  { text: "Tempe layu jadi mendol 🎉", style: { top: "54%", left: "22%" }, delay: 1 },
  { text: "Hemat Rp84 ribu minggu ini", style: { top: "78%", left: "46%" }, delay: 1.8 },
];

export const KomunitasMelayang: React.FC = () => {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @keyframes av-a{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
      @keyframes av-b{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
      @keyframes av-c{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
      @keyframes av-d{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
      @keyframes av-e{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
      @keyframes av-f{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
      @keyframes bubble-in{0%{opacity:0;transform:scale(0.8) translateY(6px)}100%{opacity:1;transform:scale(1) translateY(0)}}
      @media(prefers-reduced-motion:reduce){
        [style*="animation"]{animation:none!important}
      }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  return (
    <section
      aria-label="Komunitas peduli pangan"
      className="py-10 sm:py-16 my-4"
    >
      <Reveal>
        {/* Card bernuansa dark / sleek sesuai referensi Foto 1 */}
        <div className="relative w-full bg-[#121614] text-white rounded-[32px] sm:rounded-[44px] p-7 sm:p-12 lg:p-16 overflow-hidden shadow-2xl border border-white/[0.08]">
          {/* Watermark lingkaran konsentris / radar di latar belakang kanan */}
          <svg
            aria-hidden="true"
            className="absolute -right-20 -bottom-20 sm:-right-10 sm:top-1/2 sm:-translate-y-1/2 w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] pointer-events-none opacity-[0.09]"
            viewBox="0 0 400 400"
            fill="none"
          >
            <circle cx="200" cy="200" r="50" stroke="#F7B731" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="200" cy="200" r="95" stroke="white" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="140" stroke="white" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="185" stroke="white" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="230" stroke="white" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Kiri: Rating Bintang + Kutipan Utama + Aksi */}
            <div className="lg:col-span-7 flex flex-col items-start">
              {/* Baris Rating 5 Bintang Emas & Label */}
              <div className="flex items-center gap-3 mb-6">
                <div className="flex items-center gap-1.5 text-[#F7B731]" aria-label="Rating 5 bintang">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className="text-xl sm:text-2xl leading-none select-none">
                      ★
                    </span>
                  ))}
                </div>
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#E8F5EC] bg-white/10 border border-white/15 px-3 py-1 rounded-full">
                  Bergabung Sekarang
                </span>
              </div>

              {/* Kutipan / Headline Utama bergaya Photo 1 */}
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.2] mb-6">
                “Dapur Peduli Memanggil,{" "}
                <span className="text-[#F7B731] font-serif italic underline decoration-[#F7B731] decoration-2 underline-offset-4">
                  Jangan Tunda Lagi.
                </span>”
              </h2>

              {/* Subteks / Attribution bergaya “— NAMA” */}
              <div className="flex items-start gap-3 text-white/75 text-sm sm:text-base font-normal leading-relaxed mb-8 max-w-xl">
                <span className="text-[#F7B731] font-black text-lg select-none leading-none mt-0.5">
                  —
                </span>
                <p>
                  Mulai dari satu bahan sisa. Setiap porsi yang terselamatkan
                  berarti satu langkah menuju Indonesia tanpa kelaparan.
                </p>
              </div>

              {/* Tombol Aksi */}
              <Link
                href="/daftar"
                className="inline-flex items-center gap-2.5 bg-[#F7B731] hover:bg-[#e6a827] text-[#111111] font-black px-8 py-4 rounded-full text-sm sm:text-base transition-all min-h-[48px] shadow-lg active:scale-95"
              >
                <span>Mulai Menyelamatkan</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </Link>
            </div>

            {/* Kanan: Komunitas Avatar Melayang & Gelembung Chat */}
            <div className="lg:col-span-5 relative w-full h-[260px] sm:h-[300px]">
              {/* Avatar besar tengah */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
                style={{ animation: "av-a 5s ease-in-out infinite" }}
              >
                <div className="w-20 h-20 rounded-full bg-[#1B6B3A] border-4 border-[#121614] shadow-2xl flex items-center justify-center ring-2 ring-white/20">
                  <AvatarSvg color="#1B6B3A" size={72} />
                </div>
              </div>

              {/* Avatar-avatar kecil */}
              {AVATARS.map((av, i) => (
                <div
                  key={i}
                  className="absolute z-20"
                  style={{
                    ...(av.style as React.CSSProperties),
                    animation: `${av.style.animName} ${4 + av.delay}s ${av.delay}s ease-in-out infinite`,
                  }}
                >
                  <div className="rounded-full border-2 border-white/40 shadow-lg overflow-hidden bg-[#121614]">
                    <AvatarSvg color={av.color} size={av.size} />
                  </div>
                </div>
              ))}

              {/* Gelembung chat melayang */}
              {GELEMBUNG.map((g, i) => (
                <div
                  key={i}
                  className="absolute bg-white/95 text-[#111111] text-[10px] sm:text-xs font-bold px-3 py-1.5 rounded-full shadow-xl whitespace-nowrap z-30 border border-black/10 backdrop-blur-sm"
                  style={{
                    ...(g.style as React.CSSProperties),
                    animation: `bubble-in 0.6s ${g.delay + 0.3}s ease both, av-b ${5 + i}s ease-in-out infinite`,
                  }}
                  aria-hidden="true"
                >
                  {g.text}
                </div>
              ))}

              {/* Label ilustrasi */}
              <p className="absolute bottom-1 right-2 text-[10px] text-white/40 italic">
                Ilustrasi
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
};
