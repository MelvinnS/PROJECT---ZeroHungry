"use client";

import React, { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { buildRecapCsv } from "@/lib/admin/dashboard-data";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface ExportRecapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PERIOD_OPTIONS = [
  "7 hari terakhir",
  "30 hari terakhir",
  "Kuartal ini",
  "Kustom",
] as const;

export function ExportRecapModal({ isOpen, onClose }: ExportRecapModalProps) {
  const { showToast } = useToast();
  const [period, setPeriod] = useState<(typeof PERIOD_OPTIONS)[number]>(
    "30 hari terakhir"
  );
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = () => {
    setIsDownloading(true);
    window.setTimeout(() => {
      const csv = buildRecapCsv(period);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rekap-food-rescue-${period
        .toLowerCase()
        .replace(/\s+/g, "-")}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setIsDownloading(false);
      onClose();
      showToast({
        message: `Rekap CSV (${period}) berhasil diunduh.`,
        tone: "success",
      });
    }, 550);
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      title="Unduh Rekap Dampak"
      description="Pilih rentang periode untuk menghasilkan berkas CSV rekap penyelamatan pangan."
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <GlassButton
            variant="outline"
            onClick={onClose}
            className="min-h-[44px] px-5 text-sm"
          >
            Batal
          </GlassButton>
          <GlassButton
            variant="primary"
            disabled={isDownloading}
            onClick={handleDownload}
            className="min-h-[44px] px-5 text-sm"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isDownloading ? "Menyiapkan CSV..." : "Unduh CSV"}</span>
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold text-ink mb-2">Pilih Periode</p>
          <div className="grid grid-cols-2 gap-2.5">
            {PERIOD_OPTIONS.map((opt) => (
              <GlassButton
                key={opt}
                variant={period === opt ? "primary" : "outline"}
                onClick={() => setPeriod(opt)}
                className="min-h-[44px] text-xs sm:text-sm"
              >
                {opt}
              </GlassButton>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-bg-card p-4 text-xs text-muted space-y-1">
          <p className="font-semibold text-ink">Format Berkas: CSV (UTF-8)</p>
          <p>
            Berisi ringkasan Total Pengguna, Aktif Hari Ini, Resep, Mitra
            Terverifikasi, dan Total Pangan Diselamatkan.
          </p>
        </div>
      </div>
    </GlassModal>
  );
}
