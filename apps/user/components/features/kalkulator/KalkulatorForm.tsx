"use client";

import React from "react";
import { RotateCcw, Check } from "lucide-react";
import {
  type InputKalkulator,
  type ErrorValidasiKalkulator,
} from "@/lib/kalkulator";

export type FormState = {
  namaBahan: string;
  jumlahKg: string;
  hargaMentahPerKg: string;
  susutPersen: string;
  biayaOlahPerKg: string;
  rendemenPersen: string;
  hargaOlahanPerKg: string;
  biayaTetap: string;
};

interface KalkulatorFormProps {
  formValues: FormState;
  errors: ErrorValidasiKalkulator;
  touched: Record<string, boolean>;
  onChangeField: (field: keyof FormState, rawValue: string) => void;
  onBlurField: (field: keyof FormState) => void;
  onApplyPreset: (preset: {
    namaBahan: string;
    input: InputKalkulator;
  }) => void;
  onReset: () => void;
}

const PRESETS = [
  {
    label: "Singkong → Keripik",
    namaBahan: "Singkong",
    input: {
      jumlahKg: 100,
      hargaMentahPerKg: 3000,
      susutPersen: 20,
      biayaOlahPerKg: 2000,
      rendemenPersen: 30,
      hargaOlahanPerKg: 25000,
      biayaTetap: 200000,
    },
  },
  {
    label: "Pisang → Keripik Pisang",
    namaBahan: "Pisang",
    input: {
      jumlahKg: 50,
      hargaMentahPerKg: 8000,
      susutPersen: 25,
      biayaOlahPerKg: 6000,
      rendemenPersen: 25,
      hargaOlahanPerKg: 60000,
      biayaTetap: 150000,
    },
  },
  {
    label: "Tempe → Keripik Tempe",
    namaBahan: "Tempe",
    input: {
      jumlahKg: 30,
      hargaMentahPerKg: 12000,
      susutPersen: 15,
      biayaOlahPerKg: 7000,
      rendemenPersen: 40,
      hargaOlahanPerKg: 50000,
      biayaTetap: 100000,
    },
  },
];

