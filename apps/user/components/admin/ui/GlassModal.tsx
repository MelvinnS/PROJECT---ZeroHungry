"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassOverlay } from "@/components/admin/ui/GlassOverlay";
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
  maxWidthClass = "max-w-[500px]",
  zIndexClass = "z-[80]",
  showTitleDot = false,
  mobileAsSheet = true,
}: GlassModalProps) {
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [canScrollTop, setCanScrollTop] = useState(false);
  const [canScrollBottom, setCanScrollBottom] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const titleId = useId();
  const descId = useId();

  useBodyScrollLock(isOpen || mounted);

  const updateScrollFades = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    setCanScrollTop(el.scrollTop > 4);
    setCanScrollBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  }, []);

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

  useEffect(() => {
    if (!mounted) return;
    const raf = window.requestAnimationFrame(updateScrollFades);
    window.addEventListener("resize", updateScrollFades);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateScrollFades);
    };
  }, [mounted, children, updateScrollFades]);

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
        className={`relative z-10 flex w-full flex-col overflow-hidden bg-bg-inner border border-[var(--border)] shadow-[var(--glass-shadow)] ${panelAnimClass} ${maxWidthClass} ${
          mobileAsSheet
            ? "max-h-[90dvh] md:max-h-[min(600px,calc(100dvh-48px))] rounded-t-[24px] md:rounded-[20px] pb-[env(safe-area-inset-bottom)]"
            : "max-h-[min(600px,calc(100dvh-48px))] rounded-[20px]"
        }`}
      >
        {mobileAsSheet ? (
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden cursor-grab"
            aria-hidden="true"
          >
            <span className="h-1.5 w-10 rounded-full bg-muted/30" />
          </div>
        ) : null}

        {/* Sticky Modal Header */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--border)] bg-bg-inner px-6 pt-5 pb-4">
          <div className="min-w-0 pr-2">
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
              <span className="truncate">{title}</span>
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
            className="h-8 w-8 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </div>

        {/* Scrollable Body with dynamic top/bottom 16px fade */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {canScrollTop ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 z-10 h-4 bg-gradient-to-b from-bg-inner to-transparent"
            />
          ) : null}

          <div
            ref={bodyRef}
            onScroll={updateScrollFades}
            className="admin-thin-scroll flex-1 min-h-0 overflow-y-auto px-6 py-5"
          >
            {children}
          </div>

          {canScrollBottom ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 inset-x-0 z-10 h-4 bg-gradient-to-t from-bg-inner to-transparent"
            />
          ) : null}
        </div>

        {/* Sticky Solid Footer */}
        {footer ? (
          <div className="shrink-0 border-t border-[var(--border)] bg-bg-inner px-6 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
