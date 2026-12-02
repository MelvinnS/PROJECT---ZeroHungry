"use client";

import React from "react";
import Link from "next/link";
import { X, CheckCircle2, Calculator } from "lucide-react";

export interface OlahanDetailItem {
  nama: string;
  deskripsi: string;
  durasi_menit: number;
  tingkat_kesulitan: string;
  estimasi_biaya_rp: number;
  estimasi_porsi: number;
  umur_simpan_hasil_hari?: number;
  bahan_tambahan: { nama: string; jumlah: string }[];
  langkah: string[];
  tips?: string | null;
  alat_dibutuhkan?: string[];
  potensi_harga_jual_rp?: number | null;
}

interface OlahanDetailProps {
  ide: OlahanDetailItem;
  aksiKalkulator?: { href: string };
  onClose: () => void;
}

export const OlahanDetail: React.FC<OlahanDetailProps> = ({
  ide,
  aksiKalkulator,
  onClose,
}) => {
  return (
    <div className="rounded-[24px] bg-white border border-black/[0.08] p-5 sm:p-7 shadow-sm flex flex-col gap-5 motion-safe:animate-fade-in">
      {/* Header + Tombol Tutup */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F4D2E] block mb-1">
            Detail Olahan
          </span>
          <h4 className="text-xl sm:text-2xl font-extrabold text-[#111111] leading-snug">
            {ide.nama}
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail olahan"
          className="w-11 h-11 rounded-full border border-black/15 text-[#111111] hover:bg-[#F6F7F6] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <p className="text-sm sm:text-base text-[#6B6B6B] leading-relaxed">
        {ide.deskripsi}
      </p>

      {/* Chip Info */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#0F4D2E] text-[#0F4D2E] text-xs font-bold">
          Biaya: Rp{Number(ide.estimasi_biaya_rp || 0).toLocaleString("id-ID")}
        </span>
        <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#0F4D2E] text-[#0F4D2E] text-xs font-bold">
          {ide.estimasi_porsi} porsi
        </span>
        {typeof ide.umur_simpan_hasil_hari === "number" && (
          <span className="px-3.5 py-1.5 rounded-full bg-white border border-[#0F4D2E] text-[#0F4D2E] text-xs font-bold">
            Tahan {ide.umur_simpan_hasil_hari} hari
          </span>
        )}
      </div>

      {/* Bahan Tambahan */}
      {ide.bahan_tambahan && ide.bahan_tambahan.length > 0 && (
        <div className="rounded-2xl bg-[#F6F7F6] p-4 sm:p-5">
          <h5 className="font-bold text-sm text-[#111111] mb-3">
            Bahan Tambahan
          </h5>
          <ul className="space-y-2">
            {ide.bahan_tambahan.map((b, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm text-[#111111]"
              >
                <CheckCircle2
                  className="w-4 h-4 text-[#0F4D2E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-semibold">{b.jumlah}</strong> {b.nama}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Langkah */}
      <div className="rounded-2xl bg-[#F6F7F6] p-4 sm:p-5">
        <h5 className="font-bold text-sm text-[#111111] mb-3">Langkah</h5>
        <ol className="space-y-3">
          {(ide.langkah || []).map((step, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span className="w-7 h-7 rounded-full bg-[#0F4D2E] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <p className="text-sm text-[#111111] leading-relaxed pt-0.5">
                {step}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Tips */}
      {ide.tips && (
        <div className="rounded-xl bg-[#F6F7F6] border-l-4 border-[#0F4D2E] px-4 py-3 text-xs sm:text-sm text-[#111111]">
          <span className="font-bold text-[#0F4D2E]">Tips: </span>
          <span>{ide.tips}</span>
        </div>
      )}

      {/* Alat */}
      {ide.alat_dibutuhkan && ide.alat_dibutuhkan.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#6B6B6B]">Alat:</span>
          {ide.alat_dibutuhkan.map((alat, idx) => (
            <span
              key={idx}
              className="px-3 py-1 rounded-full bg-[#F6F7F6] border border-black/[0.08] text-xs font-semibold text-[#111111]"
            >
              {alat}
            </span>
          ))}
        </div>
      )}

      {/* Khusus Pengguna Usaha: Hitung di Kalkulator */}
      {aksiKalkulator && (
        <div className="pt-3 border-t border-black/[0.06] flex flex-col gap-2">
          <Link
            href={aksiKalkulator.href}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[#0F4D2E] text-[#0F4D2E] hover:bg-[#F6F7F6] text-sm font-bold transition-colors self-start"
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            <span>Hitung di Kalkulator</span>
          </Link>
          {typeof ide.potensi_harga_jual_rp === "number" && (
            <p className="text-xs text-[#6B6B6B]">
              Potensi harga jual: Rp
              {ide.potensi_harga_jual_rp.toLocaleString("id-ID")} per porsi
            </p>
          )}
        </div>
      )}
    </div>
  );
};
