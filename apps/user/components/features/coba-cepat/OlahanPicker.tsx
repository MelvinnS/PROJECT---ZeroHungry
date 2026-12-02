"use client";

import React from "react";
import { ChefHat, Check, Clock } from "lucide-react";

export interface OlahanPickerItem {
  nama: string;
  durasi_menit: number;
  tingkat_kesulitan: "mudah" | "sedang" | "sulit" | string;
  estimasi_biaya_rp: number;
  estimasi_porsi: number;
  bahan_dipakai?: string[];
}

interface OlahanPickerProps {
  ideList: OlahanPickerItem[];
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
  compactColumn?: boolean;
}

function formatKesulitanLabel(kesulitan: string): string {
  const k = kesulitan.toLowerCase();
  if (k === "sulit") return "Sulit";
  if (k === "sedang") return "Sedang";
  if (k === "sangat mudah") return "Sangat Mudah";
  return "Mudah";
}

function getKesulitanClass(kesulitan: string): string {
  const k = kesulitan.toLowerCase();
  if (k === "sulit") {
    return "bg-[#111111] text-white border border-[#111111]";
  }
  if (k === "sedang") {
    return "bg-[#1B6B3A] text-white border border-[#1B6B3A]";
  }
  return "bg-white text-[#0F4D2E] border border-[#0F4D2E]";
}

export const OlahanPicker: React.FC<OlahanPickerProps> = ({
  ideList,
  selectedIndex,
  onSelect,
  compactColumn = false,
}) => {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih ide olahan"
      className={
        compactColumn
          ? "grid grid-cols-1 gap-3"
          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      }
    >
      {ideList.map((ide, idx) => {
        const isSelected = selectedIndex === idx;
        return (
          <button
            key={idx}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(isSelected ? null : idx)}
            className={`text-left rounded-[22px] p-4 sm:p-5 transition-all cursor-pointer flex flex-col gap-3 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4D2E] ${
              isSelected
                ? "border-2 border-[#1B6B3A] bg-white shadow-sm"
                : "border border-black/[0.08] bg-white hover:border-[#0F4D2E]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-full bg-[#0F4D2E] text-white flex items-center justify-center shrink-0">
                <ChefHat className="w-5 h-5" aria-hidden="true" />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getKesulitanClass(
                    ide.tingkat_kesulitan
                  )}`}
                >
                  {formatKesulitanLabel(ide.tingkat_kesulitan)}
                </span>
                {isSelected && (
                  <span
                    className="w-6 h-6 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-extrabold text-base text-[#111111] leading-snug">
                {ide.nama}
              </h4>
              {ide.bahan_dipakai && ide.bahan_dipakai.length > 0 && (
                <p className="mt-1.5 inline-block px-2.5 py-0.5 rounded-full bg-[#F6F7F6] border border-[#0F4D2E]/30 text-[11px] font-semibold text-[#0F4D2E]">
                  Memakai: {ide.bahan_dipakai.join(", ")}
                </p>
              )}
            </div>

            <div className="mt-auto pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6B6B] font-semibold">
              <span className="inline-flex items-center gap-1 text-[#111111]">
                <Clock className="w-3.5 h-3.5 text-[#0F4D2E]" aria-hidden="true" />
                {ide.durasi_menit} menit
              </span>
              <span>
                Rp{Number(ide.estimasi_biaya_rp || 0).toLocaleString("id-ID")} &middot;{" "}
                {ide.estimasi_porsi} porsi
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
