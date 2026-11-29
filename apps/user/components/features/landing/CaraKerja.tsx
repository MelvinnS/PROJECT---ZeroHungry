import React from "react";
import { ShoppingBasket, ShieldCheck, CookingPot } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

interface StepItem {
  icon: React.ElementType;
  title: string;
  description: string;
}

const STEPS: StepItem[] = [
  {
    icon: ShoppingBasket,
    title: "1. Masukkan bahan",
    description: "Ketik nama sisa bahan yang ada di dapur.",
  },
  {
    icon: ShieldCheck,
    title: "2. Cek keamanan & ide olahan",
    description: "Ketahui kelayakan higienis dan resep praktisnya.",
  },
  {
    icon: CookingPot,
    title: "3. Mulai memasak",
    description: "Ikuti langkah mudah membuat makanan lezat bernilai.",
  },
];

export const CaraKerja: React.FC = () => {
  return (
    <section className="py-12 md:py-[72px] border-b border-black/[0.06]">
      {/* Judul Section */}
      <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-[-0.02em] lg:tracking-[-0.95px] text-ink mb-8 md:mb-10 text-left">
        Cara Kerja
      </h2>

      {/* Grid 3 Kartu */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <Reveal key={index} delayMs={index * 80} className="h-full">
              <div className="h-full bg-surface rounded-[24px] p-8 flex flex-col items-start text-left">
                {/* Kotak Ikon Putih 56px */}
                <div className="w-14 h-14 rounded-[16px] bg-white shadow-[0_4px_14px_rgba(0,0,0,0.05)] flex items-center justify-center text-primary mb-6">
                  <Icon className="w-6 h-6 stroke-[2]" />
                </div>

                {/* Judul Bernomor */}
                <h3 className="text-[20px] font-bold text-ink mb-2.5 leading-snug">
                  {step.title}
                </h3>

                {/* Deskripsi */}
                <p className="text-muted text-[16px] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
};
