"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Minus, ArrowRight } from "lucide-react";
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
    <section aria-label="FAQ" className="py-14 sm:py-20 my-4">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Kolom Kiri: Badge + Judul + Teks + Tombol Aksi (Gaya Foto 2) */}
          <div className="lg:col-span-5 flex flex-col items-start">
            <Reveal>
              <div>
                {/* Badge [?] PERTANYAAN UMUM */}
                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#111111] bg-[#F7B731] border-2 border-[#111111] shadow-[2.5px_2.5px_0px_0px_#111111] px-3.5 py-1.5 rounded-full mb-4 select-none">
                  <span className="font-mono text-sm leading-none">[?]</span>
                  <span>PERTANYAAN UMUM</span>
                </div>

                {/* Judul Utama */}
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#111111] tracking-tight leading-[1.15] mb-4">
                  Masih Ada Pertanyaan?
                </h2>

                {/* Teks Deskripsi */}
                <p className="text-[#555555] text-sm sm:text-base leading-relaxed mb-8 max-w-sm">
                  Jika masih ada yang ingin ditanyakan, jangan ragu untuk
                  mencoba langsung aplikasi atau pelajari rangkuman jawaban di
                  samping.
                </p>

                {/* Tombol Aksi Pill dengan border & shadow tegas */}
                <Link
                  href="/coba-cepat"
                  className="inline-flex items-center gap-2.5 bg-[#F7B731] hover:bg-[#eab02c] text-[#111111] font-black text-sm sm:text-base px-7 py-3.5 rounded-full border-2 border-[#111111] shadow-[3.5px_3.5px_0px_0px_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all min-h-[48px]"
                >
                  <span>Coba Sekarang</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </Link>
              </div>
            </Reveal>
          </div>

          {/* Kolom Kanan: Daftar Akordeon Card Neo-Brutalist (Gaya Foto 2) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Reveal delay={100}>
              <div className="flex flex-col gap-3.5 sm:gap-4">
                {FAQS.map((faq, i) => {
                  const isOpen = openIdx === i;
                  const panelId = `faq-panel-${i}`;
                  const btnId = `faq-btn-${i}`;

                  return (
                    <div
                      key={i}
                      className={`bg-white border-2 border-[#111111] rounded-[22px] sm:rounded-[26px] p-5 sm:p-6 transition-all shadow-[3.5px_3.5px_0px_0px_#111111] ${
                        isOpen ? "bg-white" : "hover:bg-[#FAFBF9]"
                      }`}
                    >
                      <button
                        id={btnId}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggle(i)}
                        className="w-full flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B3A] rounded-lg"
                      >
                        <span className="font-extrabold text-base sm:text-lg text-[#111111] leading-snug">
                          {faq.pertanyaan}
                        </span>

                        {/* Tombol Kotak Plus/Minus */}
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl border-2 border-[#111111] flex items-center justify-center shrink-0 transition-colors shadow-[1.5px_1.5px_0px_0px_#111111] ${
                            isOpen
                              ? "bg-[#1B6B3A] text-white"
                              : "bg-[#111111] text-white"
                          }`}
                          aria-hidden="true"
                        >
                          {isOpen ? (
                            <Minus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
                          ) : (
                            <Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
                          )}
                        </div>
                      </button>

                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={btnId}
                        hidden={!isOpen}
                      >
                        {isOpen && (
                          <p className="pt-3.5 sm:pt-4 text-sm sm:text-base text-[#4B5563] leading-relaxed border-t border-black/10 mt-3.5">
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
      </div>
    </section>
  );
};
