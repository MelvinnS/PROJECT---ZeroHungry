import React from "react";
import { Button } from "@/components/ui/Button";

export const CtaBand: React.FC = () => {
  return (
    <section className="py-12 md:py-[72px]">
      <div className="w-full bg-primary text-white rounded-[28px] p-8 sm:p-12 lg:p-16 shadow-md flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8 text-center md:text-left">
        {/* Teks Judul dan Subteks */}
        <div className="flex flex-col gap-2.5 max-w-xl">
          <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-[-0.02em] lg:tracking-[-0.95px] text-white leading-tight">
            Punya bahan sisa hari ini?
          </h2>
          <p className="text-white/90 text-[15px] sm:text-[17px] leading-relaxed">
            Segera olah jadi masakan nikmat sebelum rusak.
          </p>
        </div>

        {/* Tombol Aksi Putih Teks Hijau */}
        <div className="w-full md:w-auto shrink-0">
          <Button
            variant="white"
            size="lg"
            href="/coba-cepat"
            className="w-full md:w-auto !font-bold !px-9 !py-4 !text-[16px] shadow-sm hover:shadow"
          >
            Coba Sekarang
          </Button>
        </div>
      </div>
    </section>
  );
};
