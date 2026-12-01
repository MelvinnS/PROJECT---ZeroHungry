"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X, Clock, ClipboardCheck } from "lucide-react";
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
}

function formatDurasi(menit: number): string {
  if (menit >= 1440 && menit % 1440 === 0) {
    return `${menit / 1440} hari`;
  }
  if (menit >= 60 && menit % 60 === 0) {
    return `${menit / 60} jam`;
  }
  return `${menit} menit`;
}

export const AdminResepClient: React.FC<AdminResepClientProps> = ({
  items,
  activeStatus,
}) => {
  const router = useRouter();
  const [rejectOpenId, setRejectOpenId] = useState<string | null>(null);
  const [catatanMap, setCatatanMap] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, { type: "ok" | "err"; text: string }>
  >({});

  const submitModerasi = async (
    id: string,
    status: "disetujui" | "ditolak",
    catatan = ""
  ) => {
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
              ? "Resep disetujui dan masuk katalog."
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
    { key: "menunggu", label: "Menunggu" },
    { key: "disetujui", label: "Disetujui" },
    { key: "ditolak", label: "Ditolak" },
  ];

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
          Moderasi Resep
        </h1>
        <p className="text-sm text-muted mt-1">
          Tinjau resep kiriman pengguna sebelum tampil di katalog publik.
        </p>
      </div>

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

      {/* Tab / Chip Status */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status resep">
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

      {/* Daftar Resep */}
      {items.length === 0 ? (
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-10 text-center shadow-sm">
          <Clock className="w-8 h-8 text-[#133E2B] mx-auto mb-3" />
          <p className="font-bold text-base text-[#111111]">
            Tidak ada resep berstatus {activeStatus}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {items.map((item) => {
            const pembuatNama =
              item.pembuat_nama || item.nama_pembuat || "Pengguna";
            const pembuatUsaha = item.pembuat_usaha || item.nama_usaha || null;
            const isRejectOpen = rejectOpenId === item.id;
            const isLoading = loadingId === item.id;
            const feedback = feedbackMap[item.id];
            const catatan = catatanMap[item.id] ?? "";

            return (
              <article
                key={item.id}
                className="bg-white rounded-[28px] border border-black/[0.08] p-5 sm:p-7 shadow-sm flex flex-col gap-5"
              >
                {/* Header Kartu: Foto + Info Utama */}
                <div className="flex flex-col sm:flex-row gap-5">
                  <div className="relative w-full sm:w-44 h-44 rounded-2xl overflow-hidden shrink-0 bg-[#133E2B]">
                    <FoodImage
                      src={item.foto_url || ""}
                      alt={item.nama}
                      sizes="(max-width: 640px) 100vw, 176px"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-xs font-bold border border-[#133E2B] text-[#133E2B]">
                        {KATEGORI_LABEL[item.kategori] || item.kategori}
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                        {formatDurasi(item.durasi_menit)}
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                        {item.kesulitan}
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold border border-black/15 text-[#111111]">
                        {item.porsi} porsi
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold text-[#111111] leading-snug">
                      {item.nama}
                    </h2>

                    <p className="text-xs sm:text-sm text-muted">
                      Pembuat:{" "}
                      <span className="font-bold text-[#111111]">
                        {pembuatNama}
                      </span>
                      {pembuatUsaha ? ` (${pembuatUsaha})` : ""} &middot; Bahan
                      sisa:{" "}
                      <span className="font-semibold text-[#111111]">
                        {item.bahan_sumber}
                      </span>
                    </p>

                    <p className="text-sm text-[#111111] leading-relaxed">
                      {item.deskripsi}
                    </p>
                  </div>
                </div>

                {/* Daftar Bahan & Langkah */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-black/[0.06]">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#133E2B] mb-2">
                      Bahan-bahan
                    </h3>
                    <ul className="list-disc pl-5 flex flex-col gap-1 text-sm text-[#111111]">
                      {(item.bahan || []).map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#133E2B] mb-2">
                      Langkah-langkah
                    </h3>
                    <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-sm text-[#111111]">
                      {(item.langkah || []).map((l, idx) => (
                        <li key={idx}>{l}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Catatan Admin Sebelumnya jika ada */}
                {item.catatan_admin && (
                  <div className="rounded-2xl border border-[#111111] px-4 py-3 text-sm text-[#111111]">
                    <span className="font-bold">Catatan admin: </span>
                    <span>{item.catatan_admin}</span>
                  </div>
                )}

                {/* Feedback Inline */}
                {feedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`rounded-2xl px-4 py-3 text-sm font-semibold border ${
                      feedback.type === "ok"
                        ? "bg-[#E8F5EC] border-[#133E2B]/30 text-[#133E2B]"
                        : "bg-white border-[#111111] text-[#111111]"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Tombol Moderasi */}
                <div className="pt-3 border-t border-black/[0.06] flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => submitModerasi(item.id, "disetujui")}
                      className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#133E2B] hover:bg-[#0F4D2E] text-white text-sm font-bold transition-colors disabled:opacity-50"
                    >
                      <Check className="w-4 h-4" />
                      <span>{isLoading ? "Memproses…" : "Setujui"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        setRejectOpenId(isRejectOpen ? null : item.id)
                      }
                      className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full border border-[#111111] text-[#111111] hover:bg-black/5 text-sm font-bold transition-colors disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                  </div>

                  {/* Form Catatan Penolakan */}
                  {isRejectOpen && (
                    <div className="rounded-2xl border border-black/15 p-4 flex flex-col gap-3 bg-surface">
                      <label
                        htmlFor={`catatan-${item.id}`}
                        className="text-xs sm:text-sm font-bold text-[#111111]"
                      >
                        Alasan penolakan (wajib minimal 5 karakter)
                      </label>
                      <textarea
                        id={`catatan-${item.id}`}
                        rows={2}
                        maxLength={300}
                        value={catatan}
                        onChange={(e) =>
                          setCatatanMap((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Jelaskan bagian yang perlu diperbaiki pengguna..."
                        className="w-full rounded-2xl bg-white px-4 py-3 text-sm text-[#111111] border border-black/15 focus:outline-none focus:ring-2 focus:ring-[#133E2B]/25"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRejectOpenId(null)}
                          disabled={isLoading}
                          className="min-h-[44px] px-4 py-2 rounded-full border border-black/15 text-xs font-bold text-[#111111] hover:bg-black/5"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() =>
                            submitModerasi(item.id, "ditolak", catatan)
                          }
                          className="min-h-[44px] px-5 py-2 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-black/85 disabled:opacity-50"
                        >
                          {isLoading ? "Mengirim…" : "Kirim Penolakan"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
