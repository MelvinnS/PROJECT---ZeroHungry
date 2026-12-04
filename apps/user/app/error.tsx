"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[calc(100vh-180px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[28px] bg-surface border border-black/[0.06] p-7 sm:p-9 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)] space-y-4">
        <div className="mx-auto w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-ink tracking-tight">
          Terjadi Kendala Sementara
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Maaf, halaman tidak dapat dimuat saat ini. Silakan coba muat ulang
          atau kembali ke beranda.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary/90 transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-black/[0.1] bg-white px-6 py-3 text-sm font-bold text-ink hover:bg-black/[0.02] transition-colors"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
