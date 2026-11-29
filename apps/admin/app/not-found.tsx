"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

export default function AdminNotFoundPage() {
  return (
    <div className="admin-root flex min-h-screen items-center justify-center bg-bg-page p-6 text-ink">
      <div className="max-w-md w-full rounded-[20px] bg-[var(--bg-card)] border border-[var(--border)] p-8 text-center space-y-4 shadow-[0_12px_32px_rgba(16,24,20,0.08)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--mint-100)] text-[#1E6B43]">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B43]">
          Halaman Tidak Ditemukan (404)
        </p>
        <h1 className="text-[20px] font-bold text-ink">
          Rute Admin Tidak Tersedia
        </h1>
        <p className="text-[13px] text-muted leading-relaxed">
          Halaman yang Anda cari tidak ditemukan atau telah dipindahkan ke
          modul lain di panel admin Food Rescue.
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
