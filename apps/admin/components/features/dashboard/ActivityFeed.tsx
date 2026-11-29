"use client";

import React from "react";
import { History } from "lucide-react";
import {
  ACTIVITY_FEED_ITEMS,
  type ActivityFeedItemData,
} from "@/lib/dashboard-data";
import { GlassButton } from "@/components/ui/GlassButton";
import { ActivityItem } from "@/components/features/dashboard/ActivityItem";

interface ActivityFeedProps {
  onOpenHistory: () => void;
  onSelectActivity?: (item: ActivityFeedItemData) => void;
}

export function ActivityFeed({
  onOpenHistory,
  onSelectActivity,
}: ActivityFeedProps) {
  return (
    <section
      aria-labelledby="activity-panel-title"
      className="rounded-[28px] bg-[#F5F5F5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="activity-panel-title"
            className="text-[20px] font-semibold leading-tight text-[#111111]"
          >
            Aktivitas Terbaru
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#6B6B6B]">
            Pembaruan komunitas waktu nyata
          </p>
        </div>

        <GlassButton
          variant="icon"
          onClick={onOpenHistory}
          aria-label="Lihat semua riwayat aktivitas"
          className="h-11 w-11 shrink-0"
        >
          <History className="h-4 w-4 text-[#111111]" aria-hidden="true" />
        </GlassButton>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        {ACTIVITY_FEED_ITEMS.map((item, idx) => (
          <ActivityItem
            key={item.id}
            item={item}
            index={idx}
            onSelect={onSelectActivity}
          />
        ))}
      </div>
    </section>
  );
}
