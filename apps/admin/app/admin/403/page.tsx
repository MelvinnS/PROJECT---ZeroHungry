"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

export default function AdminForbiddenPage() {
  return (
    <div className="admin-root flex min-h-screen items-center justify-center bg-bg-page p-6 text-ink">
      <div className="max-w-md w-full rounded-[20px] bg-[var(--bg-card)] border border-[var(--border)] p-8 text-center space-y-4 shadow-[0_12px_32px_rgba(16,24,20,0.08)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D92D20] dark:bg-[#3A1D1D] dark:text-[#FCA5A5]">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#D92D20] dark:text-[#FCA5A5]">
          Akses Ditolak (403)
        </p>
        <h1 className="text-[20px] font-bold text-ink">
          Izin Peran Tidak Mencukupi
        </h1>
        <p className="text-[13px] text-muted leading-relaxed">
          Akun admin Anda tidak memiliki hak akses untuk membuka modul ini.
          Hubungi Super Admin jika Anda memerlukan peningkatan peran.
        </p>
        <div className="pt-2">
          <Link href="/" className="inline-block">
            <GlassButton variant="primary" className="h-[36px] px-5 text-[13px]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali ke Dashboard
            </GlassButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
