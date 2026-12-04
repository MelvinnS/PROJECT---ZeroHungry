"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-white text-[#111111] font-sans flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-black/10 bg-[#F8FAF9] p-7 text-center space-y-4">
          <h1 className="text-xl font-extrabold">
            Aplikasi Sedang Mengalami Gangguan
          </h1>
          <p className="text-sm text-black/70 leading-relaxed">
            Muat ulang halaman ini untuk mencoba kembali.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#133E2B] px-6 py-3 text-sm font-bold text-white"
          >
            Muat Ulang
          </button>
        </div>
      </body>
    </html>
  );
}
