"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  X,
  Info,
  Clock,
  Sparkles,
  BookmarkPlus,
  Check,
  ChevronDown,
} from "lucide-react";
import { OlahanPicker } from "./OlahanPicker";
import { OlahanDetail } from "./OlahanDetail";
import { ChefChat } from "@/components/features/chef/ChefChat";
import type {
  HasilAnalisis as HasilAnalisisType,
  InputAnalisis,
} from "@/lib/schemas";

interface HasilAnalisisProps {
  data: HasilAnalisisType;
  inputPayload?: InputAnalisis | null;
  source: "live" | "fallback" | null;
  isLoggedIn?: boolean;
  tipePengguna?: "rumah_tangga" | "usaha";
  onReset: () => void;
}

function konversiKeKg(jumlah: number, satuan: string): number {
  const s = (satuan || "").toLowerCase().trim();
  switch (s) {
    case "kg":
      return jumlah * 1;
    case "gram":
      return jumlah / 1000;
    case "liter":
      return jumlah * 1;
    case "porsi":
      return jumlah * 0.25;
    case "buah":
      return jumlah * 0.2;
    case "ikat":
      return jumlah * 0.3;
    default:
      return jumlah * 1;
  }
}

export const HasilAnalisis: React.FC<HasilAnalisisProps> = ({
  data,
  inputPayload,
  source,
  isLoggedIn = false,
  tipePengguna = "rumah_tangga",
  onReset,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [alasanExpanded, setAlasanExpanded] = useState(false);
  const [tipsExpanded, setTipsExpanded] = useState(false);
  const [pengawetanOpen, setPengawetanOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

  const detailRef = useRef<HTMLDivElement>(null);

  const handleSelectOlahan = (idx: number | null) => {
    setSelectedIdx(idx);
    if (
      idx !== null &&
      typeof window !== "undefined" &&
      window.innerWidth < 1024
    ) {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      setTimeout(() => {
        detailRef.current?.scrollIntoView({
          behavior: reduced ? "auto" : "smooth",
          block: "nearest",
        });
      }, 60);
    }
  };

  const handleSimpanRiwayat = async () => {
    if (!inputPayload || saveStatus === "saving" || saveStatus === "saved") {
      return;
    }

    setSaveStatus("saving");
    setSaveErrorMessage(null);

    try {
      const res = await fetch("/api/riwayat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: inputPayload,
          hasil: data,
          source: source === "live" ? "live" : "fallback",
        }),
      });

      if (res.ok) {
        setSaveStatus("saved");
      } else {
        const errJson = await res.json().catch(() => null);
        console.error("Gagal menyimpan riwayat:", errJson);
        setSaveErrorMessage("Gagal menyimpan, coba lagi.");
        setSaveStatus("error");
      }
    } catch (err) {
      console.error("Error jaringan saat menyimpan riwayat:", err);
      setSaveErrorMessage("Gagal menyimpan, coba lagi.");
      setSaveStatus("error");
    }
  };

  const isTidakAman = data.keamanan.aman_dikonsumsi === "tidak_aman";
  const isWaspada = data.keamanan.aman_dikonsumsi === "waspada";

  const selectedIde =
    selectedIdx !== null ? data.ide_olahan[selectedIdx] ?? null : null;

  let aksiKalkulator: { href: string } | undefined = undefined;
  if (selectedIde && tipePengguna === "usaha") {
    const rawKg = inputPayload
      ? konversiKeKg(inputPayload.jumlah, inputPayload.satuan)
      : 1;
    const jumlahKg = Math.max(0.1, Math.round(rawKg * 10) / 10);
    const biayaPerKg =
      jumlahKg > 0 ? Math.round(selectedIde.estimasi_biaya_rp / jumlahKg) : 0;
    const namaParam = encodeURIComponent(
      (selectedIde.nama || data.bahan.nama_standar).slice(0, 80)
    );
    aksiKalkulator = {
      href: `/dashboard/kalkulator?nama=${namaParam}&kg=${jumlahKg}&biaya=${biayaPerKg}`,
    };
  }

  return (
    <div
      className={`w-full mx-auto flex flex-col gap-6 text-left pb-12 ${
        selectedIde ? "max-w-5xl" : "max-w-4xl"
      }`}
    >
      {/* a) Baris Atas */}
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4D2E] hover:underline transition-colors cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Analisis bahan lain</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F6F7F6] text-[#111111] border border-black/[0.08]">
              Hasil: {data.bahan.nama_standar}
            </span>

            {source === "fallback" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#0F4D2E] text-xs font-bold border border-[#0F4D2E]">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Mode Contoh</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F4D2E] text-white text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Analisis AI</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* b) Kartu Status Kompak */}
      <div className="rounded-[24px] bg-white border border-black/[0.08] p-5 sm:p-6 shadow-sm flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {isTidakAman ? (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-[#111111] text-white">
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>Tidak Aman Dikonsumsi</span>
            </span>
          ) : isWaspada ? (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-white text-[#0F4D2E] border border-[#0F4D2E]">
              <AlertTriangle className="w-4 h-4" />
              <span>Perlu Waspada</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-[#1B6B3A] text-white">
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Aman Dikonsumsi</span>
            </span>
          )}

          {/* Sisa umur simpan */}
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111111]">
            <Clock className="w-4 h-4 text-[#0F4D2E]" />
            <span>
              {data.umur_simpan.hari_min === 0 &&
              data.umur_simpan.hari_maks === 0
                ? "Tidak layak disimpan"
                : `Sisa umur simpan: ${data.umur_simpan.hari_min}–${data.umur_simpan.hari_maks} hari`}
            </span>
          </div>
        </div>

        {/* Alasan (maks 2 baris + Selengkapnya) */}
        <div>
          <p
            className={`text-sm sm:text-base text-[#111111] leading-relaxed ${
              alasanExpanded ? "" : "line-clamp-2"
            }`}
          >
            {data.keamanan.alasan}
          </p>
          {data.keamanan.alasan.length > 120 && (
            <button
              type="button"
              onClick={() => setAlasanExpanded((p) => !p)}
              className="mt-1 text-xs font-bold text-[#0F4D2E] hover:underline cursor-pointer min-h-[32px]"
            >
              {alasanExpanded ? "Tutup" : "Selengkapnya"}
            </button>
          )}
        </div>

        {/* Tips penyimpanan yang bisa dilipat */}
        {data.umur_simpan.tips_penyimpanan && (
          <div>
            <button
              type="button"
              onClick={() => setTipsExpanded((p) => !p)}
              className="text-xs font-semibold text-[#6B6B6B] hover:text-[#0F4D2E] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Tips penyimpanan</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  tipsExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
            {tipsExpanded && (
              <p className="mt-1.5 text-xs text-[#6B6B6B] leading-relaxed">
                {data.umur_simpan.tips_penyimpanan}
              </p>
            )}
          </div>
        )}

        {/* Simpan ke Riwayat (hanya login) */}
        {isLoggedIn && (
          <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center gap-3">
            {saveStatus === "saved" ? (
              <>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-[#1B6B3A] text-white min-h-[44px]">
                  <Check className="w-4 h-4" />
                  <span>Tersimpan</span>
                </span>
                <Link
                  href="/dashboard"
                  className="text-xs font-bold text-[#0F4D2E] hover:underline min-h-[44px] inline-flex items-center"
                >
                  Lihat dashboard &rarr;
                </Link>
              </>
            ) : (
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={saveStatus === "saving" || !inputPayload}
                  onClick={handleSimpanRiwayat}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full border border-[#0F4D2E] bg-white text-[#0F4D2E] hover:bg-[#F6F7F6] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 self-start"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>
                    {saveStatus === "saving"
                      ? "Menyimpan…"
                      : "Simpan ke Riwayat"}
                  </span>
                </button>
                {saveErrorMessage && (
                  <p className="text-xs text-[#111111] font-semibold">
                    {saveErrorMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* c) JIKA tidak_aman: kotak outline hitam + tombol Analisis bahan lain */}
      {isTidakAman ? (
        <div className="rounded-[24px] bg-white border-2 border-[#111111] p-6 sm:p-7 flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <X className="w-6 h-6 text-[#111111] shrink-0 mt-0.5" />
            <p className="text-sm sm:text-base text-[#111111] font-semibold leading-relaxed">
              Sebaiknya jangan diolah atau dikonsumsi. Buang dengan aman dan
              cuci tangan serta peralatan.
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="w-full min-h-[48px] rounded-full bg-[#1B6B3A] hover:bg-[#0F4D2E] text-white font-bold text-sm sm:text-base transition-colors cursor-pointer"
          >
            Analisis bahan lain
          </button>
        </div>
      ) : (
        <>
          {/* d) & e) Pilih Olahan + Panel Detail */}
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-xl sm:text-2xl text-[#111111]">
                Pilih Olahan
              </h3>
              <p className="text-sm text-[#6B6B6B] mt-0.5">
                Pilih salah satu untuk melihat caranya.
              </p>
            </div>

            {data.ide_olahan.length === 0 ? (
              <div className="p-6 rounded-[24px] bg-white border border-black/[0.08] text-center text-[#6B6B6B] text-sm">
                Belum ada ide olahan untuk kondisi ini.
              </div>
            ) : selectedIde ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5">
                  <OlahanPicker
                    ideList={data.ide_olahan}
                    selectedIndex={selectedIdx}
                    onSelect={handleSelectOlahan}
                    compactColumn={true}
                  />
                </div>
                <div
                  ref={detailRef}
                  className="lg:col-span-7 lg:sticky lg:top-6"
                >
                  <OlahanDetail
                    ide={selectedIde}
                    aksiKalkulator={aksiKalkulator}
                    onClose={() => setSelectedIdx(null)}
                  />
                </div>
              </div>
            ) : (
              <OlahanPicker
                ideList={data.ide_olahan}
                selectedIndex={selectedIdx}
                onSelect={handleSelectOlahan}
              />
            )}
          </div>

          {/* f) Cara Menyimpan Lebih Lama (accordion tertutup default) */}
          {data.pengawetan && data.pengawetan.length > 0 && (
            <div className="rounded-[24px] bg-white border border-black/[0.08] overflow-hidden">
              <button
                type="button"
                aria-expanded={pengawetanOpen}
                onClick={() => setPengawetanOpen((p) => !p)}
                className="w-full min-h-[52px] px-5 sm:px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-[#F6F7F6] transition-colors"
              >
                <span className="font-extrabold text-base sm:text-lg text-[#111111]">
                  Cara Menyimpan Lebih Lama
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-[#0F4D2E] transition-transform ${
                    pengawetanOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {pengawetanOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-black/[0.06]">
                  {data.pengawetan.map((awet, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#F6F7F6] flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm sm:text-base text-[#111111]">
                          {awet.metode}
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0F4D2E] text-white shrink-0">
                          +{awet.tambahan_umur_hari} hari
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#6B6B6B] leading-relaxed">
                        {awet.cocok_karena}
                      </p>
                      {awet.langkah_singkat && awet.langkah_singkat.length > 0 && (
                        <ol className="text-xs text-[#111111] flex flex-col gap-1 pt-2 border-t border-black/[0.06]">
                          {awet.langkah_singkat.map((step, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-2">
                              <span className="font-bold text-[#0F4D2E] shrink-0">
                                {sIdx + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* h) ChefChat */}
      {!isTidakAman && (
        <ChefChat
          konteks={{
            bahan: [
              {
                nama: data.bahan.nama_standar,
                keamanan: data.keamanan.aman_dikonsumsi,
                sisa:
                  data.umur_simpan.hari_min === 0 &&
                  data.umur_simpan.hari_maks === 0
                    ? "tidak layak disimpan"
                    : `${data.umur_simpan.hari_min}–${data.umur_simpan.hari_maks} hari`,
              },
            ],
          }}
          daftarResep={data.ide_olahan.map((ide) => ({
            nama: ide.nama,
            bahan_tambahan: ide.bahan_tambahan,
            langkah: ide.langkah,
          }))}
        />
      )}
    </div>
  );
};
