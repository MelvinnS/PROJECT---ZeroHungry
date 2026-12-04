"use client";

import React from "react";
import { AlertTriangle, Inbox, Info, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";

export type SemanticTone = "success" | "warning" | "danger" | "info" | "neutral";

export const SEMANTIC_BADGE_STYLES: Record<SemanticTone, string> = {
  success: "bg-[var(--sem-success-bg)] text-[var(--sem-success-fg)]",
  warning: "bg-[var(--sem-warn-bg)] text-[var(--sem-warn-fg)]",
  danger: "bg-[var(--sem-danger-bg)] text-[var(--sem-danger-fg)]",
  info: "bg-[var(--sem-info-bg)] text-[var(--sem-info-fg)]",
  neutral: "bg-[var(--bg-soft)] text-[var(--text-2)] border border-[var(--border)]",
};

export function SemanticBadge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: SemanticTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex h-[22px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold whitespace-nowrap ${SEMANTIC_BADGE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function SectionCard({
  title,
  description,
  rightSlot,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-card)] p-[var(--pad-card)] sm:p-4 shadow-[var(--shadow-sm)] space-y-3 ${className}`}
    >
      {title || description || rightSlot ? (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[14.5px] font-bold text-ink leading-snug">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-[12px] text-muted">{description}</p>
            ) : null}
          </div>
          {rightSlot ? <div className="flex items-center gap-2 shrink-0">{rightSlot}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  trend,
  periodLabel,
  tooltip,
  tone = "success",
  onClick,
}: {
  label: string;
  value: string;
  unit?: string;
  trend?: string;
  periodLabel?: string;
  tooltip: string;
  tone?: SemanticTone;
  onClick?: () => void;
}) {
  const inner = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted truncate">
          <span className="truncate">{label}</span>
          <span title={tooltip} aria-label={tooltip} className="shrink-0 cursor-help">
            <Info className="h-3 w-3" />
          </span>
        </span>
        {trend ? <SemanticBadge tone={tone}>{trend}</SemanticBadge> : null}
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <p className="text-[21px] font-bold leading-tight text-ink tabular-nums whitespace-nowrap">
          {value}
          {unit ? (
            <span className="ml-1 text-[11.5px] font-medium text-muted">
              {unit}
            </span>
          ) : null}
        </p>
        {periodLabel ? (
          <span className="text-[10.5px] text-muted truncate">{periodLabel}</span>
        ) : null}
      </div>
    </div>
  );

  const baseClass =
    "min-h-[76px] w-full rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-card)] p-[var(--pad-card)] text-left shadow-[var(--shadow-sm)]";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} cursor-pointer hover:border-[#1E6B43]/50 transition-colors`}
      >
        {inner}
      </button>
    );
  }
  return <div className={baseClass}>{inner}</div>;
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Filter daftar di halaman ini...",
  children,
  activeChips = [],
  onReset,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
  activeChips?: { key: string; label: string; onRemove: () => void }[];
  onReset?: () => void;
}) {
  const hasActive = Boolean(search.trim()) || activeChips.length > 0;
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-card)] p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[12.5px] text-ink placeholder:text-muted focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
          />
        </div>
        {children}
        {hasActive && onReset ? (
          <GlassButton
            variant="ghost"
            onClick={onReset}
            className="h-[34px] px-2.5 text-[12px] text-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </GlassButton>
        ) : null}
      </div>

      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Hapus filter ${chip.label}`}
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  helpText,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  helpText?: string;
  error?: string | null;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-[12px] font-medium text-ink">
        {label}
        {required ? <span className="ml-0.5 text-[#D92D20]">*</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[11px] text-[#D92D20]">
          {error}
        </p>
      ) : helpText ? (
        <p className="text-[11px] text-muted">{helpText}</p>
      ) : null}
    </div>
  );
}

export function FloatingBulkBar({
  count,
  label = "item dipilih",
  onClear,
  children,
}: {
  count: number;
  label?: string;
  onClear: () => void;
  children: React.ReactNode;
}) {
  if (count <= 0) return null;
  return (
    <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#1E6B43] bg-[var(--bg-card)] px-3.5 py-2 shadow-[var(--shadow-md)] text-[12px]">
      <span className="font-semibold text-[#1E6B43] dark:text-[#9BF5A8] tabular-nums">
        {count} {label}
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        {children}
        <GlassButton
          variant="ghost"
          onClick={onClear}
          className="h-[28px] px-2 text-[11px]"
        >
          Batal
        </GlassButton>
      </div>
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
    <div className="rounded-[14px] border border-dashed border-[var(--border)] bg-[var(--bg-soft)]/60 p-8 text-center space-y-2">
      <Inbox className="mx-auto h-6 w-6 text-muted" aria-hidden="true" />
      <p className="text-[13px] font-semibold text-ink">{title}</p>
      <p className="mx-auto max-w-md text-[12px] text-muted">{description}</p>
      {actionLabel && onAction ? (
        <div className="pt-1">
          <GlassButton
            variant="primary"
            onClick={onAction}
            className="h-[32px] px-3.5 text-[12px]"
          >
            {actionLabel}
          </GlassButton>
        </div>
      ) : null}
    </div>
  );
}

export function AdminErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[14px] border border-[#D92D20]/30 bg-[#FEE4E2]/30 p-6 text-center space-y-2"
    >
      <AlertTriangle className="mx-auto h-5 w-5 text-[#D92D20]" aria-hidden="true" />
      <p className="text-[13px] font-semibold text-ink">{message}</p>
      <GlassButton
        variant="outline"
        onClick={onRetry}
        className="h-[32px] px-3 text-[12px]"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Coba lagi
      </GlassButton>
    </div>
  );
}
