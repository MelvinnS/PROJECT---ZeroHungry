"use client";

import React from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";

export function AdminSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="admin-skeleton h-14 w-full rounded-[14px]"
        />
      ))}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-8 text-center space-y-2.5">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--mint-100)] text-[#1E6B43]">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      <p className="text-[12px] text-muted max-w-sm mx-auto">{description}</p>
      {actionLabel && onAction ? (
        <div className="pt-1">
          <GlassButton
            variant="outline"
            onClick={onAction}
            className="h-[32px] px-4 text-[12px]"
          >
            {actionLabel}
          </GlassButton>
        </div>
      ) : null}
    </div>
  );
}

export function AdminErrorState({
  message = "Terjadi kendala saat memuat data.",
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[16px] bg-[#FEE4E2]/40 border border-[#D92D20]/30 p-6 text-center space-y-2.5"
    >
      <AlertTriangle
        className="mx-auto h-5 w-5 text-[#D92D20]"
        aria-hidden="true"
      />
      <p className="text-[13px] font-semibold text-ink">{message}</p>
      <GlassButton
        variant="outline"
        onClick={onRetry}
        className="h-[32px] px-4 text-[12px]"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Coba lagi
      </GlassButton>
    </div>
  );
}
