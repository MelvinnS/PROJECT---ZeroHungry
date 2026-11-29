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
    iconClass: "text-[#E0A100]",
  },
  store: {
    Icon: Store,
    wrapperClass: "bg-[#DCEBFF]",
    iconClass: "text-[#2F6FDB]",
  },
  "check-circle": {
    Icon: CheckCircle2,
    wrapperClass: "bg-[#E6F4EA]",
    iconClass: "text-[#2E8B57]",
  },
};

interface ActivityItemProps {
  item: ActivityFeedItemData;
  index: number;
  onSelect?: (item: ActivityFeedItemData) => void;
}

export function ActivityItem({ item, index, onSelect }: ActivityItemProps) {
  const { Icon, wrapperClass, iconClass } = ACTIVITY_ICON_STYLES[item.icon];
  const { ripples, isBlurring, onPointerDown, onKeyDown } = useGlassRipple({
    tone: "light",
  });

  return (
    <button
      type="button"
      onClick={() => onSelect?.(item)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      style={{ animationDelay: `${index * 80}ms` }}
      className={`animate-fade-up glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } w-full rounded-[20px] bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_16px_rgba(17,17,17,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} />
      <div className="glass-interactive-content relative z-10 flex items-start gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${wrapperClass}`}
        >
          <Icon className={`h-[18px] w-[18px] ${iconClass}`} aria-hidden={true} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-[#111111] leading-snug">
              {item.title}
            </p>
            {!item.badge ? (
              <span className="shrink-0 text-[11px] font-medium text-[#6B6B6B] whitespace-nowrap">
                {item.timeAgo}
              </span>
            ) : null}
          </div>

          <p className="mt-0.5 text-xs text-[#6B6B6B] leading-relaxed">
            {item.subtitle}
          </p>

          {item.badge ? (
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                  item.badge.variant === "amber"
                    ? "bg-[#FFF1D6] text-[#E0A100]"
                    : "bg-[#DCEBFF] text-[#2F6FDB]"
                }`}
              >
                {item.badge.label}
              </span>
              <span className="shrink-0 text-[11px] font-medium text-[#6B6B6B] whitespace-nowrap">
                {item.timeAgo}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </button>
  );
}
