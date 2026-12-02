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
  Layers,
  ChevronDown,
} from "lucide-react";
import { OlahanPicker } from "./OlahanPicker";
import { OlahanDetail } from "./OlahanDetail";
import { ChefChat } from "@/components/features/chef/ChefChat";
import type { HasilMulti, InputMulti } from "@/lib/schemas-multi";
import { toInputTunggal, toHasilTunggal } from "@/lib/multi-ke-tunggal";

interface HasilMultiViewProps {
  data: HasilMulti;
  inputPayload: InputMulti | null;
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

export const HasilMultiView: React.FC<HasilMultiViewProps> = ({
  data,
  inputPayload,
  source,
  isLoggedIn = false,
  tipePengguna = "rumah_tangga",
  onReset,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [pengawetanOpen, setPengawetanOpen] = useState(false);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

  const detailRef = useRef<HTMLDivElement>(null);

  const totalBahan = data.bahan.length;
  const allSaved = savedIndices.length === totalBahan && totalBahan > 0;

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
    if (!inputPayload || isSaving || allSaved) {
      return;
    }

    setIsSaving(true);
    setSaveErrorMessage(null);

    const pendingIndices = Array.from(
      { length: totalBahan },
      (_, idx) => idx
    ).filter((idx) => !savedIndices.includes(idx));

    const newSaved: number[] = [...savedIndices];
    let hasFailure = false;

    for (const i of pendingIndices) {
      try {
        const inputTunggal = toInputTunggal(inputPayload, i);
        const hasilTunggal = toHasilTunggal(data, i);

        const res = await fetch("/api/riwayat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            input: inputTunggal,
            hasil: hasilTunggal,
            source: source === "live" ? "live" : "fallback",
          }),
        });

        if (res.ok) {
          newSaved.push(i);
          setSavedIndices([...newSaved]);
        } else {
          hasFailure = true;
        }
      } catch (err) {
        console.error(`Gagal menyimpan riwayat untuk bahan ke-${i}:`, err);
        hasFailure = true;
      }
    }

    setIsSaving(false);

    if (hasFailure) {
      if (newSaved.length > 0) {
        setSaveErrorMessage("Sebagian gagal disimpan, coba lagi.");
      } else {
        setSaveErrorMessage("Gagal menyimpan, coba lagi.");
      }
    }
  };

  const adaBahanTidakAman = data.bahan.some(
    (b) => b.keamanan.aman_dikonsumsi === "tidak_aman"
  );
  const adaBahanAman = data.bahan.some(
    (b) =>
      b.keamanan.aman_dikonsumsi === "aman" ||
      b.keamanan.aman_dikonsumsi === "waspada"
  );
  const isFallbackDanIdeKosong =
    source === "fallback" &&
    (data.ide_olahan || []).length === 0 &&
    adaBahanAman;

  const ideList = data.ide_olahan || [];
  const selectedIde =
    selectedIdx !== null ? ideList[selectedIdx] ?? null : null;

  let aksiKalkulator: { href: string } | undefined = undefined;
  if (selectedIde && tipePengguna === "usaha") {
    let cocokKg = 0;
    let totalAmanKg = 0;
    const bahanDipakaiLower = (selectedIde.bahan_dipakai || []).map((b) =>
      b.toLowerCase().trim()
    );

    if (inputPayload?.bahan) {
      inputPayload.bahan.forEach((item, bIdx) => {
        const statusKeamanan = data.bahan[bIdx]?.keamanan?.aman_dikonsumsi;
        if (statusKeamanan === "tidak_aman") return;

        const namaInputLower = item.nama.toLowerCase().trim();
        const namaStandarLower = (data.bahan[bIdx]?.nama_standar || "")
          .toLowerCase()
          .trim();

        const isCocok = bahanDipakaiLower.some(
          (dp) =>
            dp.includes(namaInputLower) ||
            namaInputLower.includes(dp) ||
            dp.includes(namaStandarLower) ||
            namaStandarLower.includes(dp)
        );

        const kgBahan = konversiKeKg(item.jumlah, item.satuan);
        totalAmanKg += kgBahan;
        if (isCocok) cocokKg += kgBahan;
      });
    }

    const rawKg = cocokKg > 0 ? cocokKg : totalAmanKg > 0 ? totalAmanKg : 1;
    const jumlahKg = Math.max(0.1, Math.round(rawKg * 10) / 10);
    const biayaPerKg =
      jumlahKg > 0 ? Math.round(selectedIde.estimasi_biaya_rp / jumlahKg) : 0;
    const namaParam = encodeURIComponent(selectedIde.nama.slice(0, 80));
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
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F6F7F6] text-[#111111] border border-black/[0.08]">
            <Layers className="w-3.5 h-3.5 text-[#0F4D2E]" />
            <span>{totalBahan} Bahan Dianalisis</span>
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

      {/* b) Kartu Kondisi Bahan Kompak */}
      <div className="rounded-[24px] bg-white border border-black/[0.08] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-lg sm:text-xl text-[#111111]">
            Kondisi Bahan
          </h2>
          <span className="text-xs font-bold uppercase tracking-wider text-[#6B6B6B]">
            {totalBahan} BAHAN
          </span>
        </div>

        <div className="flex flex-col divide-y divide-black/[0.06]">
          {data.bahan.map((b, idx) => {
            const isTidakAman = b.keamanan.aman_dikonsumsi === "tidak_aman";
            const isWaspada = b.keamanan.aman_dikonsumsi === "waspada";

            return (
              <div
                key={idx}
                className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-[#F6F7F6] text-xs font-bold text-[#111111] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-sm sm:text-base text-[#111111] truncate">
                    {b.nama_standar}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-[#6B6B6B] font-medium">
                    <Clock className="w-3.5 h-3.5 text-[#0F4D2E]" />
                    {isTidakAman ||
                    (b.umur_simpan.hari_min === 0 &&
                      b.umur_simpan.hari_maks === 0)
                      ? "Tidak layak"
                      : `${b.umur_simpan.hari_min}–${b.umur_simpan.hari_maks} hari`}
                  </span>

                  {isTidakAman ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#111111] text-white">
                      <X className="w-3.5 h-3.5" />
                      <span>Tidak Aman</span>
                    </span>
                  ) : isWaspada ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-white text-[#0F4D2E] border border-[#0F4D2E]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Waspada</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#1B6B3A] text-white">
                      <Check className="w-3.5 h-3.5" />
                      <span>Aman</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Simpan ke Riwayat (hanya login) */}
        {isLoggedIn && (
          <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center gap-3">
            {allSaved ? (
              <>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold bg-[#1B6B3A] text-white min-h-[44px]">
                  <Check className="w-4 h-4" />
                  <span>Tersimpan ({totalBahan} bahan)</span>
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
                  disabled={isSaving || !inputPayload}
                  onClick={handleSimpanRiwayat}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full border border-[#0F4D2E] bg-white text-[#0F4D2E] hover:bg-[#F6F7F6] text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 self-start"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>
                    {isSaving
                      ? "Menyimpan…"
                      : savedIndices.length > 0
                      ? `Simpan sisa (${totalBahan - savedIndices.length} bahan)`
                      : `Simpan ke Riwayat (${totalBahan} bahan)`}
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

      {/* Peringatan bahan tidak aman */}
      {adaBahanTidakAman && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-[#111111] flex items-start gap-3 text-[#111111]">
          <X className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-semibold leading-relaxed">
            Bahan yang tidak aman sebaiknya dibuang dan tidak dipakai di resep.
          </p>
        </div>
      )}

      {/* Info Mode Contoh */}
      {isFallbackDanIdeKosong && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F7F6] border-l-4 border-[#0F4D2E] flex items-start gap-3 text-[#111111]">
          <Info className="w-5 h-5 text-[#0F4D2E] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-medium leading-relaxed">
            Resep gabungan memerlukan analisis AI. Mode Contoh hanya menilai
            keamanan tiap bahan.
          </p>
        </div>
      )}

      {/* d) & e) Pilih Olahan Gabungan */}
      {ideList.length > 0 && (
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="font-extrabold text-xl sm:text-2xl text-[#111111]">
              Pilih Olahan
            </h3>
            <p className="text-sm text-[#6B6B6B] mt-0.5">
              Pilih salah satu untuk melihat caranya.
            </p>
          </div>

          {selectedIde ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <OlahanPicker
                  ideList={ideList}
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
              ideList={ideList}
              selectedIndex={selectedIdx}
              onSelect={handleSelectOlahan}
            />
          )}
        </div>
      )}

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

      {/* ChefChat */}
      {adaBahanAman && (
        <ChefChat
          konteks={{
            bahan: data.bahan.map((b) => ({
              nama: b.nama_standar,
              keamanan: b.keamanan.aman_dikonsumsi,
              sisa:
                b.umur_simpan.hari_min === 0 && b.umur_simpan.hari_maks === 0
                  ? "tidak layak disimpan"
                  : `${b.umur_simpan.hari_min}–${b.umur_simpan.hari_maks} hari`,
            })),
          }}
          daftarResep={ideList.map((ide) => ({
            nama: ide.nama,
            bahan_tambahan: ide.bahan_tambahan,
            langkah: ide.langkah,
          }))}
        />
      )}
    </div>
  );
};
