"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  Clock,
  ClipboardCheck,
  Search,
  AlertCircle,
} from "lucide-react";
import { FoodImage } from "@/components/ui/FoodImage";
import {
  KATEGORI_LABEL,
  type ResepKategori,
  type ResepKesulitan,
  type ResepStatus,
} from "@/lib/resep-schema";

export interface AdminResepItem {
  id: string;
  slug: string;
  nama: string;
  bahan_sumber: string;
  kategori: ResepKategori;
  deskripsi: string;
  durasi_menit: number;
  kesulitan: ResepKesulitan;
  porsi: number;
  bahan: string[];
  langkah: string[];
  foto_url: string | null;
  status: ResepStatus;
  catatan_admin: string | null;
  created_at: string;
  pembuat_nama?: string | null;
  pembuat_usaha?: string | null;
  nama_pembuat?: string | null;
  nama_usaha?: string | null;
}

interface AdminResepClientProps {
  items: AdminResepItem[];
  activeStatus: ResepStatus;
  counts: Record<ResepStatus, number>;
  loadError?: string | null;
}

function formatDurasi(menit: number): string {
  const safe = Math.max(1, Math.round(menit || 1));
  if (safe >= 1440 && safe % 1440 === 0) {
    return `${safe / 1440} hari`;
  }
  if (safe >= 60 && safe % 60 === 0) {
    return `${safe / 60} jam`;
  }
  return `${safe} menit`;
}

