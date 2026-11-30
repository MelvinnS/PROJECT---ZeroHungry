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
  { color: "#1B6B3A", size: 56, style: { top: "10%", left: "15%", animName: "av-a" }, delay: 0 },
  { color: "#F7B731", size: 44, style: { top: "5%", left: "48%", animName: "av-b" }, delay: 0.8 },
  { color: "#6B6B6B", size: 40, style: { top: "60%", left: "5%", animName: "av-c" }, delay: 1.2 },
  { color: "#0F4D2E", size: 50, style: { top: "65%", left: "55%", animName: "av-d" }, delay: 0.4 },
  { color: "#E8F5EC", size: 36, style: { top: "35%", left: "70%", animName: "av-e" }, delay: 1.6 },
  { color: "#F7B731", size: 48, style: { top: "35%", left: "10%", animName: "av-f" }, delay: 0.6 },
];

const GELEMBUNG = [
  { text: "Sisa nasi jadi kerupuk!", style: { top: "20%", left: "55%" }, delay: 0 },
  { text: "Tempe layu jadi mendol 🎉", style: { top: "60%", left: "30%" }, delay: 1 },
  { text: "Hemat Rp84 ribu minggu ini", style: { top: "80%", left: "58%" }, delay: 1.8 },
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
      className="py-16 sm:py-24 bg-[#F6F7F6] rounded-[32px] sm:rounded-[40px] my-8"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Kiri: Teks */}
          <Reveal>
            <div className="max-w-lg">
              <div className="text-xs font-bold uppercase tracking-widest text-[#1B6B3A] mb-4">
                Bergabung Sekarang
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111111] tracking-tight leading-tight mb-5">
                Dapur Peduli Memanggil, Jangan Tunda Lagi.
              </h2>
              <p className="text-[#6B6B6B] text-base sm:text-lg leading-relaxed mb-8">
                Mulai dari satu bahan sisa. Setiap porsi yang terselamatkan
                berarti satu langkah menuju Indonesia tanpa kelaparan.
              </p>
              <Link
                href="/daftar"
                className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#000] text-white font-bold px-7 py-3.5 rounded-full text-sm sm:text-base transition-all min-h-[48px] shadow-sm"
              >
                Mulai Menyelamatkan
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </Reveal>

          {/* Kanan: Avatar melayang */}
          <Reveal delay={100}>
            <div className="relative w-full" style={{ height: 320 }}>
              {/* Avatar besar tengah */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
                style={{ animation: "av-a 5s ease-in-out infinite" }}
              >
                <div className="w-20 h-20 rounded-full bg-[#1B6B3A] border-4 border-white shadow-xl flex items-center justify-center">
                  <AvatarSvg color="#1B6B3A" size={72} />
                </div>
              </div>

              {/* Avatar-avatar kecil */}
              {AVATARS.map((av, i) => (
                <div
                  key={i}
                  className="absolute z-20"
                  style={{
                    ...av.style as React.CSSProperties,
                    animation: `${av.style.animName} ${4 + av.delay}s ${av.delay}s ease-in-out infinite`,
                  }}
                >
                  <div className="rounded-full border-2 border-white shadow-md overflow-hidden">
                    <AvatarSvg color={av.color} size={av.size} />
                  </div>
                </div>
              ))}

              {/* Gelembung chat */}
              {GELEMBUNG.map((g, i) => (
                <div
                  key={i}
                  className="absolute bg-white text-[#111] text-[10px] sm:text-xs font-semibold px-3 py-1.5 rounded-2xl shadow-md whitespace-nowrap z-30"
                  style={{
                    ...g.style as React.CSSProperties,
                    animation: `bubble-in 0.6s ${g.delay + 0.3}s ease both, av-b ${5 + i}s ease-in-out infinite`,
                  }}
                  aria-hidden="true"
                >
                  {g.text}
                </div>
              ))}

              {/* Label ilustrasi */}
              <p className="absolute bottom-0 left-0 right-0 text-center text-[10px] text-[#6B6B6B] italic">
                Ilustrasi
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
