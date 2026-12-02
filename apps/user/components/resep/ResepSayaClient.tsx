"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Clock,
  Check,
  X,
  BookOpenText,
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";
import { FoodImage } from "@/components/ui/FoodImage";
import {
  KATEGORI_LABEL,
  type ResepPenggunaRecord,
} from "@/lib/resep-schema";

interface ResepSayaClientProps {
  initialItems: ResepPenggunaRecord[];
  kirimOk?: boolean;
}

function formatTanggal(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export const ResepSayaClient: React.FC<ResepSayaClientProps> = ({
  initialItems,
  kirimOk = false,
}) => {
  const router = useRouter();
  const [items, setItems] = useState<ResepPenggunaRecord[]>(initialItems);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/resep?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setStatusMessage(
          typeof json.error === "string"
            ? json.error
            : "Gagal menghapus resep."
        );
        setDeletingId(null);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      setStatusMessage("Resep berhasil dihapus.");
      router.refresh();
    } catch {
      setStatusMessage("Terjadi gangguan jaringan saat menghapus resep.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
            Resep Saya
          </h1>
          <p className="text-sm text-muted mt-1">
            Kelola resep olahan bahan sisa yang kamu kirim ke katalog.
          </p>
        </div>

        <Link
          href="/dashboard/resep/baru"
          className="inline-flex items-center justify-center gap-2 bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-bold px-5 py-3 rounded-full text-sm transition-all min-h-[44px] shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tulis Resep Baru</span>
        </Link>
      </div>

      {/* Banner Sukses Kirim */}
      {kirimOk && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-[#E8F5EC] border border-[#133E2B]/25 px-4 py-3.5 text-[#133E2B] flex items-center gap-3 text-sm font-semibold"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Resep terkirim. Menunggu peninjauan admin.</span>
        </div>
      )}

      {/* Pesan Status Hapus */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-white border border-black/15 px-4 py-3 text-[#111111] text-sm font-semibold"
        >
          {statusMessage}
        </div>
      )}

      {/* Daftar Resep atau Empty State */}
      {items.length === 0 ? (
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-8 sm:p-12 text-center flex flex-col items-center justify-center shadow-sm">
          <div className="w-14 h-14 rounded-full bg-[#133E2B] text-white flex items-center justify-center mb-4">
            <BookOpenText className="w-7 h-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-[#111111] mb-1.5">
            Belum ada resep
          </h2>
          <p className="text-sm text-muted max-w-sm mb-6">
            Bagikan resep olahan bahan sisa andalanmu agar bisa menginspirasi pengguna lain.
          </p>
          {/* <Link
            href="/dashboard/resep/baru"
            className="inline-flex items-center gap-2 bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-bold px-6 py-3 rounded-full text-sm min-h-[44px] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Tulis Resep Pertama</span>
          </Link> */}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {items.map((item) => {
            const canEdit =
              item.status === "menunggu" || item.status === "ditolak";
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;

            return (
              <article
                key={item.id}
                className="bg-white rounded-[24px] border border-black/[0.08] p-4 sm:p-5 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-start gap-4">
                  {/* Foto */}
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden shrink-0 bg-[#133E2B]">
                    <FoodImage
                      src={item.foto_url || ""}
                      alt={item.nama}
                      sizes="96px"
                    />
                  </div>

                  {/* Info Utama */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      {item.status === "menunggu" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-[#133E2B] text-[#133E2B] bg-white">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Menunggu</span>
                        </span>
                      )}
                      {item.status === "disetujui" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#133E2B] text-white">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Disetujui</span>
                        </span>
                      )}
                      {item.status === "ditolak" && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#111111] text-white">
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ditolak</span>
                        </span>
                      )}
                    </div>

                    <h2 className="font-extrabold text-base sm:text-lg text-[#111111] leading-snug truncate">
                      {item.nama}
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      {KATEGORI_LABEL[item.kategori]} &middot;{" "}
                      {formatTanggal(item.created_at)}
                    </p>
                  </div>
                </div>

                {/* Catatan Admin jika Ditolak */}
                {item.status === "ditolak" && item.catatan_admin && (
                  <div className="rounded-2xl border border-[#111111] bg-white px-4 py-3 text-xs sm:text-sm text-[#111111]">
                    <span className="font-bold">Catatan admin: </span>
                    <span>{item.catatan_admin}</span>
                  </div>
                )}

                {/* Link ke Katalog jika Disetujui */}
                {item.status === "disetujui" && (
                  <div>
                    <Link
                      href={`/katalog/${item.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#133E2B] hover:underline min-h-[44px]"
                    >
                      <span>Lihat di Katalog</span>
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                )}

                {/* Aksi: Ubah & Hapus */}
                <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2 mt-auto">
                  {canEdit ? (
                    <Link
                      href={`/dashboard/resep/${item.id}/edit`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-[#133E2B] text-[#133E2B] text-xs font-bold hover:bg-[#E8F5EC] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Ubah</span>
                    </Link>
                  ) : (
                    <span />
                  )}

                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isDeleting}
                        className="min-h-[44px] px-4 py-2 rounded-full border border-black/15 text-[#111111] text-xs font-bold hover:bg-black/5"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={isDeleting}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-black/85 disabled:opacity-50"
                      >
                        {isDeleting ? "Menghapus…" : "Ya, Hapus"}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Hapus resep ${item.nama}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-black/20 text-[#111111] text-xs font-bold hover:bg-black/5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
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