export const KalkulatorForm: React.FC<KalkulatorFormProps> = ({
  formValues,
  errors,
  touched,
  onChangeField,
  onBlurField,
  onApplyPreset,
  onReset,
}) => {
  const handleRupiahChange = (
    field: keyof FormState,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const rawDigits = e.target.value.replace(/\D/g, "");
    if (!rawDigits) {
      onChangeField(field, "");
      return;
    }
    const num = parseInt(rawDigits, 10);
    onChangeField(field, num.toLocaleString("id-ID"));
  };

  const handleDecimalChange = (
    field: keyof FormState,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const val = e.target.value.replace(/[^0-9.,]/g, "");
    onChangeField(field, val);
  };

  const isPresetActive = (preset: (typeof PRESETS)[number]) =>
    formValues.namaBahan === preset.namaBahan &&
    formValues.jumlahKg === String(preset.input.jumlahKg) &&
    formValues.hargaMentahPerKg ===
      preset.input.hargaMentahPerKg.toLocaleString("id-ID") &&
    formValues.susutPersen === String(preset.input.susutPersen) &&
    formValues.biayaOlahPerKg ===
      preset.input.biayaOlahPerKg.toLocaleString("id-ID") &&
    formValues.rendemenPersen === String(preset.input.rendemenPersen) &&
    formValues.hargaOlahanPerKg ===
      preset.input.hargaOlahanPerKg.toLocaleString("id-ID") &&
    formValues.biayaTetap === preset.input.biayaTetap.toLocaleString("id-ID");

  const inputClass = (hasError: boolean, isNumeric = true) =>
    `w-full min-h-[42px] rounded-xl bg-[#F6F7F6] px-3.5 py-2.5 text-base sm:text-sm text-[#111111] placeholder:text-[#6B6B6B]/60 ${
      isNumeric ? "tabular-nums" : ""
    } transition-all duration-200 border ${
      hasError
        ? "border-rose-400 focus:ring-rose-200"
        : "border-black/[0.06] focus:border-[#1B6B3A]/50 focus:ring-[#1B6B3A]/15"
    } focus:bg-white focus:outline-none focus:ring-2`;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-black/[0.06] shadow-sm animate-fade-in">
      {/* Baris Coba Contoh */}
      <div className="mb-5 pb-5 border-b border-black/[0.06] no-print">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#133E2B]">
            Coba Contoh Cepat
          </label>
          <span className="text-[11px] text-[#6B6B6B]">
            Klik untuk isi otomatis
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const active = isPresetActive(preset);
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => onApplyPreset(preset)}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:hover:-translate-y-0.5 active:translate-y-0 select-none cursor-pointer ${
                  active
                    ? "bg-[#133E2B] text-white border-[#133E2B] shadow-sm ring-2 ring-[#1B6B3A]/20"
                    : "bg-[#F6F7F6] text-[#111111] border-black/[0.08] hover:bg-[#1B6B3A] hover:text-white hover:border-[#1B6B3A] hover:shadow-xs"
                }`}
              >
                {active && <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />}
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={(e) => e.preventDefault()} noValidate className="space-y-5">
        {/* Grup 1: Bahan Mentah */}
        <div className="space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#133E2B] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#133E2B]">
              Data Bahan Mentah
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Nama Bahan */}
            <div>
              <label
                htmlFor="namaBahan"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Nama bahan <span className="font-normal text-[#6B6B6B]">(opsional)</span>
              </label>
              <input
                id="namaBahan"
                type="text"
                value={formValues.namaBahan}
                onChange={(e) => onChangeField("namaBahan", e.target.value)}
                placeholder="Contoh: Singkong Manis"
                className={inputClass(false, false)}
              />
            </div>

            {/* Jumlah Bahan (kg) */}
            <div>
              <label
                htmlFor="jumlahKg"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Jumlah bahan (kg) <span className="text-rose-500">*</span>
              </label>
              <input
                id="jumlahKg"
                type="text"
                inputMode="decimal"
                value={formValues.jumlahKg}
                onChange={(e) => handleDecimalChange("jumlahKg", e)}
                onBlur={() => onBlurField("jumlahKg")}
                aria-describedby={
                  touched.jumlahKg && errors.jumlahKg ? "jumlahKg-error" : undefined
                }
                placeholder="Contoh: 100"
                className={inputClass(Boolean(touched.jumlahKg && errors.jumlahKg))}
              />
              {touched.jumlahKg && errors.jumlahKg && (
                <p id="jumlahKg-error" className="mt-1 text-[11px] text-rose-600 font-medium">
                  {errors.jumlahKg}
                </p>
              )}
            </div>

            {/* Harga Jual Mentah */}
            <div>
              <label
                htmlFor="hargaMentahPerKg"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Harga jual mentah (Rp/kg) <span className="text-rose-500">*</span>
              </label>
              <input
                id="hargaMentahPerKg"
                type="text"
                inputMode="decimal"
                value={formValues.hargaMentahPerKg}
                onChange={(e) => handleRupiahChange("hargaMentahPerKg", e)}
                onBlur={() => onBlurField("hargaMentahPerKg")}
                aria-describedby={
                  touched.hargaMentahPerKg && errors.hargaMentahPerKg
                    ? "hargaMentahPerKg-error"
                    : undefined
                }
                placeholder="Contoh: 3.000"
                className={inputClass(
                  Boolean(touched.hargaMentahPerKg && errors.hargaMentahPerKg)
                )}
              />
              {touched.hargaMentahPerKg && errors.hargaMentahPerKg && (
                <p
                  id="hargaMentahPerKg-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.hargaMentahPerKg}
                </p>
              )}
            </div>

            {/* Susut Persen */}
            <div>
              <label
                htmlFor="susutPersen"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Susut terbuang mentah (%) <span className="text-rose-500">*</span>
              </label>
              <input
                id="susutPersen"
                type="text"
                inputMode="decimal"
                value={formValues.susutPersen}
                onChange={(e) => handleDecimalChange("susutPersen", e)}
                onBlur={() => onBlurField("susutPersen")}
                aria-describedby={
                  touched.susutPersen && errors.susutPersen
                    ? "susutPersen-error"
                    : undefined
                }
                placeholder="Rusak/tak laku (mis. 20)"
                className={inputClass(
                  Boolean(touched.susutPersen && errors.susutPersen)
                )}
              />
              {touched.susutPersen && errors.susutPersen && (
                <p
                  id="susutPersen-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.susutPersen}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Pembatas antar grup */}
        <div className="border-t border-black/[0.06]" />

        {/* Grup 2: Proses & Harga Jual Olahan */}
        <div className="space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#1B6B3A] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#133E2B]">
              Biaya Proses &amp; Hasil Olahan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Biaya Olah Per Kg */}
            <div>
              <label
                htmlFor="biayaOlahPerKg"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Biaya olah / kg (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                id="biayaOlahPerKg"
                type="text"
                inputMode="decimal"
                value={formValues.biayaOlahPerKg}
                onChange={(e) => handleRupiahChange("biayaOlahPerKg", e)}
                onBlur={() => onBlurField("biayaOlahPerKg")}
                aria-describedby={
                  touched.biayaOlahPerKg && errors.biayaOlahPerKg
                    ? "biayaOlahPerKg-error"
                    : undefined
                }
                placeholder="Bumbu, gas, tenaga (2.000)"
                className={inputClass(
                  Boolean(touched.biayaOlahPerKg && errors.biayaOlahPerKg)
                )}
              />
              {touched.biayaOlahPerKg && errors.biayaOlahPerKg && (
                <p
                  id="biayaOlahPerKg-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.biayaOlahPerKg}
                </p>
              )}
            </div>

            {/* Rendemen Persen */}
            <div>
              <label
                htmlFor="rendemenPersen"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Hasil olahan / rendemen (%) <span className="text-rose-500">*</span>
              </label>
              <input
                id="rendemenPersen"
                type="text"
                inputMode="decimal"
                value={formValues.rendemenPersen}
                onChange={(e) => handleDecimalChange("rendemenPersen", e)}
                onBlur={() => onBlurField("rendemenPersen")}
                aria-describedby={
                  touched.rendemenPersen && errors.rendemenPersen
                    ? "rendemenPersen-error"
                    : undefined
                }
                placeholder="100 kg jadi 30 kg = 30"
                className={inputClass(
                  Boolean(touched.rendemenPersen && errors.rendemenPersen)
                )}
              />
              {touched.rendemenPersen && errors.rendemenPersen && (
                <p
                  id="rendemenPersen-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.rendemenPersen}
                </p>
              )}
            </div>

            {/* Harga Jual Olahan */}
            <div>
              <label
                htmlFor="hargaOlahanPerKg"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Harga jual olahan (Rp/kg) <span className="text-rose-500">*</span>
              </label>
              <input
                id="hargaOlahanPerKg"
                type="text"
                inputMode="decimal"
                value={formValues.hargaOlahanPerKg}
                onChange={(e) => handleRupiahChange("hargaOlahanPerKg", e)}
                onBlur={() => onBlurField("hargaOlahanPerKg")}
                aria-describedby={
                  touched.hargaOlahanPerKg && errors.hargaOlahanPerKg
                    ? "hargaOlahanPerKg-error"
                    : undefined
                }
                placeholder="Contoh: 25.000"
                className={inputClass(
                  Boolean(touched.hargaOlahanPerKg && errors.hargaOlahanPerKg)
                )}
              />
              {touched.hargaOlahanPerKg && errors.hargaOlahanPerKg && (
                <p
                  id="hargaOlahanPerKg-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.hargaOlahanPerKg}
                </p>
              )}
            </div>

            {/* Biaya Tetap */}
            <div>
              <label
                htmlFor="biayaTetap"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Biaya tetap / batch (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                id="biayaTetap"
                type="text"
                inputMode="decimal"
                value={formValues.biayaTetap}
                onChange={(e) => handleRupiahChange("biayaTetap", e)}
                onBlur={() => onBlurField("biayaTetap")}
                aria-describedby={
                  touched.biayaTetap && errors.biayaTetap
                    ? "biayaTetap-error"
                    : undefined
                }
                placeholder="Kemasan, sewa (atau 0)"
                className={inputClass(
                  Boolean(touched.biayaTetap && errors.biayaTetap)
                )}
              />
              {touched.biayaTetap && errors.biayaTetap && (
                <p
                  id="biayaTetap-error"
                  className="mt-1 text-[11px] text-rose-600 font-medium"
                >
                  {errors.biayaTetap}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Tombol Reset */}
        <div className="pt-1 no-print">
          <button
            type="button"
            onClick={onReset}
            className="w-full min-h-[42px] rounded-full border border-[#133E2B]/25 bg-white text-[#133E2B] hover:bg-[#133E2B] hover:text-white hover:border-[#133E2B] text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
        </div>
      </form>
    </div>
  );
};
