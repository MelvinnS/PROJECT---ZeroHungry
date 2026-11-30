import React from "react";
import { Hero } from "@/components/features/landing/Hero";
import { StatistikStrip } from "@/components/features/landing/StatistikStrip";
import { ManfaatMelayang } from "@/components/features/landing/ManfaatMelayang";
import { PetaIndonesia } from "@/components/features/landing/PetaIndonesia";
import { KomunitasMelayang } from "@/components/features/landing/KomunitasMelayang";
import { FaktaSuara } from "@/components/features/landing/FaktaSuara";
import { FaqSection } from "@/components/features/landing/FaqSection";

export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 pb-8">
      {/* 1) Hero besar */}
      <Hero />

      {/* 2) Strip statistik */}
      <StatistikStrip />

      {/* 3) Manfaat melayang */}
      <ManfaatMelayang />

      {/* 4) Peta Indonesia */}
      <PetaIndonesia />

      {/* 5) Komunitas melayang */}
      <KomunitasMelayang />

      {/* 6) Fakta & Suara */}
      <FaktaSuara />

      {/* 7) FAQ */}
      <FaqSection />
    </div>
  );
}
