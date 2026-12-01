import React from "react";
import Link from "next/link";
import { Globe, Mail } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

const FOOTER_COLUMNS = [
  {
    title: "Fitur Utama",
    links: [
      { label: "Analisis 1 Bahan", href: "/coba-cepat" },
      { label: "Multi-Bahan", href: "/coba-cepat?mode=multi" },
      { label: "Katalog Olahan", href: "/katalog" },
      { label: "Kalkulator Usaha", href: "/dashboard/kalkulator" },
    ],
  },
  {
    title: "Akun",
    links: [
      { label: "Dashboard", href: "/dashboard" },
      { label: "Riwayat Analisis", href: "/dashboard/riwayat" },
      { label: "Profil Saya", href: "/dashboard/profil" },
      { label: "Masuk", href: "/masuk" },
      { label: "Daftar Gratis", href: "/daftar" },
    ],
  },
  {
    title: "Jelajahi",
    links: [
      { label: "Beranda", href: "/" },
      { label: "Cara Kerja", href: "/#manfaat" },
      { label: "Peta Olahan", href: "/#peta" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Dukungan",
    links: [
      { label: "Cek Keamanan Pangan", href: "/coba-cepat" },
      { label: "Resep Nusantara", href: "/katalog" },
      { label: "Hubungi Kami", href: "mailto:halo@sirkula.id" },
    ],
  },
  {
    title: "Komitmen",
    links: [
      { label: "SDG 2 Tanpa Kelaparan", href: "/#statistik" },
      { label: "SDG 12 Konsumsi Bijak", href: "/#statistik" },
      { label: "Untuk Rumah Tangga", href: "/coba-cepat" },
      { label: "Untuk UMKM & Petani", href: "/dashboard/kalkulator" },
    ],
  },
];

export const Footer: React.FC = () => (
  <footer className="w-full mt-auto overflow-hidden" aria-label="Footer situs">
    {/* Gelombang Organik Atas sesuai konsep referensi */}
    <div className="w-full leading-none text-[#133E2B] -mb-px" aria-hidden="true">
      <svg
        viewBox="0 0 1440 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-10 sm:h-16 md:h-20 block"
        preserveAspectRatio="none"
      >
        <path
          d="M0 32 C 180 88, 360 12, 580 44 C 820 78, 1020 4, 1240 28 C 1340 40, 1400 22, 1440 16 L 1440 90 L 0 90 Z"
          fill="currentColor"
        />
      </svg>
    </div>

    {/* Body Footer Hijau Tua #133E2B */}
    <div className="w-full bg-[#133E2B] text-white">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-4 pb-12 sm:pb-16">
        {/* Baris Atas: Logo + Copyright di Kiri, Ikon Sosial di Kanan */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-10 mb-10 border-b border-white/10">
          <div>
            <Logo width={135} height={42} variant="light" />
            <p className="text-white/55 text-xs mt-2">
              &copy; 2026 Sirkula &middot; Dari Sisa Jadi Nilai
            </p>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Sirkula"
              className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#6EE7B7] hover:bg-white/10 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn Sirkula"
              className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#6EE7B7] hover:bg-white/10 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                <rect width="4" height="12" x="2" y="9" />
                <circle cx="4" cy="4" r="2" />
              </svg>
            </a>
            <Link
              href="/katalog"
              aria-label="Jelajahi Sirkula"
              className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#6EE7B7] hover:bg-white/10 hover:text-white transition-colors"
            >
              <Globe className="w-4 h-4" />
            </Link>
            <a
              href="mailto:halo@sirkula.id"
              aria-label="Email Sirkula"
              className="w-9 h-9 rounded-full border border-white/15 flex items-center justify-center text-[#6EE7B7] hover:bg-white/10 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Grid Kolom Tautan */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 md:gap-10">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-[#6EE7B7] text-xs font-bold tracking-wider uppercase mb-4">
                {col.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="text-white/75 hover:text-[#6EE7B7] hover:underline underline-offset-4 text-sm font-medium transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  </footer>
);
