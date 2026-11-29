"use client";

import React from "react";
import { Download, Plus } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

interface HeroSectionProps {
  onDownloadRecap: () => void;
  onAddBatch: () => void;
}

export function HeroSection({
  onDownloadRecap,
  onAddBatch,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="admin-hero-heading"
      className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
    >
      <div className="max-w-xl">
        <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 text-[12px] font-semibold text-[#1E6B43]">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[#1E6B43]"
            aria-hidden="true"
          />
          SDG 12.3 Initiative Tracker &bull; Wilayah Indonesia
        </span>

        <h1
          id="admin-hero-heading"
          className="mt-2.5 text-[length:var(--fs-h1)] font-bold leading-[1.15] tracking-[-0.02em] text-ink"
        >
          Halo, Admin. Ini{" "}
          <span className="text-[#1E6B43]">dampak hari ini.</span>
        </h1>

        <p className="mt-1.5 max-w-[480px] text-[14px] leading-relaxed text-muted">
          Pantau pertumbuhan ekosistem, aktivitas komunitas, dan akumulasi
          penyelamatan pangan nasional.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
        <GlassButton
          variant="outline"
          onClick={onDownloadRecap}
          className="h-[44px] md:h-[38px] px-4 text-[14px] font-medium whitespace-nowrap"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Unduh Rekap</span>
        </GlassButton>

        <GlassButton
          variant="primary"
          onClick={onAddBatch}
          className="h-[44px] md:h-[38px] px-4 text-[14px] font-medium whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Batch Bahan</span>
        </GlassButton>
      </div>
    </section>
  );
}
