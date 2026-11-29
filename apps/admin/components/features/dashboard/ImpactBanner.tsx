"use client";

import React from "react";
import { ArrowRight, Leaf } from "lucide-react";
import { IMPACT_BANNER_DATA, formatNumberID } from "@/lib/dashboard-data";
import { GlassButton } from "@/components/ui/GlassButton";

interface ImpactBannerProps {
  onViewReport: () => void;
}

export function ImpactBanner({ onViewReport }: ImpactBannerProps) {
  return (
    <section
      aria-label="Rekap Capaian Berkelanjutan"
      className="relative overflow-hidden rounded-[20px] bg-[#1E6B43] px-6 py-4 text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
    >
      <div
        aria-hidden="true"
        className="animate-banner-shimmer pointer-events-none absolute inset-y-0 -left-1/4 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />

      <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
            <Leaf className="h-5 w-5 text-[#9BF5A8]" aria-hidden="true" />
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9BF5A8] leading-tight">
              {IMPACT_BANNER_DATA.eyebrow}
            </p>
            <h2 className="mt-0.5 text-[clamp(17px,1.55vw,21px)] font-semibold leading-snug tracking-[-0.01em] text-white">
              {IMPACT_BANNER_DATA.headlinePrefix}{" "}
              {formatNumberID(IMPACT_BANNER_DATA.savedKg)} kg makanan
              diselamatkan &middot; {IMPACT_BANNER_DATA.savedRupiahLabel}
            </h2>
          </div>
        </div>

        <GlassButton
          variant="white"
          rippleTone="light"
          onClick={onViewReport}
          className="h-[44px] lg:h-[38px] w-full lg:w-auto shrink-0 px-4 text-[13px]"
        >
          <span>{IMPACT_BANNER_DATA.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </GlassButton>
      </div>
    </section>
  );
}
