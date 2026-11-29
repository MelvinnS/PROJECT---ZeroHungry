"use client";

import React from "react";

interface PageHeaderProps {
  breadcrumb: string;
  sdgBadge?: string;
  title: string;
  description: string;
  rightSlot?: React.ReactNode;
}

export function PageHeader({
  breadcrumb,
  sdgBadge,
  title,
  description,
  rightSlot,
}: PageHeaderProps) {
  return (
    <header
      className="admin-enter flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
      style={{ "--enter-index": 0 } as React.CSSProperties}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[11px] sm:text-[12px] font-medium text-muted">
            {breadcrumb}
          </p>
          {sdgBadge ? (
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#1E6B43] whitespace-nowrap">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#1E6B43]"
                aria-hidden="true"
              />
              {sdgBadge}
            </span>
          ) : null}
        </div>

        <h1 className="mt-1.5 text-[clamp(20px,5vw,26px)] md:text-[length:var(--fs-title)] font-bold leading-[1.18] tracking-[-0.01em] text-ink">
          {title}
        </h1>

        <p className="mt-1.5 max-w-[560px] text-[13px] leading-relaxed text-[var(--text-2)]">
          {description}
        </p>
      </div>

      {rightSlot ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rightSlot}
        </div>
      ) : null}
    </header>
  );
}
