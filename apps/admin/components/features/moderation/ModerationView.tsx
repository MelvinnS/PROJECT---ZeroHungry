"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  MapPin,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FoodImage } from "@/components/ui/FoodImage";
import { INITIAL_MODERATION_QUEUE } from "@/lib/mock-core";
import { LABEL_ALAT, LABEL_ROLE, formatRupiah } from "@/lib/format";
import type { ModerasiItem } from "@/lib/types";

export const ModerationView: React.FC = () => {
  const [queue, setQueue] = useState<ModerasiItem[]>(INITIAL_MODERATION_QUEUE);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_MODERATION_QUEUE[0].id);
  const [statusFilter, setStatusFilter] = useState<
    "semua" | "menunggu" | "revisi" | "disetujui"
  >("semua");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.filter((item) => {
      if (statusFilter !== "semua" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        item.pengirim.toLowerCase().includes(q) ||
        item.kode.toLowerCase().includes(q)
      );
    });
  }, [queue, statusFilter, search]);

  const selected = queue.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  const updateNote = (id: string, note: string) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, catatanModerator: note } : item))
    );
  };

  const toggleChecklist = (id: string, idx: number) => {
    setQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              checklistKeamanan: item.checklistKeamanan.map((c, i) =>
                i === idx ? { ...c, aman: !c.aman } : c
              ),
            }
          : item
      )
    );
  };

  const handleDecision = (id: string, nextStatus: "disetujui" | "revisi" | "ditolak") => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    const label =
      nextStatus === "disetujui"
        ? "Kiriman disetujui & dipublikasikan ke katalog!"
        : "Permintaan revisi dikirimkan ke pengirim.";
    notify(label);
  };

  const pendingCount = queue.filter((q) => q.status === "menunggu").length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF6E7] dark:bg-amber-950/70 text-[#B87A00] dark:text-amber-300 text-xs font-semibold">
            {pendingCount} Kiriman Menunggu Review
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Antrean Moderasi Konten & Kiriman Pengguna
          </h1>
          <p className="text-sm text-[#64748B] dark:text-emerald-200/75 max-w-2xl">
            Kurasi resep olahan dan laporan bahan dari UMKM, petani, serta komunitas sebelum tampil
            ke publik.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/50 px-4 py-3 flex items-center gap-3 self-start">
          <Clock className="w-5 h-5 text-[#15803D] dark:text-emerald-400" />
          <div className="text-xs">
            <p className="text-[#64748B] dark:text-emerald-200/70">SLA Kurasi Rata-rata</p>
            <p className="font-bold text-[#111827] dark:text-white">1 Jam 15 Menit</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "semua", label: "Semua Antrean" },
              { id: "menunggu", label: "Menunggu Review" },
              { id: "revisi", label: "Perlu Revisi" },
              { id: "disetujui", label: "Disetujui" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                  : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, kode, atau pengirim..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs"
          />
        </div>
      </Card>

      {/* Split View: Queue List (Left 7 cols) + Preview Desk (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3.5">
          {filtered.map((item) => {
            const isSelected = selected?.id === item.id;
            return (
              <Card
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`p-4 cursor-pointer transition-all ${
                  isSelected
                    ? "ring-2 ring-[#14532D] dark:ring-emerald-400 bg-[#F0FDF4]/60 dark:bg-[#142D1F]"
                    : "hover:border-[#15803D]/50"
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative w-full sm:w-32 h-28 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                    <FoodImage src={item.gambar} alt={item.judul} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#64748B] dark:text-emerald-300/70">
                        {item.kode} · {item.kategori}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h2 className="text-base font-bold text-[#111827] dark:text-white">
                      {item.judul}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-emerald-200/75">
                      <span>
                        Pengirim: <strong className="text-[#111827] dark:text-white">{item.pengirim}</strong>{" "}
                        ({LABEL_ROLE[item.rolePengirim]})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {item.daerah}
                      </span>
                      <span>· {item.waktuSubmit}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <StatusBadge status={item.aman_dikonsumsi} showIcon />
                      <StatusBadge status={item.urgensi} />
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Right Panel: Sticky Curation & Safety Review Desk */}
        {selected && (
          <Card className="lg:col-span-5 overflow-hidden sticky top-24">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:text-emerald-400">
                  Panel Review Moderator · {selected.kode}
                </p>
                <h2 className="text-base font-bold text-[#111827] dark:text-white mt-0.5">
                  {selected.judul}
                </h2>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Banner Photo */}
              <div className="relative h-44 w-full rounded-xl overflow-hidden">
                <FoodImage src={selected.gambar} alt={selected.judul} />
              </div>

              {/* Metrics Ribbon */}
              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                  <p className="text-[#64748B]">Durasi</p>
                  <p className="font-bold mt-0.5">{selected.durasiMenit} mnt</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                  <p className="text-[#64748B]">Biaya</p>
                  <p className="font-bold mt-0.5">{formatRupiah(selected.estimasiBiayaRp)}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                  <p className="text-[#64748B]">Porsi & Alat</p>
                  <p className="font-bold mt-0.5">
                    {selected.estimasiPorsi} porsi · {selected.alat.map((a) => LABEL_ALAT[a]).join(", ")}
                  </p>
                </div>
              </div>

              {/* Bahan & Langkah */}
              <div className="space-y-3 text-xs">
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Bahan Surplus & Pendukung
                  </h3>
                  <ul className="list-disc list-inside space-y-1 text-[#111827] dark:text-emerald-100">
                    {selected.bahan.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                    Langkah Pembuatan
                  </h3>
                  <ol className="list-decimal list-inside space-y-1.5 text-[#111827] dark:text-emerald-100">
                    {selected.langkah.map((l, i) => (
                      <li key={i} className="leading-relaxed">
                        {l}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Sanitasi Box */}
              <div className="rounded-xl bg-[#FEF6E7] dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 p-3.5 text-xs">
                <p className="font-bold text-[#B87A00] dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Catatan Sanitasi Pangan
                </p>
                <p className="text-[#111827] dark:text-amber-100/90 mt-1 leading-relaxed">
                  {selected.catatanSanitasi}
                </p>
              </div>

              {/* Checklist Keamanan Pangan */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                  Checklist Keamanan Pangan
                </h3>
                <div className="space-y-1.5">
                  {selected.checklistKeamanan.map((chk, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={chk.aman}
                        onChange={() => toggleChecklist(selected.id, idx)}
                        className="accent-[#14532D] w-4 h-4"
                      />
                      <span className="font-medium text-[#111827] dark:text-emerald-100">
                        {chk.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Catatan Moderator */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Catatan Moderator
                </label>
                <textarea
                  rows={3}
                  value={selected.catatanModerator}
                  onChange={(e) => updateNote(selected.id, e.target.value)}
                  placeholder="Tuliskan catatan review atau alasan revisi..."
                  className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-xs"
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] grid grid-cols-2 gap-3">
              <Button
                variant="danger"
                onClick={() => handleDecision(selected.id, "revisi")}
              >
                <XCircle className="w-4 h-4" />
                Tolak / Minta Revisi
              </Button>
              <Button
                variant="primary"
                onClick={() => handleDecision(selected.id, "disetujui")}
              >
                <CheckCircle2 className="w-4 h-4" />
                Setujui & Publikasikan
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
