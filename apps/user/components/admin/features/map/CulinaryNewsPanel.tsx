"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Info,
  MapPin,
  Newspaper,
  RefreshCw,
  Utensils,
  WifiOff,
} from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import {
  NEWS_TTL_MS,
  fetchCulinaryNewsByScope,
  formatRelativeTimeId,
  formatUpdatedWib,
  type CulinaryNewsItem,
  type CulinaryTopicLabel,
} from "@/lib/admin/culinary-news";

interface CulinaryNewsPanelProps {
  selectedProvinceName?: string;
}

const TOPIC_BADGE_STYLE: Record<CulinaryTopicLabel, string> = {
  Kuliner:
    "bg-[#E6F4EA] text-[#14532D] dark:bg-[#1E3A2A] dark:text-[#9BF5A8]",
  Pangan:
    "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#1E293B] dark:text-[#93C5FD]",
  "Limbah Pangan":
    "bg-[#FEF3C7] text-[#92400E] dark:bg-[#3B2E12] dark:text-[#FCD34D]",
};

export function CulinaryNewsPanel({
  selectedProvinceName,
}: CulinaryNewsPanelProps) {
  const [activeTab, setActiveTab] = useState<"nasional" | "provinsi">(
    selectedProvinceName ? "provinsi" : "nasional"
  );
  const [items, setItems] = useState<CulinaryNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [sourceName, setSourceName] = useState("Detik Food & Google News Kuliner");
  const [usedRegionalFallback, setUsedRegionalFallback] = useState(false);

  const effectiveScope =
    activeTab === "provinsi" && selectedProvinceName
      ? selectedProvinceName
      : "nasional";

  const loadNews = useCallback(
    async (scope: string, force = false) => {
      if (force) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await fetchCulinaryNewsByScope(scope, force);
        setItems(res.items);
        setUpdatedAt(res.fetchedAt);
        setOffline(res.offline);
        setSourceName(res.sourceName);
        setUsedRegionalFallback(res.usedRegionalFallback);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat berita kuliner & pangan terkini."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  // Muat ulang setiap kali tab atau provinsi terpilih berubah (gunakan cache 5 mnt)
  useEffect(() => {
    let active = true;
    const scope = effectiveScope;
    fetchCulinaryNewsByScope(scope, false)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setUpdatedAt(res.fetchedAt);
        setOffline(res.offline);
        setSourceName(res.sourceName);
        setUsedRegionalFallback(res.usedRegionalFallback);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat berita kuliner & pangan terkini."
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [effectiveScope]);

  // Auto-refresh tiap 5 menit, berhenti otomatis saat tab peramban tidak aktif
  useEffect(() => {
    let intervalId: number | null = null;
    const startTimer = () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      intervalId = window.setInterval(() => {
        if (!document.hidden) {
          void loadNews(effectiveScope, true);
        }
      }, NEWS_TTL_MS);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      } else {
        startTimer();
      }
    };

    startTimer();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [effectiveScope, loadNews]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-ink flex items-center gap-1.5">
            <Newspaper className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
            <span>Berita Kuliner &amp; Pangan</span>
          </p>
          <p className="text-[11px] text-muted truncate">
            {updatedAt ? formatUpdatedWib(updatedAt) : "Memuat sumber..."}
            {offline ? " • Luring (cache)" : ` • ${sourceName}`}
          </p>
        </div>

        <GlassButton
          variant="outline"
          disabled={refreshing}
          onClick={() => void loadNews(effectiveScope, true)}
          className="h-[28px] px-2.5 text-[11px] shrink-0"
        >
          <RefreshCw
            className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Segarkan</span>
        </GlassButton>
      </div>

      {/* 2 Tab Jelas: Nasional vs <Nama Provinsi Terpilih> */}
      <div
        role="tablist"
        aria-label="Cakupan berita kuliner"
        className="grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-1 text-[11.5px]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "nasional"}
          onClick={() => {
            setLoading(true);
            setActiveTab("nasional");
          }}
          className={`h-[30px] rounded-[8px] px-2.5 font-semibold transition-colors cursor-pointer truncate ${
            activeTab === "nasional"
              ? "bg-[var(--bg-card)] text-[#1E6B43] dark:text-[#9BF5A8] shadow-[var(--shadow-sm)]"
              : "text-muted hover:text-ink"
          }`}
        >
          Nasional
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "provinsi"}
          onClick={() => {
            if (!selectedProvinceName) return;
            setLoading(true);
            setActiveTab("provinsi");
          }}
          disabled={!selectedProvinceName}
          className={`h-[30px] rounded-[8px] px-2.5 font-semibold transition-colors truncate flex items-center justify-center gap-1 ${
            !selectedProvinceName
              ? "text-muted/60 cursor-not-allowed"
              : activeTab === "provinsi"
              ? "bg-[var(--bg-card)] text-[#1E6B43] dark:text-[#9BF5A8] shadow-[var(--shadow-sm)] cursor-pointer"
              : "text-muted hover:text-ink cursor-pointer"
          }`}
          title={
            selectedProvinceName
              ? `Berita kuliner ${selectedProvinceName}`
              : "Pilih provinsi di peta terlebih dahulu"
          }
        >
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {selectedProvinceName || "Pilih provinsi di peta"}
          </span>
        </button>
      </div>

      {offline ? (
        <div className="flex items-center gap-1.5 rounded-[10px] border border-[#F59E0B]/40 bg-[#FEF3C7]/40 px-2.5 py-1.5 text-[11px] text-[#92400E] dark:text-[#FDE68A]">
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Sedang luring — menampilkan berita dari cache terakhir.</span>
        </div>
      ) : null}

      {!loading && !error && activeTab === "provinsi" && usedRegionalFallback ? (
        <div className="flex items-start gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--mint-50)] px-2.5 py-1.5 text-[11px] text-[var(--text-2)]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#1E6B43] mt-0.5" aria-hidden="true" />
          <span>
            Umpan RSS langsung khusus <strong>{selectedProvinceName}</strong>{" "}
            sedang terbatas; menampilkan sorotan kuliner daerah terkait (Mode demo).
          </span>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="admin-skeleton h-[86px] w-full rounded-[12px]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-4 text-center space-y-2">
          <p className="text-[12px] font-semibold text-ink">{error}</p>
          <GlassButton
            variant="outline"
            onClick={() => void loadNews(effectiveScope, true)}
            className="h-[30px] px-3 text-[11.5px]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba lagi</span>
          </GlassButton>
        </div>
      ) : (
        <ul
          key={effectiveScope}
          className="animate-news-fade space-y-2 max-h-[430px] overflow-y-auto pr-0.5 admin-thin-scroll"
        >
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)]/70 p-2.5 hover:border-[#1E6B43]/50 hover:bg-[var(--mint-50)]/60 transition-colors"
              >
                {item.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={item.imageUrl}
                    alt=""
                    loading="lazy"
                    className="h-[72px] w-[72px] shrink-0 rounded-[8px] object-cover border border-[var(--border)]"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="h-[72px] w-[72px] shrink-0 rounded-[8px] border border-[var(--border)] bg-[var(--mint-50)] flex items-center justify-center text-[#1E6B43] dark:text-[#9BF5A8]"
                  >
                    <Utensils className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-muted">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`inline-flex h-[18px] items-center rounded-full px-1.5 text-[9.5px] font-semibold whitespace-nowrap ${
                          TOPIC_BADGE_STYLE[item.topicLabel]
                        }`}
                      >
                        {item.topicLabel}
                      </span>
                      <span className="font-semibold text-[#1E6B43] truncate">
                        {item.source}
                      </span>
                    </div>
                    <span className="shrink-0 tabular-nums">
                      {formatRelativeTimeId(item.publishedAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] font-semibold text-ink group-hover:text-[#1E6B43] line-clamp-2 leading-snug">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted line-clamp-2 leading-snug">
                    {item.snippet}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#1E6B43]">
                    Baca di sumber asli
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
