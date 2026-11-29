"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassOverlay } from "@/components/ui/GlassOverlay";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  showTitleDot?: boolean;
  mobileAsSheet?: boolean;
}

export function GlassModal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = "max-w-[520px]",
  zIndexClass = "z-[80]",
  showTitleDot = false,
  mobileAsSheet = true,
}: GlassModalProps) {
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const titleId = useId();
  const descId = useId();

  useBodyScrollLock(isOpen || mounted);

  useEffect(() => {
    if (isOpen) {
      const raf = window.requestAnimationFrame(() => {
        setMounted(true);
        setClosing(false);
      });
      return () => window.cancelAnimationFrame(raf);
    } else if (mounted) {
      const raf = window.requestAnimationFrame(() => {
        setClosing(true);
      });
      const timer = window.setTimeout(() => {
        setMounted(false);
        setClosing(false);
      }, 190);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }
  }, [isOpen, mounted]);

  const requestClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      if (!panelRef.current) return;
      const firstInput = panelRef.current.querySelector<HTMLElement>(
        'input:not([type="file"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])'
      );
      firstInput?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, requestClose]);

  if (!mounted || typeof document === "undefined") return null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!mobileAsSheet) return;
    dragStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!mobileAsSheet || dragStartYRef.current === null) return;
    const delta = e.changedTouches[0].clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    if (delta > 75) {
      requestClose();
    }
  };

  const panelAnimClass = mobileAsSheet
    ? closing
      ? "animate-glass-sheet-out md:animate-glass-modal-out"
      : "animate-glass-sheet-in md:animate-glass-modal-in"
    : closing
    ? "animate-glass-modal-out"
    : "animate-glass-modal-in";

  return createPortal(
    <div
      className={`admin-root fixed inset-0 ${zIndexClass} flex ${
        mobileAsSheet
          ? "items-end md:items-center justify-center md:p-6"
          : "items-center justify-center p-4 md:p-6"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      <GlassOverlay closing={closing} onClick={requestClose} />

      <div
        ref={panelRef}
        className={`glass-modal-surface ${panelAnimClass} relative z-10 flex w-full flex-col overflow-hidden ${maxWidthClass} ${
          mobileAsSheet
            ? "max-h-[90dvh] md:max-h-[min(620px,calc(100dvh-48px))] rounded-t-[24px] md:rounded-[20px] pb-[env(safe-area-inset-bottom)]"
            : "max-h-[min(620px,calc(100dvh-48px))] rounded-[20px]"
        }`}
      >
        {mobileAsSheet ? (
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex justify-center pt-2.5 pb-1 md:hidden cursor-grab"
            aria-hidden="true"
          >
            <span className="h-1.5 w-10 rounded-full bg-muted/30" />
          </div>
        ) : null}

        {/* Sticky Modal Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="flex items-center gap-2 text-[17px] font-semibold leading-snug text-ink"
            >
              {showTitleDot ? (
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[#1E6B43]"
                  aria-hidden="true"
                />
              ) : null}
              <span>{title}</span>
            </h2>
            {description ? (
              <p
                id={descId}
                className="mt-1 text-[13px] leading-relaxed text-muted"
              >
                {description}
              </p>
            ) : null}
          </div>

          <GlassButton
            variant="icon"
            onClick={requestClose}
            aria-label="Tutup dialog"
            className="h-11 w-11 md:h-9 md:w-9 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </div>

        {/* Scrollable Modal Body with thin 6px scrollbar */}
        <div className="admin-thin-scroll flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {/* Sticky Footer with subtle top fade */}
        {footer ? (
          <div className="relative shrink-0 border-t border-[var(--border)] bg-bg-inner/95 px-5 py-3.5 sm:px-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 inset-x-0 h-4 bg-gradient-to-t from-bg-inner/90 to-transparent"
            />
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