function formatWaktuRelatif(iso: string): string {
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const rtf = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });
    if (diffMin < 1) return "baru saja";
    if (diffMin < 60) return rtf.format(-diffMin, "minute");
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return rtf.format(-diffHour, "hour");
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 30) return rtf.format(-diffDay, "day");
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export const AdminResepClient: React.FC<AdminResepClientProps> = ({
  items,
  activeStatus,
  counts,
  loadError = null,
}) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    items[0]?.id ?? null
  );
  const [rejectOpenId, setRejectOpenId] = useState<string | null>(null);
  const [catatanMap, setCatatanMap] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, { type: "ok" | "err"; text: string }>
  >({});

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const nama = item.nama.toLowerCase();
      const pembuat = (
        item.pembuat_nama ||
        item.nama_pembuat ||
        ""
      ).toLowerCase();
      return nama.includes(q) || pembuat.includes(q);
    });
  }, [items, searchQuery]);

  const selectedItem =
    filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null;

  const submitModerasi = async (
    id: string,
    status: "disetujui" | "ditolak",
    catatan = ""
  ) => {
    if (loadingId) return;

    if (status === "ditolak" && catatan.trim().length < 5) {
      setFeedbackMap((prev) => ({
        ...prev,
        [id]: {
          type: "err",
          text: "Catatan penolakan wajib diisi minimal 5 karakter.",
        },
      }));
      return;
    }

    setLoadingId(id);
    setFeedbackMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      const res = await fetch("/api/admin/resep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, catatan: catatan.trim() }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedbackMap((prev) => ({
          ...prev,
          [id]: {
            type: "err",
            text:
              typeof json.error === "string"
                ? json.error
                : "Gagal memproses moderasi.",
          },
        }));
        setLoadingId(null);
        return;
      }

      setFeedbackMap((prev) => ({
        ...prev,
        [id]: {
          type: "ok",
          text:
            status === "disetujui"
              ? "Resep disetujui."
              : "Resep ditolak dengan catatan.",
        },
      }));
      setRejectOpenId(null);
      setLoadingId(null);
      router.refresh();
    } catch {
      setFeedbackMap((prev) => ({
        ...prev,
        [id]: {
          type: "err",
          text: "Terjadi gangguan jaringan. Coba lagi.",
        },
      }));
      setLoadingId(null);
    }
  };

  const tabs: { key: ResepStatus; label: string }[] = [
    { key: "menunggu", label: `Menunggu (${counts.menunggu})` },
    { key: "disetujui", label: `Disetujui (${counts.disetujui})` },
    { key: "ditolak", label: `Ditolak (${counts.ditolak})` },
  ];

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
          Antrean Moderasi Resep
        </h1>
        <p className="text-sm text-muted mt-1">
          Tinjau resep kiriman pengguna sebelum tampil di katalog publik.
        </p>
      </div>

      {/* Error Muat Data */}
      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#111111] bg-white px-5 py-4 text-[#111111] flex items-center gap-3 text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Kotak Daftar Periksa Admin */}
      <div className="bg-white rounded-[24px] border border-black/[0.08] p-5 shadow-sm">
        <div className="flex items-center gap-2 font-extrabold text-sm text-[#133E2B] mb-2">
          <ClipboardCheck className="w-4 h-4" />
          <span>Daftar periksa admin</span>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm text-[#111111] list-disc pl-5">
          <li>Bahan layak pangan</li>
          <li>Langkah jelas dan aman (suhu/kematangan)</li>
          <li>Tidak ada klaim kesehatan menyesatkan</li>
          <li>Bukan konten tidak pantas</li>
        </ul>
      </div>

      {/* Tab Status & Pencarian */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter status resep"
        >
          {tabs.map((t) => {
            const isActive = activeStatus === t.key;
            return (
              <Link
                key={t.key}
                href={`/dashboard/admin/resep?status=${t.key}`}
                role="tab"
                aria-selected={isActive}
                className={`min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold inline-flex items-center transition-all border ${
                  isActive
                    ? "bg-[#133E2B] text-white border-[#133E2B]"
                    : "bg-white text-[#111111] border-black/15 hover:border-[#133E2B]"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari resep atau pembuat…"
            aria-label="Cari resep atau pembuat"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-full bg-white border border-black/15 text-base sm:text-sm text-[#111111] placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-[#133E2B]/25"
          />
        </div>
      </div>

      {/* Layout 2 Kolom: Antrean Kiri + Detail Kanan */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-10 text-center shadow-sm">
          <Clock className="w-8 h-8 text-[#133E2B] mx-auto mb-3" />
          <p className="font-bold text-base text-[#111111]">
            {searchQuery.trim()
              ? "Tidak ada resep yang cocok dengan pencarian."
              : activeStatus === "menunggu"
              ? "Tidak ada resep yang menunggu"
              : `Tidak ada resep berstatus ${activeStatus}.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kolom Kiri: Daftar Antrean */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {filteredItems.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const pembuatNama =
                item.pembuat_nama || item.nama_pembuat || "Pengguna";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-[22px] p-4 border transition-all flex items-center gap-3.5 min-h-[76px] ${
                    isSelected
                      ? "bg-[#E8F5EC] border-[#133E2B] shadow-sm"
                      : "bg-white border-black/[0.08] hover:border-[#133E2B]/40"
                  }`}
                >
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-[#133E2B]">
                    <FoodImage
                      src={item.foto_url || ""}
                      alt={item.nama}
                      sizes="64px"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-extrabold text-sm sm:text-base text-[#111111] truncate">
                      {item.nama}
                    </h2>
                    <p className="text-xs text-muted truncate mt-0.5">
                      {pembuatNama} &middot; {formatWaktuRelatif(item.created_at)}
                    </p>
                    <span className="inline-block mt-1.5 text-[11px] font-bold text-[#133E2B]">
                      {KATEGORI_LABEL[item.kategori] || item.kategori}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Kolom Kanan: Detail Pengajuan */}
          {selectedItem && (
            <div className="lg:col-span-7 bg-white rounded-[28px] border border-black/[0.08] p-5 sm:p-7 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#133E2B]">
                  Detail Pengajuan
                </span>
                <span className="text-xs text-muted">
                  {formatWaktuRelatif(selectedItem.created_at)}
                </span>
              </div>

              {/* Foto */}
              <div className="relative w-full h-52 sm:h-64 rounded-2xl overflow-hidden bg-[#133E2B]">
                <FoodImage
                  src={selectedItem.foto_url || ""}
                  alt={selectedItem.nama}
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>

              {/* Info Utama */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold border border-[#133E2B] text-[#133E2B]">
                    {KATEGORI_LABEL[selectedItem.kategori] ||
                      selectedItem.kategori}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                    {formatDurasi(selectedItem.durasi_menit)}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                    {selectedItem.kesulitan}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                    {selectedItem.porsi} porsi
                  </span>
                </div>

                <h3 className="text-xl font-extrabold text-[#111111] leading-snug">
                  {selectedItem.nama}
                </h3>

                <p className="text-xs sm:text-sm text-muted">
                  Pembuat:{" "}
                  <span className="font-bold text-[#111111]">
                    {selectedItem.pembuat_nama ||
                      selectedItem.nama_pembuat ||
                      "Pengguna"}
                  </span>
                  {selectedItem.pembuat_usaha || selectedItem.nama_usaha
                    ? ` (${
                        selectedItem.pembuat_usaha || selectedItem.nama_usaha
                      })`
                    : ""}{" "}
                  &middot; Bahan sisa:{" "}
                  <span className="font-semibold text-[#111111]">
                    {selectedItem.bahan_sumber}
                  </span>
                </p>

                <p className="text-sm text-[#111111] leading-relaxed">
                  {selectedItem.deskripsi}
                </p>
              </div>

              {/* Bahan & Langkah */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-black/[0.06]">
                <div>
                  <h4 className="text-sm font-extrabold text-[#133E2B] mb-2">
                    Bahan-bahan
                  </h4>
                  <ul className="list-disc pl-5 flex flex-col gap-1 text-sm text-[#111111]">
                    {(selectedItem.bahan || []).map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#133E2B] mb-2">
                    Langkah-langkah
                  </h4>
                  <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-sm text-[#111111]">
                    {(selectedItem.langkah || []).map((l, idx) => (
                      <li key={idx}>{l}</li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Catatan Admin jika Ditolak */}
              {selectedItem.status === "ditolak" &&
                selectedItem.catatan_admin && (
                  <div className="rounded-2xl border border-[#111111] px-4 py-3 text-sm text-[#111111]">
                    <span className="font-bold">Catatan admin: </span>
                    <span>{selectedItem.catatan_admin}</span>
                  </div>
                )}

              {/* Feedback Inline */}
              {feedbackMap[selectedItem.id] && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-2xl px-4 py-3 text-sm font-semibold border ${
                    feedbackMap[selectedItem.id].type === "ok"
                      ? "bg-[#E8F5EC] border-[#133E2B]/30 text-[#133E2B]"
                      : "bg-white border-[#111111] text-[#111111]"
                  }`}
                >
                  {feedbackMap[selectedItem.id].text}
                </div>
              )}

              {/* Tombol Moderasi */}
              <div className="pt-3 border-t border-black/[0.06] flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={loadingId !== null}
                    onClick={() =>
                      submitModerasi(selectedItem.id, "disetujui")
                    }
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#133E2B] hover:bg-[#0F4D2E] text-white text-sm font-bold transition-colors disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {loadingId === selectedItem.id ? "Memproses…" : "Setujui"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={loadingId !== null}
                    onClick={() =>
                      setRejectOpenId(
                        rejectOpenId === selectedItem.id
                          ? null
                          : selectedItem.id
                      )
                    }
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full border border-[#111111] text-[#111111] hover:bg-black/5 text-sm font-bold transition-colors disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                    <span>Tolak</span>
                  </button>
                </div>

                {rejectOpenId === selectedItem.id && (
                  <div className="rounded-2xl border border-black/15 p-4 flex flex-col gap-3 bg-surface">
                    <label
                      htmlFor={`catatan-${selectedItem.id}`}
                      className="text-xs sm:text-sm font-bold text-[#111111]"
                    >
                      Alasan penolakan (wajib minimal 5 karakter)
                    </label>
                    <textarea
                      id={`catatan-${selectedItem.id}`}
                      rows={2}
                      maxLength={300}
                      value={catatanMap[selectedItem.id] ?? ""}
                      onChange={(e) =>
                        setCatatanMap((prev) => ({
                          ...prev,
                          [selectedItem.id]: e.target.value,
                        }))
                      }
                      placeholder="Jelaskan bagian yang perlu diperbaiki pengguna..."
                      className="w-full rounded-2xl bg-white px-4 py-3 text-base sm:text-sm text-[#111111] border border-black/15 focus:outline-none focus:ring-2 focus:ring-[#133E2B]/25"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectOpenId(null)}
                        disabled={loadingId !== null}
                        className="min-h-[44px] px-4 py-2 rounded-full border border-black/15 text-xs font-bold text-[#111111] hover:bg-black/5"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={loadingId !== null}
                        onClick={() =>
                          submitModerasi(
                            selectedItem.id,
                            "ditolak",
                            catatanMap[selectedItem.id] ?? ""
                          )
                        }
                        className="min-h-[44px] px-5 py-2 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-black/85 disabled:opacity-50"
                      >
                        {loadingId === selectedItem.id
                          ? "Mengirim…"
                          : "Kirim Penolakan"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
