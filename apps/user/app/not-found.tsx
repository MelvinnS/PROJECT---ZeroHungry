import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-180px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[28px] bg-surface border border-black/[0.06] p-7 sm:p-9 text-center shadow-[0_4px_24px_rgba(0,0,0,0.04)] space-y-4">
        <div className="mx-auto w-14 h-14 rounded-full bg-primary-soft text-primary flex items-center justify-center">
          <SearchX className="w-7 h-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
          404 · Halaman Tidak Ditemukan
        </p>
        <h1 className="text-2xl font-extrabold text-ink tracking-tight">
          Halaman yang dicari tidak tersedia
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Tautan mungkin sudah berubah atau halaman telah dipindahkan.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
