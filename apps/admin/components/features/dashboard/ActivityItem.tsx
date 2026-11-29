"use client";

import React from "react";
import { CheckCircle2, ChefHat, Store, UserPlus } from "lucide-react";
import type { ActivityFeedItemData } from "@/lib/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

const ACTIVITY_ICON_STYLES: Record<
  ActivityFeedItemData["icon"],
  {
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    wrapperClass: string;
    iconClass: string;
  }
> = {
  "user-plus": {
    Icon: UserPlus,
    wrapperClass: "bg-[#E6F4EA]",
    iconClass: "text-[#1E6B43]",
  },
  "chef-hat": {
    Icon: ChefHat,
    wrapperClass: "bg-[#FFF1D6]",
    iconClass: "text-[#B45309]",
  },
  store: {
    Icon: Store,
    wrapperClass: "bg-[#DCEBFF]",
    iconClass: "text-[#1D4ED8]",
  },
  "check-circle": {
    Icon: CheckCircle2,
    wrapperClass: "bg-[#E6F4EA]",
    iconClass: "text-[#1E6B43]",
  },
};

const BADGE_CLASSES: Record<
  NonNullable<ActivityFeedItemData["badge"]>["variant"],
  string
> = {
  amber: "bg-[#FFF1D6] text-[#B45309]",
  blue: "bg-[#DCEBFF] text-[#1D4ED8]",
  green: "bg-[#E6F4EA] text-[#1E6B43]",
  red: "bg-[#FEE4E2] text-[#D92D20]",
};

interface ActivityItemProps {
  item: ActivityFeedItemData;
  index: number;
  onSelect?: (item: ActivityFeedItemData) => void;
}

export function ActivityItem({ item, index, onSelect }: ActivityItemProps) {
  const { Icon, wrapperClass, iconClass } = ACTIVITY_ICON_STYLES[item.icon];
  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({
      tone: "light",
    });

  return (
    <button
      type="button"
      onClick={() => onSelect?.(item)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      style={{ animationDelay: `${index * 70}ms` }}
      className={`${
        item.isNew ? "animate-row-highlight" : "animate-fade-up"
      } glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } w-full rounded-[14px] bg-bg-inner p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_rgba(17,17,17,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <div className="glass-interactive-content relative z-10 flex items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${wrapperClass}`}
        >
          <Icon className={`h-4 w-4 ${iconClass}`} aria-hidden={true} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[14px] font-semibold text-ink leading-snug">
              {item.title}
            </p>
            {!item.badge ? (
              <span className="shrink-0 text-[12px] font-medium text-muted whitespace-nowrap">
                {item.timeAgo}
              </span>
            ) : null}
          </div>

          <p className="mt-0.5 text-[13px] text-muted leading-snug">
            {item.subtitle}
          </p>

          {item.badge ? (
            <div className="mt-2 flex items-center justify-between gap-2">
              <span
                className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap ${
                  BADGE_CLASSES[item.badge.variant]
                }`}
              >
                {item.badge.label}
              </span>
              <span className="shrink-0 text-[12px] font-medium text-muted whitespace-nowrap">
                {item.timeAgo}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </button>
  );
}
