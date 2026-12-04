"use client";

import React from "react";
import { ArrowRight, Leaf } from "lucide-react";
import { IMPACT_BANNER_DATA, formatNumberID } from "@/lib/admin/dashboard-data";
import { GlassButton } from "@/components/admin/ui/GlassButton";

interface ImpactBannerProps {
  onViewReport: () => void;
}

export function ImpactBanner({ onViewReport }: ImpactBannerProps) {
  return (
    <section
      aria-label="Rekap Capaian Berkelanjutan"
      className="admin-enter relative overflow-hidden rounded-[16px] bg-[#1E6B43] px-5 py-4 text-white shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
      style={{ "--enter-index": 2 } as React.CSSProperties}
    >
      <div
        aria-hidden="true"
        className="animate-banner-shimmer pointer-events-none absolute inset-y-0 -left-1/4 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />

      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
            <Leaf className="h-5 w-5 text-[#9BF5A8]" aria-hidden="true" />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#9BF5A8] leading-tight">
              {IMPACT_BANNER_DATA.eyebrow}
            </p>
            <h2 className="mt-0.5 text-[18px] sm:text-[19px] font-semibold leading-snug tracking-[-0.01em] text-white">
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
          className="admin-lift h-[40px] sm:h-[34px] w-full sm:w-auto shrink-0 px-4 text-[13px] whitespace-nowrap"
        >
          <span>{IMPACT_BANNER_DATA.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </GlassButton>
      </div>
    </section>
  );
}
