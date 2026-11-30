"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  User,
  Search,
  Sparkles,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Calculator,
  Utensils,
  Leaf,
  Apple,
  Fish,
  Bean,
  Wheat,
  Clock,
  Layers,
  BookOpen,
} from "lucide-react";
import type { Profil } from "@/lib/auth-client";
import type { RingkasanRiwayat, RiwayatItem } from "@/lib/riwayat-types";
import { formatRupiah, formatKg } from "@/lib/kalkulator";
import { StatusBadge } from "./StatusBadge";
import { AktivitasChart } from "./AktivitasChart";
import { CobaCepatClient } from "@/components/features/coba-cepat/CobaCepatClient";
import { KatalogClient } from "@/components/features/katalog/KatalogClient";

interface DashboardViewProps {
  profil: Profil;
  ringkasan: RingkasanRiwayat;
  riwayat: RiwayatItem[];
  initialTab?: string;
  initialMode?: string;
}

type ActiveView = "ikhtisar" | "analisis" | "katalog";

function getKategoriIcon(kategori: string) {
  const k = (kategori || "").toLowerCase();
  switch (k) {
    case "sayur":
      return Leaf;
    case "buah":
      return Apple;
    case "protein_hewani":
      return Fish;
    case "protein_nabati":
      return Bean;
    case "karbohidrat":
      return Wheat;
    default:
      return Utensils;
  }
}

