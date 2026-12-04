"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import {
  FilterBar,
  MetricCard,
  SectionCard,
  SemanticBadge,
} from "@/components/admin/ui/AdminSystem";
import { useAdminStore } from "@/lib/admin/admin-store";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface SafetyReportItem {
  id: string;
  category: "Keamanan Pangan" | "Kesalahan AI" | "Pelanggaran Usaha";
  title: string;
  reporter: string;
  target: string;
  createdAt: string;
  status: "Baru" | "Ditinjau" | "Selesai";
  note?: string;
}

const INITIAL_REPORTS: SafetyReportItem[] = [
  {
    id: "RPT-001",
    category: "Keamanan Pangan",
    title: "Rekomendasi fermentasi kulit nanas melewati batas suhu aman",
    reporter: "Dr. Rina Kusuma",
    target: "Resep Tepache Kulit Nanas",
    createdAt: "Hari ini, 10:15 WIB",
    status: "Baru",
  },
  {
    id: "RPT-002",
    category: "Kesalahan AI",
    title: "Estimasi umur simpan daging ayam mentah tertulis 5 hari suhu ruang",
    reporter: "Budi Santoso",
    target: "Asisten Rekomendasi AI #412",
    createdAt: "Kemarin, 16:40 WIB",
    status: "Ditinjau",
  },
  {
    id: "RPT-003",
    category: "Pelanggaran Usaha",
    title: "Dokumen NIB mitra tidak sesuai dengan alamat gerai",
    reporter: "Tim Verifikasi Regional",
    target: "Warung Lestari Cabang Timur",
    createdAt: "28 Nov 2026, 09:20 WIB",
    status: "Baru",
  },
];

export function DemoReportsPage() {
  const { addAuditLog } = useAdminStore();
  const { showToast } = useToast();

  const [reports, setReports] = useState<SafetyReportItem[]>(INITIAL_REPORTS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Semua" | SafetyReportItem["status"]>("Semua");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== "Semua" && r.status !== statusFilter) return false;
      if (!q) return true;
      return `${r.title} ${r.target} ${r.category} ${r.reporter}`.toLowerCase().includes(q);
    });
  }, [reports, search, statusFilter]);

  const resolveReport = (id: string, nextStatus: SafetyReportItem["status"]) => {
    const target = reports.find((r) => r.id === id);
    if (!target) return;
    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: nextStatus,
              note:
                nextStatus === "Selesai"
                  ? "Ditindaklanjuti & ditandai selesai oleh admin."
                  : "Sedang dalam pemeriksaan kurator.",
            }
          : r
      )
    );
    addAuditLog(`Menandai laporan ${nextStatus}`, `${target.id} - ${target.title}`, "system");
    showToast({ message: `Laporan ${target.id} diperbarui ke ${nextStatus}.`, tone: "success" });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Laporan Pengguna & Keamanan"
        sdgBadge="Moderasi Keamanan • Data contoh"
        title="Antrean Laporan Pengguna & Keamanan"
        description="Tinjau laporan keamanan pangan, kesalahan rekomendasi AI, dan pelanggaran mitra usaha."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricCard
          label="Laporan Baru"
          value={String(reports.filter((r) => r.status === "Baru").length)}
          unit="tiket"
          tone="danger"
          tooltip="Laporan masuk yang belum ditinjau admin (Data contoh)."
        />
        <MetricCard
          label="Sedang Ditinjau"
          value={String(reports.filter((r) => r.status === "Ditinjau").length)}
          unit="tiket"
          tone="warning"
          tooltip="Laporan dalam pemeriksaan kurator atau tim verifikasi."
        />
        <MetricCard
          label="Diselesaikan"
          value={String(reports.filter((r) => r.status === "Selesai").length)}
          unit="tiket"
          tone="success"
          tooltip="Laporan yang telah ditutup dengan tindakan korektif."
        />
      </div>

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari judul laporan, pelapor, atau target..."
        onReset={() => {
          setSearch("");
          setStatusFilter("Semua");
        }}
      >
        <select
          aria-label="Filter status laporan"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "Semua" | SafetyReportItem["status"])}
          className="h-[34px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
        >
          <option value="Semua">Semua Status</option>
          <option value="Baru">Baru</option>
          <option value="Ditinjau">Ditinjau</option>
          <option value="Selesai">Selesai</option>
        </select>
      </FilterBar>

      <SectionCard title="Daftar Antrean Laporan">
        <div className="space-y-2.5">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)]/70 p-3 text-[12px]"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SemanticBadge tone={r.category === "Keamanan Pangan" ? "danger" : r.category === "Kesalahan AI" ? "warning" : "info"}>
                    <ShieldAlert className="h-3 w-3" />
                    {r.category}
                  </SemanticBadge>
                  <SemanticBadge tone={r.status === "Selesai" ? "success" : r.status === "Ditinjau" ? "warning" : "danger"}>
                    {r.status}
                  </SemanticBadge>
                  <span className="text-[11px] text-muted">{r.id} &bull; {r.createdAt}</span>
                </div>
                <p className="font-semibold text-ink">{r.title}</p>
                <p className="text-[11.5px] text-muted">
                  Pelapor: {r.reporter} &bull; Target: <strong className="text-ink">{r.target}</strong>
                </p>
                {r.note ? <p className="text-[11px] text-[#1E6B43]">{r.note}</p> : null}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {r.status !== "Ditinjau" && r.status !== "Selesai" ? (
                  <GlassButton
                    variant="outline"
                    onClick={() => resolveReport(r.id, "Ditinjau")}
                    className="h-[30px] px-2.5 text-[11.5px]"
                  >
                    Tinjau
                  </GlassButton>
                ) : null}
                {r.status !== "Selesai" ? (
                  <GlassButton
                    variant="primary"
                    onClick={() => resolveReport(r.id, "Selesai")}
                    className="h-[30px] px-3 text-[11.5px]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Selesaikan
                  </GlassButton>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
