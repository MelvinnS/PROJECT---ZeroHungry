"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Reveal } from "./Reveal";

const FAQS = [
  {
    pertanyaan: "Apa itu Dari Sisa Jadi Nilai?",
    jawaban:
      "Dari Sisa Jadi Nilai adalah platform analisis bahan pangan sisa berbasis AI. Kamu bisa mengecek keamanan bahan sisa, mendapatkan ide olahan resep lokal yang sesuai kondisi bahan dan alat masak, serta memantau dampak food rescue-mu lewat skor dan riwayat analisis.",
  },
  {
    pertanyaan: "Apakah hasil AI pasti aman?",
    jawaban:
      "AI membantu menilai kondisi bahan berdasarkan informasi yang kamu masukkan — bukan jaminan mutlak. Selalu periksa sendiri: bahan berbau busuk, berlendir, atau berjamur (terutama pada bahan lunak seperti tempe, tahu, nasi) sebaiknya dibuang. Kamu yang tetap memegang keputusan akhir.",
  },
  {
    pertanyaan: "Apakah gratis?",
    jawaban:
      "Mencoba analisis tanpa daftar akun sepenuhnya gratis. Daftar akun untuk menyimpan riwayat analisis, memantau Food Rescue Score, dan mengakses fitur multi-bahan serta kalkulator UMKM.",
  },
  {
    pertanyaan: "Siapa yang cocok memakainya?",
    jawaban:
      "Platform ini cocok untuk ibu rumah tangga yang ingin mengurangi sisa dapur, pelaku UMKM pangan yang ingin mengolah bahan sisa jadi produk bernilai jual, petani yang punya hasil panen berlebih, serta siapa pun yang peduli mengurangi pemborosan makanan.",
  },
] as const;

export const FaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (i: number) => setOpenIdx((prev) => (prev === i ? null : i));

  return (
    <section aria-label="FAQ" className="py-16 sm:py-24 bg-[#F6F7F6] rounded-[32px] sm:rounded-[40px] my-8">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          {/* Kiri */}
          <Reveal>
            <div className="max-w-sm">
              <div className="text-xs font-bold uppercase tracking-widest text-[#1B6B3A] mb-4">
                FAQ
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111111] tracking-tight leading-tight mb-4">
                Ada Pertanyaan?
              </h2>
              <p className="text-[#6B6B6B] text-base leading-relaxed mb-8">
                Kami jawab pertanyaan yang paling sering muncul.
              </p>
              {/* Kartu ajakan */}
              <div className="bg-white rounded-[24px] p-6 border border-black/[0.06] shadow-sm">
                <div className="text-sm font-semibold text-[#111] mb-2">
                  Siap mencoba langsung?
                </div>
                <p className="text-xs text-[#6B6B6B] mb-5 leading-relaxed">
                  Tidak perlu daftar untuk mulai. Analisis bahan sisa dapurmu
                  sekarang juga.
                </p>
                <Link
                  href="/coba-cepat"
                  className="inline-flex items-center gap-2 bg-[#111111] hover:bg-[#000] text-white font-bold text-sm px-6 py-3 rounded-full transition-all min-h-[44px]"
                >
                  Coba Sekarang
                </Link>
              </div>
            </div>
          </Reveal>

          {/* Kanan: Akordeon */}
          <Reveal delay={100}>
            <div className="flex flex-col divide-y divide-black/[0.06]">
              {FAQS.map((faq, i) => {
                const isOpen = openIdx === i;
                const panelId = `faq-panel-${i}`;
                const btnId = `faq-btn-${i}`;
                return (
                  <div key={i} className="py-5">
                    <button
                      id={btnId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(i)}
                      className="w-full flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B3A] rounded-lg"
                    >
                      <span className="font-semibold text-sm sm:text-base text-[#111111]">
                        {faq.pertanyaan}
                      </span>
                      <ChevronDown
                        className="w-5 h-5 text-[#6B6B6B] shrink-0 transition-transform duration-200"
                        style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      hidden={!isOpen}
                    >
                      {isOpen && (
                        <p className="mt-3 text-sm text-[#6B6B6B] leading-relaxed">
                          {faq.jawaban}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
