"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Newspaper, RefreshCw, WifiOff } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import {
  NEWS_TTL_MS,
  fetchCulinaryNewsLive,
  formatRelativeTimeId,
  formatUpdatedWib,
  type CulinaryNewsItem,
} from "@/lib/culinary-news";

interface CulinaryNewsPanelProps {
  selectedProvinceName?: string;
}

export function CulinaryNewsPanel({
  selectedProvinceName,
}: CulinaryNewsPanelProps) {
  const [items, setItems] = useState<CulinaryNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [filterByProvince, setFilterByProvince] = useState(false);

  const loadNews = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetchCulinaryNewsLive(force);
      setItems(res.items);
      setUpdatedAt(res.fetchedAt);
      setOffline(res.offline);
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
  }, []);

  useEffect(() => {
    let active = true;
    fetchCulinaryNewsLive(false)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setUpdatedAt(res.fetchedAt);
        setOffline(res.offline);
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
  }, []);

  // Auto-refresh tiap 5 menit, berhenti otomatis saat tab tidak aktif
  useEffect(() => {
    let intervalId: number | null = null;
    const startTimer = () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      intervalId = window.setInterval(() => {
        if (!document.hidden) {
          void loadNews(true);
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
  }, [loadNews]);

  const displayedItems = useMemo(() => {
    if (!filterByProvince || !selectedProvinceName) return items;
    const q = selectedProvinceName.toLowerCase();
    const matched = items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) || i.snippet.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : items;
  }, [items, filterByProvince, selectedProvinceName]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-ink flex items-center gap-1.5">
            <Newspaper className="h-3.5 w-3.5 text-[#1E6B43]" />
            Berita Pangan &amp; Kuliner Nusantara
          </p>
          <p className="text-[11px] text-muted">
            {updatedAt ? formatUpdatedWib(updatedAt) : "Memuat sumber langsung..."}
            {offline ? " • Luring (cache terakhir)" : " • ANTARA News"}
          </p>
        </div>

        <GlassButton
          variant="outline"
          disabled={refreshing}
          onClick={() => void loadNews(true)}
          className="h-[28px] px-2.5 text-[11px]"
        >
          <RefreshCw
            className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          Segarkan
        </GlassButton>
      </div>

      {selectedProvinceName ? (
        <div className="flex items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setFilterByProvince(false)}
            className={`h-[24px] rounded-full px-2.5 font-semibold cursor-pointer ${
              !filterByProvince
                ? "bg-[#1E6B43] text-white"
                : "bg-[var(--bg-soft)] text-muted hover:text-ink"
            }`}
          >
            Nasional
          </button>
          <button
            type="button"
            onClick={() => setFilterByProvince(true)}
            className={`h-[24px] rounded-full px-2.5 font-semibold cursor-pointer ${
              filterByProvince
                ? "bg-[#1E6B43] text-white"
                : "bg-[var(--bg-soft)] text-muted hover:text-ink"
            }`}
          >
            Terkait {selectedProvinceName}
          </button>
        </div>
      ) : null}

      {offline ? (
        <div className="flex items-center gap-1.5 rounded-[10px] border border-[#F59E0B]/40 bg-[#FEF3C7]/40 px-2.5 py-1.5 text-[11px] text-[#92400E] dark:text-[#FDE68A]">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Sedang luring — menampilkan berita dari cache terakhir.</span>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="admin-skeleton h-[84px] w-full rounded-[12px]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-4 text-center space-y-2">
          <p className="text-[12px] font-semibold text-ink">{error}</p>
          <GlassButton
            variant="outline"
            onClick={() => void loadNews(true)}
            className="h-[30px] px-3 text-[11.5px]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </GlassButton>
        </div>
      ) : (
        <ul className="space-y-2 max-h-[430px] overflow-y-auto pr-0.5 admin-thin-scroll">
          {displayedItems.map((item) => (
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
                    className="h-16 w-20 shrink-0 rounded-[8px] object-cover border border-[var(--border)]"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] text-muted">
                    <span className="font-semibold text-[#1E6B43] truncate">
                      {item.source}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatRelativeTimeId(item.publishedAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] font-semibold text-ink group-hover:text-[#1E6B43] line-clamp-2 leading-snug">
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
