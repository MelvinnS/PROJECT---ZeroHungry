"use client";

import React, { useState } from "react";
import { Check, History, X } from "lucide-react";
import type {
  ActivityCategory,
  ActivityFeedItemData,
} from "@/lib/admin/dashboard-data";
import { useAdminStore } from "@/lib/admin/admin-store";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassDrawer } from "@/components/admin/ui/GlassDrawer";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { ActivityItem } from "@/components/admin/features/dashboard/ActivityItem";

type HistoryFilter = "all" | ActivityCategory;

export function ActivityFeed() {
  const {
    activities,
    historyActivities,
    globalPeriod,
    approveActivity,
    rejectActivity,
    welcomeVolunteer,
    navigate,
  } = useAdminStore();

  const periodMeta: Record<string, { label: string; count: number }> = {
    "7d": { label: "7 Hari Terakhir", count: 3 },
    "30d": { label: "30 Hari Terakhir", count: 4 },
    quarter: { label: "Kuartal Ini", count: 5 },
    custom: { label: "Periode Kustom", count: 5 },
  };
  const currentPeriodMeta = periodMeta[globalPeriod] ?? periodMeta["30d"];
  const visibleFeedActivities =
    currentPeriodMeta.count > activities.length
      ? [...activities, ...historyActivities.slice(0, currentPeriodMeta.count - activities.length)]
      : activities.slice(0, currentPeriodMeta.count);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [visibleCount, setVisibleCount] = useState(4);

  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null
  );
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const selectedActivity =
    activities.find((a) => a.id === selectedActivityId) ??
    historyActivities.find((a) => a.id === selectedActivityId) ??
    null;

  const filteredHistory = historyActivities.filter(
    (item) => filter === "all" || item.category === filter
  );
  const visibleHistory = filteredHistory.slice(0, visibleCount);

  const openDetail = (item: ActivityFeedItemData) => {
    setSelectedActivityId(item.id);
    setRejectMode(false);
    setRejectReason("");
  };

  return (
    <>
      <section
        aria-labelledby="activity-panel-title"
        className="theme-transition rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-4 sm:p-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="activity-panel-title"
              className="text-[15px] font-semibold leading-tight text-ink"
            >
              Aktivitas Terbaru
            </h2>
            <p className="mt-0.5 text-[12px] text-muted">
              Pembaruan komunitas &bull; {currentPeriodMeta.label}
            </p>
          </div>

          <GlassButton
            variant="icon"
            onClick={() => setHistoryOpen(true)}
            aria-label="Lihat semua riwayat aktivitas"
            className="h-10 w-10 md:h-8 md:w-8 shrink-0"
          >
            <History className="h-4 w-4 text-ink" aria-hidden="true" />
          </GlassButton>
        </div>

        <div className="mt-3.5 flex flex-col gap-2">
          {visibleFeedActivities.map((item, idx) => (
            <ActivityItem
              key={item.id}
              item={item}
              index={idx}
              onSelect={openDetail}
            />
          ))}
        </div>
      </section>

      {/* Right GlassDrawer: Riwayat Aktivitas */}
      <GlassDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        side="right"
        title="Riwayat Aktivitas"
        subtitle="Pantau seluruh pembaruan relawan, resep, dan mitra"
        widthClass="w-[380px] max-w-[92vw]"
      >
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "user", label: "Pengguna" },
                { id: "recipe", label: "Resep" },
                { id: "partner", label: "Mitra" },
              ] as const
            ).map((tab) => (
              <GlassButton
                key={tab.id}
                variant={filter === tab.id ? "primary" : "outline"}
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(4);
                }}
                className="h-[34px] px-3 text-xs"
              >
                {tab.label}
              </GlassButton>
            ))}
          </div>

          <div className="space-y-2.5">
            {visibleHistory.map((item, idx) => (
              <ActivityItem
                key={item.id}
                item={item}
                index={idx}
                onSelect={(it) => {
                  setHistoryOpen(false);
                  openDetail(it);
                }}
              />
            ))}
          </div>

          {visibleCount < filteredHistory.length ? (
            <GlassButton
              variant="outline"
              onClick={() => setVisibleCount((c) => c + 4)}
              className="h-[38px] w-full text-xs"
            >
              Muat lebih banyak
            </GlassButton>
          ) : null}
        </div>
      </GlassDrawer>

      {/* Detail & Action Modal */}
      <GlassModal
        isOpen={Boolean(selectedActivity)}
        onClose={() => setSelectedActivityId(null)}
        maxWidthClass="max-w-md"
        title={selectedActivity?.title ?? ""}
        description={selectedActivity?.subtitle}
        footer={
          selectedActivity ? (
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              {selectedActivity.status === "pending" &&
              (selectedActivity.category === "recipe" ||
                selectedActivity.category === "partner") ? (
                rejectMode ? (
                  <>
                    <GlassButton
                      variant="outline"
                      onClick={() => setRejectMode(false)}
                      className="h-[38px] px-4 text-[13px]"
                    >
                      Batal
                    </GlassButton>
                    <GlassButton
                      variant="danger"
                      disabled={!rejectReason.trim()}
                      onClick={() => {
                        rejectActivity(
                          selectedActivity.id,
                          rejectReason.trim()
                        );
                        setSelectedActivityId(null);
                      }}
                      className="h-[38px] px-4 text-[13px]"
                    >
                      Konfirmasi Tolak
                    </GlassButton>
                  </>
                ) : (
                  <>
                    <GlassButton
                      variant="outline"
                      onClick={() => setRejectMode(true)}
                      className="h-[38px] px-4 text-[13px] text-[#D92D20]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      Tolak
                    </GlassButton>
                    <GlassButton
                      variant="primary"
                      onClick={() => {
                        approveActivity(selectedActivity.id);
                        setSelectedActivityId(null);
                      }}
                      className="h-[38px] px-4 text-[13px]"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {selectedActivity.category === "partner"
                        ? "Verifikasi Mitra"
                        : "Setujui Resep"}
                    </GlassButton>
                  </>
                )
              ) : selectedActivity.category === "user" ? (
                <>
                  <GlassButton
                    variant="outline"
                    onClick={() => {
                      setSelectedActivityId(null);
                      navigate("pengguna");
                    }}
                    className="h-[38px] px-4 text-[13px]"
                  >
                    Lihat Profil
                  </GlassButton>
                  <GlassButton
                    variant="primary"
                    onClick={() => {
                      welcomeVolunteer(selectedActivity.id);
                      setSelectedActivityId(null);
                    }}
                    className="h-[38px] px-4 text-[13px]"
                  >
                    Sambut Relawan
                  </GlassButton>
                </>
              ) : (
                <GlassButton
                  variant="primary"
                  onClick={() => setSelectedActivityId(null)}
                  className="h-[38px] px-4 text-[13px]"
                >
                  Tutup
                </GlassButton>
              )}
            </div>
          ) : null
        }
      >
        {selectedActivity ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-bg-card p-3.5 text-[13px] text-ink">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Detail Aktivitas &bull; {selectedActivity.timeAgo}
              </p>
              <p className="mt-1 leading-relaxed">
                {selectedActivity.detailNote ?? selectedActivity.subtitle}
              </p>
            </div>

            {rejectMode ? (
              <div>
                <label
                  htmlFor="reject-reason-input"
                  className="block text-[13px] font-semibold text-ink mb-1"
                >
                  Alasan Penolakan (wajib)
                </label>
                <textarea
                  id="reject-reason-input"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Tuliskan alasan agar mitra/kreator dapat memperbaiki..."
                  className="w-full rounded-xl bg-bg-input p-2.5 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </GlassModal>
    </>
  );
}
