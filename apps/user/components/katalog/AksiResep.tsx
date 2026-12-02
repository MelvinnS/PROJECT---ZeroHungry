"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Heart, Bookmark, Share2 } from "lucide-react";
import { getStat, toggleLike, toggleSimpan } from "@/lib/interaksi";

interface AksiResepProps {
  resepId: string | null;
  judul: string;
  pembuatId: string | null;
  currentUserId: string | null;
}

export const AksiResep: React.FC<AksiResepProps> = ({
  resepId,
  judul,
  pembuatId,
  currentUserId,
}) => {
  const router = useRouter();
  const pathname = usePathname();

  const [loadingStat, setLoadingStat] = useState(Boolean(resepId));
  const [jumlahLike, setJumlahLike] = useState(0);
  const [akuLike, setAkuLike] = useState(false);
  const [akuSimpan, setAkuSimpan] = useState(false);

  const [pendingLike, setPendingLike] = useState(false);
  const [pendingSimpan, setPendingSimpan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState(false);

  const isOwnRecipe = Boolean(
    currentUserId && pembuatId && currentUserId === pembuatId
  );

  useEffect(() => {
    if (!resepId) return;
    let active = true;

    getStat([resepId])
      .then((map) => {
        if (!active) return;
        const stat = map[resepId];
        if (stat) {
          setJumlahLike(stat.jumlah_like);
          setAkuLike(stat.aku_like);
          setAkuSimpan(stat.aku_simpan);
        }
      })
      .finally(() => {
        if (active) setLoadingStat(false);
      });

    return () => {
      active = false;
    };
  }, [resepId]);

  const redirectLogin = () => {
    router.push(`/masuk?next=${encodeURIComponent(pathname || "/katalog")}`);
  };

  const handleLike = async () => {
    if (!resepId || pendingLike || isOwnRecipe) return;
    if (!currentUserId) {
      redirectLogin();
      return;
    }

    setErrorMsg(null);
    const prevAktif = akuLike;
    const prevJumlah = jumlahLike;
    const nextAktif = !prevAktif;

    setAkuLike(nextAktif);
    setJumlahLike(Math.max(0, prevJumlah + (nextAktif ? 1 : -1)));
    setPendingLike(true);

    const res = await toggleLike(resepId);
    setPendingLike(false);

    if (!res.ok) {
      setAkuLike(prevAktif);
      setJumlahLike(prevJumlah);
      if (res.kode === "login") {
        redirectLogin();
      } else {
        setErrorMsg("Gagal, coba lagi.");
      }
      return;
    }

    setAkuLike(res.aktif);
    setJumlahLike(res.jumlah);
  };

  const handleSimpan = async () => {
    if (!resepId || pendingSimpan) return;
    if (!currentUserId) {
      redirectLogin();
      return;
    }

    setErrorMsg(null);
    const prevAktif = akuSimpan;
    setAkuSimpan(!prevAktif);
    setPendingSimpan(true);

    const res = await toggleSimpan(resepId);
    setPendingSimpan(false);

    if (!res.ok) {
      setAkuSimpan(prevAktif);
      if (res.kode === "login") {
        redirectLogin();
      } else {
        setErrorMsg("Gagal, coba lagi.");
      }
      return;
    }

    setAkuSimpan(res.aktif);
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: judul,
          text: "Coba resep ini di Dari Sisa Jadi Nilai",
          url,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          return;
        }
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareToast(true);
        setTimeout(() => setShareToast(false), 2000);
      }
    } catch {
      setErrorMsg("Gagal menyalin tautan.");
    }
  };

  if (resepId && loadingStat) {
    return (
      <div className="flex flex-wrap items-center gap-3 pt-2" aria-busy="true">
        <div className="h-11 w-28 rounded-full bg-[#F6F7F6] animate-pulse" />
        <div className="h-11 w-28 rounded-full bg-[#F6F7F6] animate-pulse" />
        <div className="h-11 w-28 rounded-full bg-[#F6F7F6] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        {resepId && (
          <>
            {isOwnRecipe ? (
              <span className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[#0F4D2E] bg-white text-[#0F4D2E] text-sm font-semibold">
                <Heart className="w-4 h-4" aria-hidden="true" />
                <span>Disukai {jumlahLike}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleLike}
                disabled={pendingLike}
                aria-pressed={akuLike}
                className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                  akuLike
                    ? "bg-[#1B6B3A] border-[#1B6B3A] text-white"
                    : "bg-white border-[#0F4D2E] text-[#0F4D2E] hover:bg-[#F6F7F6]"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${akuLike ? "fill-white text-white" : ""}`}
                  aria-hidden="true"
                />
                <span>Suka ({jumlahLike})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSimpan}
              disabled={pendingSimpan}
              aria-pressed={akuSimpan}
              className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                akuSimpan
                  ? "bg-[#1B6B3A] border-[#1B6B3A] text-white"
                  : "bg-white border-[#0F4D2E] text-[#0F4D2E] hover:bg-[#F6F7F6]"
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${akuSimpan ? "fill-white text-white" : ""}`}
                aria-hidden="true"
              />
              <span>{akuSimpan ? "Tersimpan" : "Simpan"}</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold border border-[#0F4D2E] bg-white text-[#0F4D2E] hover:bg-[#F6F7F6] transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span>Bagikan</span>
        </button>
      </div>

      {errorMsg && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-semibold text-[#111111]"
        >
          {errorMsg}
        </p>
      )}

      {shareToast && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-semibold text-[#0F4D2E]"
        >
          Tautan disalin
        </p>
      )}
    </div>
  );
};
