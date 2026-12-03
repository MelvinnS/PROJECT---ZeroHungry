import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "403 Akses Ditolak · Sirkula",
  description: "Halaman ini khusus untuk pengguna dengan peran Administrator.",
};

export default function AdminForbiddenPage() {
  return (
    <div className="w-full max-w-lg mx-auto py-12 px-4 animate-fade-in">
      <div className="rounded-[28px] bg-white border border-black/[0.08] p-8 sm:p-10 text-center space-y-4 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D92D20]">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D92D20]">
          403 · Akses Ditolak
        </p>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111111]">
          Halaman Khusus Administrator
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Akun Anda tidak memiliki hak akses Administrator untuk membuka panel
          pengelolaan Sirkula.
        </p>
        <div className="pt-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#133E2B] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1B6B3A] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
