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
      className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between"
    >
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3.5 py-1.5 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8]">
          <span
            className="h-2 w-2 rounded-full bg-[#1E6B43] dark:bg-[#9BF5A8]"
            aria-hidden="true"
          />
          SDG 12.3 Initiative Tracker &bull; Wilayah Indonesia
        </span>

        <h1
          id="admin-hero-heading"
          className="mt-4 text-[clamp(1.75rem,3.6vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-ink"
        >
          Halo, Admin. Ini{" "}
          <span className="block text-[#1E6B43] dark:text-[#9BF5A8]">
            dampak hari ini.
          </span>
        </h1>

        <p className="mt-3 max-w-xl text-sm sm:text-[15px] leading-relaxed text-muted">
          Pantau pertumbuhan ekosistem, aktivitas komunitas, dan akumulasi
          penyelamatan pangan nasional.
        </p>
      </div>

      <div className="flex flex-col gap-3 w-full md:w-auto md:min-w-[220px] shrink-0">
        <GlassButton
          variant="outline"
          onClick={onDownloadRecap}
          className="min-h-[44px] w-full px-5 py-2.5 text-sm"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Unduh Rekap</span>
        </GlassButton>

        <GlassButton
          variant="primary"
          onClick={onAddBatch}
          className="min-h-[44px] w-full px-5 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Batch Bahan</span>
        </GlassButton>
      </div>
    </section>
  );
}
