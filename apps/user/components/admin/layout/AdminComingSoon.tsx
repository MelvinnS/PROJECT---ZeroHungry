import React from "react";
import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";

interface AdminComingSoonProps {
  title: string;
  description?: string;
}

export function AdminComingSoon({
  title,
  description = "Modul ini sedang dalam pengembangan menuju koneksi basis data nyata dan belum diaktifkan di mode produksi.",
}: AdminComingSoonProps) {
  return (
    <div className="w-full max-w-2xl mx-auto py-12 px-4 animate-fade-in">
      <div className="rounded-[28px] bg-[var(--bg-card)] border border-[var(--border)] p-8 sm:p-10 text-center space-y-4 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5EC] text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]">
          <Clock className="h-7 w-7" aria-hidden="true" />
        </div>
        <span className="inline-flex items-center rounded-full bg-[#FFF1D6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:bg-[#3A2A12] dark:text-[#FCD34D]">
          Segera Hadir
        </span>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text)]">
          {title}
        </h1>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {description}
        </p>
        <div className="pt-3">
          <Link
            href="/dashboard/admin"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#133E2B] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1B6B3A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Dasbor Admin</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
