"use client";

import React, { useState } from "react";
import { Check, Download, Plus, Search } from "lucide-react";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassButton } from "@/components/ui/GlassButton";
import {
  ACTIVITY_FEED_ITEMS,
  IMPACT_BANNER_DATA,
  formatNumberID,
} from "@/lib/dashboard-data";

export type ActiveModalType =
  | null
  | "add-batch"
  | "download-recap"
  | "view-report"
  | "mobile-search"
  | "notifications"
  | "theme-notice";

interface DashboardModalsProps {
  activeModal: ActiveModalType;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function DashboardModals({
  activeModal,
  onClose,
  searchQuery,
  onSearchChange,
}: DashboardModalsProps) {
  const [batchName, setBatchName] = useState("");
  const [batchWeight, setBatchWeight] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [exportFormat, setExportFormat] = useState<"PDF" | "CSV" | "XLSX">(
    "PDF"
  );

  const handleClose = () => {
    setSubmittedNotice(null);
    onClose();
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedNotice(
      `Batch "${batchName || "Bahan Pangan Baru"}" (${batchWeight || "25"} kg) siap dikirim ke antrean kurasi.`
    );
  };

  return (
    <>
      {/* Modal: Tambah Batch Bahan */}
      <GlassModal
        isOpen={activeModal === "add-batch"}
        onClose={handleClose}
        title="Tambah Batch Bahan"
        description="Catat batch bahan pangan berlebih baru dari mitra atau relawan."
      >
        {submittedNotice ? (
          <div className="rounded-2xl bg-[#E6F4EA] p-4 text-sm text-[#1E6B43]">
            <p className="font-semibold flex items-center gap-2">
              <Check className="h-4 w-4" aria-hidden="true" />
              Berhasil Disiapkan
            </p>
            <p className="mt-1">{submittedNotice}</p>
            <div className="mt-4 flex justify-end">
              <GlassButton
                variant="primary"
                onClick={handleClose}
                className="min-h-[44px] px-5 py-2 text-sm"
              >
                Selesai
              </GlassButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBatchSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="batch-name-input"
                className="block text-xs font-semibold text-[#111111] mb-1.5"
              >
                Nama Bahan Pangan
              </label>
              <input
                id="batch-name-input"
                type="text"
                required
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="Contoh: Roti Tawar Gandum Utuh"
                className="h-11 w-full rounded-full bg-white/90 px-4 text-sm text-[#111111] border border-[#EAEAEA] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="batch-weight-input"
                  className="block text-xs font-semibold text-[#111111] mb-1.5"
                >
                  Estimasi Berat (kg)
                </label>
                <input
                  id="batch-weight-input"
                  type="number"
                  min="1"
                  required
                  value={batchWeight}
                  onChange={(e) => setBatchWeight(e.target.value)}
                  placeholder="25"
                  className="h-11 w-full rounded-full bg-white/90 px-4 text-sm text-[#111111] border border-[#EAEAEA] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="batch-source-select"
                  className="block text-xs font-semibold text-[#111111] mb-1.5"
                >
                  Sumber Mitra
                </label>
                <select
                  id="batch-source-select"
                  className="h-11 w-full rounded-full bg-white/90 px-4 text-sm text-[#111111] border border-[#EAEAEA] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
                >
                  <option>Bakery &amp; Pastry</option>
                  <option>Restoran / Kafe</option>
                  <option>Ritel / Supermarket</option>
                  <option>Petani / Pasar Induk</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <GlassButton
                variant="outline"
                onClick={handleClose}
                className="min-h-[44px] px-5 py-2 text-sm"
              >
                Batal
              </GlassButton>
              <GlassButton
                type="submit"
                variant="primary"
                className="min-h-[44px] px-5 py-2 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Simpan Batch</span>
              </GlassButton>
            </div>
          </form>
        )}
      </GlassModal>

      {/* Modal: Unduh Rekap */}
      <GlassModal
        isOpen={activeModal === "download-recap"}
        onClose={handleClose}
        title="Unduh Rekap Dampak"
        description="Pilih format berkas rekap penyelamatan pangan nasional."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            {(["PDF", "CSV", "XLSX"] as const).map((fmt) => (
              <GlassButton
                key={fmt}
                variant={exportFormat === fmt ? "primary" : "outline"}
                onClick={() => setExportFormat(fmt)}
                className="min-h-[44px] text-xs sm:text-sm"
              >
                {fmt}
              </GlassButton>
            ))}
          </div>

          <div className="rounded-2xl bg-white/80 p-4 border border-[#EAEAEA] text-xs text-[#6B6B6B] space-y-1">
            <p className="font-semibold text-[#111111]">Ringkasan Berkas</p>
            <p>
              Periode: Januari &ndash; Juni &bull; Total:{" "}
              {formatNumberID(IMPACT_BANNER_DATA.savedKg)} kg makanan
              diselamatkan.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <GlassButton
              variant="outline"
              onClick={handleClose}
              className="min-h-[44px] px-5 py-2 text-sm"
            >
              Tutup
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={handleClose}
              className="min-h-[44px] px-5 py-2 text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh {exportFormat}</span>
            </GlassButton>
          </div>
        </div>
      </GlassModal>

      {/* Modal: Lihat Laporan */}
      <GlassModal
        isOpen={activeModal === "view-report"}
        onClose={handleClose}
        title="Laporan Capaian SDG 12.3"
        description="Ikhtisar penyelamatan pangan nasional dan kontribusi ekonomi sirkular."
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-2xl bg-[#E6F4EA] p-4 text-[#1E6B43]">
            <p className="text-xs font-bold uppercase tracking-wider">
              Akumulasi Nasional
            </p>
            <p className="mt-1 text-2xl font-bold">
              {formatNumberID(IMPACT_BANNER_DATA.savedKg)} kg &middot;{" "}
              {IMPACT_BANNER_DATA.savedRupiahLabel}
            </p>
          </div>
          <p className="text-xs sm:text-sm text-[#6B6B6B] leading-relaxed">
            Pengurangan limbah pangan tercatat sebesar{" "}
            <strong className="text-[#111111]">48%</strong> dibanding kuartal
            sebelumnya dengan kontribusi 214 mitra usaha terverifikasi.
          </p>
          <div className="flex justify-end pt-2">
            <GlassButton
              variant="primary"
              onClick={handleClose}
              className="min-h-[44px] px-5 py-2 text-sm"
            >
              Tutup
            </GlassButton>
          </div>
        </div>
      </GlassModal>

      {/* Modal: Mobile Search */}
      <GlassModal
        isOpen={activeModal === "mobile-search"}
        onClose={handleClose}
        title="Pencarian Cepat"
        description="Cari bahan, resep, pengguna, atau laporan di panel admin."
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6B6B]"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari bahan, resep, pengguna, atau laporan..."
            aria-label="Cari bahan, resep, pengguna, atau laporan"
            className="h-11 w-full rounded-full bg-white pl-10 pr-4 text-sm text-[#111111] border border-[#EAEAEA] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <GlassButton
            variant="primary"
            onClick={handleClose}
            className="min-h-[44px] px-5 py-2 text-sm"
          >
            Terapkan
          </GlassButton>
        </div>
      </GlassModal>

      {/* Modal: Notifikasi / Riwayat */}
      <GlassModal
        isOpen={activeModal === "notifications"}
        onClose={handleClose}
        title="Notifikasi & Pembaruan"
        description="Aktivitas komunitas terbaru yang memerlukan perhatian admin."
      >
        <ul className="space-y-2.5">
          {ACTIVITY_FEED_ITEMS.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl bg-white/85 p-3.5 border border-[#EAEAEA] flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#111111]">
                  {item.title}
                </p>
                <p className="text-xs text-[#6B6B6B]">{item.subtitle}</p>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-[#6B6B6B] whitespace-nowrap">
                {item.timeAgo}
              </span>
            </li>
          ))}
        </ul>
      </GlassModal>

      {/* Modal: Tema */}
      <GlassModal
        isOpen={activeModal === "theme-notice"}
        onClose={handleClose}
        title="Tema Tampilan"
        description="Panel admin Food Rescue menggunakan tema terang standar untuk keterbacaan optimal."
      >
        <div className="flex justify-end">
          <GlassButton
            variant="primary"
            onClick={handleClose}
            className="min-h-[44px] px-5 py-2 text-sm"
          >
            Mengerti
          </GlassButton>
        </div>
      </GlassModal>
    </>
  );
}
