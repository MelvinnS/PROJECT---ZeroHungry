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
      className="admin-enter flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
      style={{ "--enter-index": 0 } as React.CSSProperties}
    >
      <div className="max-w-[540px]">
        <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#1E6B43]">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[#1E6B43]"
            aria-hidden="true"
          />
          SDG 12.3 Initiative Tracker &bull; Wilayah Indonesia
        </span>

        <h1
          id="admin-hero-heading"
          className="mt-1.5 text-[clamp(20px,6vw,26px)] md:text-[length:var(--fs-title)] font-bold leading-[1.18] tracking-[-0.01em] text-ink"
        >
          Halo, Admin. Ini{" "}
          <span className="text-[#1E6B43]">dampak hari ini.</span>
        </h1>

        <p className="mt-1.5 max-w-[520px] text-[13px] leading-relaxed text-[var(--text-2)]">
          Pantau pertumbuhan ekosistem, aktivitas komunitas, dan akumulasi
          penyelamatan pangan nasional.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 shrink-0">
        <GlassButton
          variant="outline"
          onClick={onDownloadRecap}
          className="admin-lift h-[40px] md:h-[34px] px-3.5 text-[13px] font-semibold whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unduh Rekap</span>
        </GlassButton>

        <GlassButton
          variant="primary"
          onClick={onAddBatch}
          className="admin-lift h-[40px] md:h-[34px] px-3.5 text-[13px] font-semibold whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah Batch Bahan</span>
        </GlassButton>
      </div>
    </section>
  );
}
