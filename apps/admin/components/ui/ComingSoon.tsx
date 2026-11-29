import React from "react";
import Link from "next/link";
import { Construction, ArrowLeft } from "lucide-react";

interface ComingSoonProps {
  title: string;
  description: string;
}

export const ComingSoon: React.FC<ComingSoonProps> = ({ title, description }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 space-y-6">
      <div className="w-20 h-20 rounded-2xl bg-[#F0FDF4] dark:bg-emerald-950/60 border border-[#DCFCE7] dark:border-emerald-800/50 flex items-center justify-center">
        <Construction className="w-10 h-10 text-[#15803D] dark:text-emerald-400" />
      </div>

      <div className="space-y-2 max-w-md">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Dalam Pengembangan
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
          {title}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-emerald-200/70 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0E1F15] border border-[#E2E8F0] dark:border-emerald-900/50 max-w-sm w-full text-left space-y-1">
        <p className="text-xs font-bold text-[#111827] dark:text-white">🚧 Halaman ini sedang dibangun</p>
        <p className="text-xs text-[#64748B] dark:text-emerald-200/60">
          Fitur ini akan tersedia di sprint berikutnya. Tim developer sedang mengerjakan tampilan dan fungsionalitasnya.
        </p>
      </div>

      <Link
        href="/admin"
        className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#14532D] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Dashboard
      </Link>
    </div>
  );
};
