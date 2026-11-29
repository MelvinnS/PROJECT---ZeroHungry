"use client";

import React, { useState } from "react";
import { Check, History, X } from "lucide-react";
import type {
  ActivityCategory,
  ActivityFeedItemData,
} from "@/lib/dashboard-data";
import { useAdminStore } from "@/lib/admin-store";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassModal } from "@/components/ui/GlassModal";
import { ActivityItem } from "@/components/features/dashboard/ActivityItem";

type HistoryFilter = "all" | ActivityCategory;

export function ActivityFeed() {
  const {
    activities,
    historyActivities,
    approveActivity,
    rejectActivity,
    welcomeVolunteer,
    navigate,
  } = useAdminStore();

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
        className="theme-transition rounded-[28px] bg-bg-card p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="activity-panel-title"
              className="text-[20px] font-semibold leading-tight text-ink"
            >
              Aktivitas Terbaru
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted">
              Pembaruan komunitas waktu nyata
            </p>
          </div>

          <GlassButton
            variant="icon"
            onClick={() => setHistoryOpen(true)}
            aria-label="Lihat semua riwayat aktivitas"
            className="h-11 w-11 shrink-0"
          >
            <History className="h-4 w-4 text-ink" aria-hidden="true" />
          </GlassButton>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {activities.map((item, idx) => (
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
        widthClass="w-[400px] max-w-[92vw]"
      >
        <div className="p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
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
                className="min-h-[36px] px-3.5 py-1 text-xs"
              >
                {tab.label}
              </GlassButton>
            ))}
          </div>

          <div className="space-y-3">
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
              className="min-h-[44px] w-full text-xs"
            >
              Muat lebih banyak
            </GlassButton>
          ) : null}
        </div>
      </GlassDrawer>

      {/* Detail & Action Modal for Selected Activity */}
      <GlassModal
        isOpen={Boolean(selectedActivity)}
        onClose={() => setSelectedActivityId(null)}
        maxWidthClass="max-w-lg"
        title={selectedActivity?.title ?? ""}
        description={selectedActivity?.subtitle}
        footer={
          selectedActivity ? (
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              {selectedActivity.status === "pending" &&
              (selectedActivity.category === "recipe" ||
                selectedActivity.category === "partner") ? (
                rejectMode ? (
                  <>
                    <GlassButton
                      variant="outline"
                      onClick={() => setRejectMode(false)}
                      className="min-h-[44px] px-5 text-sm"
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
                      className="min-h-[44px] px-5 text-sm"
                    >
                      Konfirmasi Tolak
                    </GlassButton>
                  </>
                ) : (
                  <>
                    <GlassButton
                      variant="outline"
                      onClick={() => setRejectMode(true)}
                      className="min-h-[44px] px-5 text-sm text-[#D92D20]"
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
                      className="min-h-[44px] px-5 text-sm"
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
                    className="min-h-[44px] px-5 text-sm"
                  >
                    Lihat Profil
                  </GlassButton>
                  <GlassButton
                    variant="primary"
                    onClick={() => {
                      welcomeVolunteer(selectedActivity.id);
                      setSelectedActivityId(null);
                    }}
                    className="min-h-[44px] px-5 text-sm"
                  >
                    Sambut Relawan
                  </GlassButton>
                </>
              ) : (
                <GlassButton
                  variant="primary"
                  onClick={() => setSelectedActivityId(null)}
                  className="min-h-[44px] px-5 text-sm"
                >
                  Tutup
                </GlassButton>
              )}
            </div>
          ) : null
        }
      >
        {selectedActivity ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-bg-card p-4 text-sm text-ink">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Detail Aktivitas &bull; {selectedActivity.timeAgo}
              </p>
              <p className="mt-1.5 leading-relaxed">
                {selectedActivity.detailNote ?? selectedActivity.subtitle}
              </p>
            </div>

            {rejectMode ? (
              <div>
                <label
                  htmlFor="reject-reason-input"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Alasan Penolakan (wajib)
                </label>
                <textarea
                  id="reject-reason-input"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Tuliskan alasan agar mitra/kreator dapat memperbaiki..."
                  className="w-full rounded-xl bg-bg-input p-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </GlassModal>
    </>
  );
}