function formatTanggalSingkat(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return "";
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profil,
  ringkasan,
  riwayat,
  initialTab,
  initialMode,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTabFromUrl = searchParams.get("tab");
  const currentModeFromUrl = searchParams.get("mode");

  // Tentukan view aktif awal berdasarkan URL search params atau initialTab
  const resolvedInitialView: ActiveView =
    (currentTabFromUrl === "analisis" || initialTab === "analisis")
      ? "analisis"
      : (currentTabFromUrl === "katalog" || initialTab === "katalog")
      ? "katalog"
      : "ikhtisar";

  const [activeView, setActiveView] = useState<ActiveView>(resolvedInitialView);
  const [cepatMode, setCepatMode] = useState<"single" | "multi">(
    currentModeFromUrl === "multi" || initialMode === "multi" ? "multi" : "single"
  );

  // Selalu sinkronkan activeView saat tab di searchParams berubah (misal dari sidebar click)
  useEffect(() => {
    if (currentTabFromUrl === "analisis") {
      setActiveView("analisis");
      if (currentModeFromUrl === "multi") setCepatMode("multi");
      else if (currentModeFromUrl === "single") setCepatMode("single");
    } else if (currentTabFromUrl === "katalog") {
      setActiveView("katalog");
    } else if (!currentTabFromUrl || currentTabFromUrl === "ikhtisar") {
      setActiveView("ikhtisar");
    }
  }, [currentTabFromUrl, currentModeFromUrl]);

  const handleSwitchView = (view: ActiveView, mode: "single" | "multi" = "single") => {
    setActiveView(view);
    setCepatMode(mode);
    if (view === "analisis") {
      router.push(`/dashboard?tab=analisis${mode === "multi" ? "&mode=multi" : ""}`);
    } else if (view === "katalog") {
      router.push(`/dashboard?tab=katalog`);
    } else {
      router.push(`/dashboard`);
    }
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "semua" | "aman" | "waspada" | "tidak_aman"
  >("semua");

  const namaDepan = profil.nama ? profil.nama.split(" ")[0] : "Teman";
  const isUsaha = profil.role === "usaha" || profil.role === "admin";
  const sapaanNama = isUsaha
    ? (profil.nama_usaha?.trim() || namaDepan)
    : namaDepan;
  const subtitleSapaan = isUsaha
    ? (profil.tipe_usaha ? `${profil.tipe_usaha} · Dashboard Usaha` : "Dashboard Usaha")
    : "Selamat datang kembali";

  const tipePengguna: "usaha" | "rumah_tangga" = isUsaha
    ? "usaha"
    : "rumah_tangga";

  // Filter daftar riwayat secara live
  const filteredRiwayat = useMemo(() => {
    return riwayat.filter((item) => {
      if (filterStatus !== "semua" && item.keamanan !== filterStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const namaCocok = item.nama_bahan.toLowerCase().includes(q);
        const kondisiCocok = item.kondisi.toLowerCase().includes(q);
        if (!namaCocok && !kondisiCocok) {
          return false;
        }
      }
      return true;
    });
  }, [riwayat, filterStatus, searchQuery]);

  const displayRiwayat = filteredRiwayat.slice(0, 4);

  // ─── VIEW: ANALISIS (CobaCepat inline) ───────────────────────────
  if (activeView === "analisis") {
    return (
      <div className="flex flex-col gap-4 pb-16 animate-fade-in">
        {/* Tombol Kembali */}
        <button
          type="button"
          onClick={() => handleSwitchView("ikhtisar")}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#133E2B] hover:text-[#0F4D2E] transition-colors self-start min-h-[40px] px-1 -ml-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke Dashboard</span>
        </button>

        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
          <CobaCepatClient
            key={cepatMode}
            isLoggedIn={true}
            tipePengguna={tipePengguna}
            initialMode={cepatMode}
          />
        </div>
      </div>
    );
  }

  // ─── VIEW: KATALOG (KatalogClient inline) ────────────────────────
  if (activeView === "katalog") {
    return (
      <div className="flex flex-col gap-4 pb-16 animate-fade-in">
        {/* Tombol Kembali */}
        <button
          type="button"
          onClick={() => handleSwitchView("ikhtisar")}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#133E2B] hover:text-[#0F4D2E] transition-colors self-start min-h-[40px] px-1 -ml-1 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Kembali ke Dashboard</span>
        </button>

        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm">
          <KatalogClient />
        </div>
      </div>
    );
  }

  // ─── VIEW: IKHTISAR (default) ─────────────────────────────────────
  return (
    <div className="flex flex-col gap-6 sm:gap-7 pb-16 animate-fade-in">
      {/* ─────────────────────────────────────────────────────────────
          A) BARIS SAPAAN
         ───────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-white border border-slate-200/90 text-slate-700 flex items-center justify-center shrink-0 shadow-sm">
            <User className="w-5 h-5 stroke-[2]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Halo, {sapaanNama}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 font-medium mt-0.5">
              {subtitleSapaan}
            </p>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          B) HERO CARD (FOREST #133E2B)
         ───────────────────────────────────────────────────────────── */}
      <div className="w-full bg-[#133E2B] rounded-[28px] sm:rounded-[32px] p-6 sm:p-9 text-white relative overflow-hidden shadow-sm">
        {/* Dekorasi outline daun */}
        <div
          className="absolute right-4 -bottom-6 w-52 h-52 sm:w-64 sm:h-64 pointer-events-none select-none text-[#40916C] opacity-30"
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M75 165 C 55 110, 85 45, 165 25 C 175 80, 155 145, 75 165 Z"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M75 165 C 105 125, 135 90, 165 25"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M55 175 C 20 135, 30 80, 105 65 C 110 110, 95 155, 55 175 Z"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="relative z-10 flex flex-col items-start max-w-xl">
          <span className="text-xs font-bold uppercase tracking-wider text-white/80 mb-2">
            {isUsaha ? "LIMBAH PANGAN DICEGAH" : "FOOD RESCUE TOTAL"}
          </span>
          <div className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight tabular-nums">
            {formatKg(ringkasan.totalKg)} kg
          </div>
          <p className="text-white/90 text-sm sm:text-base mt-2 mb-6 font-medium">
            makanan yang sudah kamu selamatkan
          </p>
          <button
            type="button"
            onClick={() => handleSwitchView("analisis", "single")}
            className="inline-flex items-center gap-2 bg-white text-[#133E2B] hover:bg-slate-50 font-bold px-6 py-3 rounded-full text-sm shadow-sm transition-all active:scale-95 select-none min-h-[44px] cursor-pointer"
          >
            <span>Analisis Bahan Baru</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          C) KALKULATOR CARD (hanya usaha)
         ───────────────────────────────────────────────────────────── */}
      {isUsaha && (
        <div className="bg-white rounded-2xl sm:rounded-[24px] p-5 sm:p-6 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl sm:rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 shadow-sm">
              <Calculator className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800">
                Kalkulator Mentah vs Olahan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bandingkan untung jual mentah dan olahan dulu.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/kalkulator"
            className="inline-flex items-center justify-center gap-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-slate-800 font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full transition-all shrink-0 min-h-[44px]"
          >
            <span>Buka Kalkulator</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          D) SEARCH PILL
         ───────────────────────────────────────────────────────────── */}
      <div className="relative w-full">
        <div className="w-full bg-white border border-slate-200/80 focus-within:border-[#133E2B]/50 focus-within:ring-2 focus-within:ring-[#133E2B]/10 rounded-full px-5 py-3.5 min-h-[48px] flex items-center gap-3 transition-all shadow-sm">
          <Search className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari riwayat bahan…"
            aria-label="Cari riwayat bahan"
            className="w-full bg-transparent text-slate-800 placeholder:text-slate-400 text-sm sm:text-base focus:outline-none"
          />
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          E) FITUR SHORTCUT GRID (Akses Cepat Fitur)
             → semua navigasi tab tanpa pindah halaman
         ───────────────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Akses Cepat Fitur
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Pintasan alat bantu penyelamatan pangan &amp; olahan dapur
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Analisis 1 Bahan */}
          <button
            type="button"
            onClick={() => handleSwitchView("analisis", "single")}
            className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all group flex flex-col justify-between text-left cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5 stroke-[2.2]" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800 group-hover:text-[#133E2B] transition-colors">
                Analisis 1 Bahan
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
                Cek keamanan &amp; ide olahan bahan sisa dapurmu.
              </p>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <span>Mulai</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 2: Multi Bahan */}
          <button
            type="button"
            onClick={() => handleSwitchView("analisis", "multi")}
            className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all group flex flex-col justify-between text-left cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5 stroke-[2.2]" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800 group-hover:text-[#133E2B] transition-colors">
                Multi-Bahan
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
                Racik hingga 5 bahan sisa jadi menu masakan.
              </p>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-indigo-700">
              <span>Kombinasi</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 3: Katalog Resep */}
          <button
            type="button"
            onClick={() => handleSwitchView("katalog")}
            className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all group flex flex-col justify-between text-left cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5 stroke-[2.2]" />
              </div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800 group-hover:text-[#133E2B] transition-colors">
                Katalog Resep
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
                Inspirasi olahan zero-waste nusantara lengkap.
              </p>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-amber-700">
              <span>Jelajahi</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {/* Card 4: Riwayat / Kalkulator */}
          <Link
            href={isUsaha ? "/dashboard/kalkulator" : "/dashboard/riwayat"}
            className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                {isUsaha ? (
                  <Calculator className="w-5 h-5 stroke-[2.2]" />
                ) : (
                  <Clock className="w-5 h-5 stroke-[2.2]" />
                )}
              </div>
              <h3 className="font-bold text-sm sm:text-base text-slate-800 group-hover:text-[#133E2B] transition-colors">
                {isUsaha ? "Kalkulator Usaha" : "Riwayat Dapur"}
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
                {isUsaha
                  ? "Hitung margin laba jual mentah vs olahan."
                  : "Pantau catatan penyelamatan bahan sisa."}
              </p>
            </div>
            <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-purple-700">
              <span>Buka</span>
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          F) DAMPAKMU (3 Kartu Putih Bersih)
         ───────────────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3">Dampakmu</h2>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {/* Kartu 1: Rupiah dihemat */}
          <div className="bg-white rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mb-2.5 sm:mb-4 shrink-0 shadow-sm">
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs sm:text-base md:text-lg font-black text-slate-900 tabular-nums truncate">
                {formatRupiah(ringkasan.totalRupiah)}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                nilai hemat
              </div>
            </div>
          </div>

          {/* Kartu 2: Analisis / Porsi */}
          <div className="bg-white rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mb-2.5 sm:mb-4 shrink-0 shadow-sm">
              <Utensils className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs sm:text-base md:text-lg font-black text-slate-900 tabular-nums truncate">
                {isUsaha ? `${riwayat.length} analisis` : `${ringkasan.totalPorsi} porsi`}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                {isUsaha ? "tersimpan" : "setara"}
              </div>
            </div>
          </div>

          {/* Kartu 3: Bahan diselamatkan */}
          <div className="bg-white rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-2.5 sm:mb-4 shrink-0 shadow-sm">
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs sm:text-base md:text-lg font-black text-slate-900 tabular-nums truncate">
                {ringkasan.jumlahBahan} bahan
              </div>
              <div className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                diselamatkan
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          G) AKTIVITAS CHART
         ───────────────────────────────────────────────────────────── */}
      <AktivitasChart
        mingguan={ringkasan.mingguan}
        bulanan={ringkasan.bulanan}
      />

      {/* ─────────────────────────────────────────────────────────────
          H) RIWAYAT TERAKHIR
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Riwayat Terakhir</h2>
          <Link
            href="/dashboard/riwayat"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#133E2B] hover:text-[#0F4D2E] transition-colors"
          >
            <span>Lihat semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Chip Filter Keamanan */}
        <div
          role="group"
          aria-label="Filter status keamanan riwayat"
          className="flex flex-wrap gap-2"
        >
          {(
            [
              { key: "semua", label: "Semua" },
              { key: "aman", label: "Aman" },
              { key: "waspada", label: "Waspada" },
              { key: "tidak_aman", label: "Tidak Aman" },
            ] as const
          ).map((chip) => {
            const isActive = filterStatus === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilterStatus(chip.key)}
                className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all select-none ${
                  isActive
                    ? "bg-[#133E2B] text-white shadow-sm font-bold"
                    : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80 shadow-sm"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Hasil Riwayat */}
        <div aria-live="polite">
          {riwayat.length === 0 ? (
            /* Keadaan Awal Kosong Total */
            <div className="bg-white rounded-[28px] p-8 sm:p-12 text-center flex flex-col items-center justify-center border border-slate-100 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3 shadow-sm">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="font-bold text-base text-slate-900 mb-1">
                Belum ada riwayat
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-sm mb-5">
                Simpan analisis bahan sisa dapurmu untuk memantau jejak kebaikan
                dan dampak lingkungan.
              </p>
              <button
                type="button"
                onClick={() => handleSwitchView("analisis", "single")}
                className="inline-flex items-center gap-2 bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm transition-all min-h-[44px] shadow-sm cursor-pointer"
              >
                <span>Analisis Bahan Pertama</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : displayRiwayat.length === 0 ? (
            /* Keadaan Filter / Cari Tidak Ada Hasil */
            <div className="bg-white rounded-[22px] p-8 text-center text-slate-500 text-sm font-semibold border border-slate-100 shadow-sm">
              Tidak ada yang cocok.
            </div>
          ) : (
            /* Daftar Kartu (Desktop 2 kolom, Mobile 1 kolom) */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
              {displayRiwayat.map((item) => {
                const IconKategori = getKategoriIcon(item.kategori);
                const tglSingkat = formatTanggalSingkat(item.created_at);

                return (
                  <Link
                    key={item.id}
                    href={`/dashboard/riwayat/${item.id}`}
                    className="bg-white hover:bg-slate-50 border border-slate-100 shadow-sm rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-3 transition-all group select-none min-h-[64px]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#133E2B] flex items-center justify-center shrink-0 shadow-sm">
                        <IconKategori className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-[#133E2B] transition-colors truncate">
                          {item.nama_bahan}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {item.jumlah} {item.satuan} · {tglSingkat}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={item.keamanan} />
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
