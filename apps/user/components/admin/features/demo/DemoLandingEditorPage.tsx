"use client";

import React, { useState } from "react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { FormField, SectionCard } from "@/components/admin/ui/AdminSystem";
import { useToast } from "@/components/admin/ui/ToastProvider";

export function DemoLandingEditorPage() {
  const { showToast } = useToast();
  const [heroTitle, setHeroTitle] = useState("Selamatkan Pangan, Olah Sisa Jadi Berkah");
  const [heroSub, setHeroSub] = useState(
    "Platform kolaborasi relawan, dapur komunitas, dan UMKM kuliner Nusantara menuju target SDG 12.3."
  );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Editor Halaman Depan"
        sdgBadge="Konten Publik • Mode Demo"
        title="Editor Konten Halaman Depan"
        description="Sunting judul utama dan ringkasan kampanye halaman depan secara langsung (simulasi mode demo)."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <SectionCard title="Sunting Teks Hero">
          <div className="space-y-3">
            <FormField label="Judul Utama">
              <input
                type="text"
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
              />
            </FormField>
            <FormField label="Subjudul Kampanye">
              <textarea
                rows={3}
                value={heroSub}
                onChange={(e) => setHeroSub(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-[12.5px] text-ink"
              />
            </FormField>
            <GlassButton
              variant="primary"
              onClick={() =>
                showToast({
                  message: "Perubahan konten halaman depan disimpan (Mode demo).",
                  tone: "success",
                })
              }
              className="h-[34px] px-4 text-[12.5px]"
            >
              Simpan Perubahan
            </GlassButton>
          </div>
        </SectionCard>
        <SectionCard title="Pratinjau Hero">
          <div className="rounded-[14px] bg-[#14532D] p-5 text-white space-y-2">
            <span className="inline-flex rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
              Sirkula
            </span>
            <h3 className="text-[20px] font-bold leading-snug">{heroTitle}</h3>
            <p className="text-[12.5px] text-white/85">{heroSub}</p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
