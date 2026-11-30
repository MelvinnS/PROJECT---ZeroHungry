import React from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export const Footer: React.FC = () => (
  <footer className="w-full bg-[#1B6B3A] mt-auto" aria-label="Footer situs">
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      {/* Grid 4 kolom desktop, 2 kolom tablet, 1 kolom mobile */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
        {/* Kolom 1: Logo + Deskripsi */}
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5 mb-3">
            <Logo size={28} className="text-white" />
            <span className="font-extrabold text-white text-base tracking-tight">
              Dari Sisa Jadi Nilai
            </span>
          </div>
          <p className="text-white/70 text-xs sm:text-sm leading-relaxed max-w-[200px]">
            Platform pengolahan pangan cerdas untuk mengurangi sisa makanan.
          </p>
        </div>

        {/* Kolom 2: Jelajahi */}
        <div>
          <div className="text-white/50 text-xs font-bold uppercase tracking-widest mb-4">
            Jelajahi
          </div>
          <ul className="flex flex-col gap-2.5">
            {[
              { label: "Beranda", href: "/" },
              { label: "Coba Cepat", href: "/coba-cepat" },
              { label: "Katalog Olahan", href: "/katalog" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-white/80 hover:text-white text-sm font-medium transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Kolom 3: Akun */}
        <div>
          <div className="text-white/50 text-xs font-bold uppercase tracking-widest mb-4">
            Akun
          </div>
          <ul className="flex flex-col gap-2.5">
            {[
              { label: "Masuk", href: "/masuk" },
              { label: "Daftar", href: "/daftar" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-white/80 hover:text-white text-sm font-medium transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Kolom 4: Tentang */}
        <div>
          <div className="text-white/50 text-xs font-bold uppercase tracking-widest mb-4">
            Tentang
          </div>
          <ul className="flex flex-col gap-2.5">
            <li>
              <span className="text-white/80 text-sm font-medium">
                SDG 2 Tanpa Kelaparan
              </span>
            </li>
            <li>
              <span className="text-white/80 text-sm font-medium">
                SDG 12 Konsumsi Bertanggung Jawab
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Baris bawah */}
      <div className="mt-12 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-white/50 text-xs">
          &copy; 2026 Dari Sisa Jadi Nilai
        </p>
        <p className="text-white/40 text-xs text-center sm:text-right">
          Berkontribusi menuju SDG 2 &amp; SDG 12 — PBB
        </p>
      </div>
    </div>
  </footer>
);
