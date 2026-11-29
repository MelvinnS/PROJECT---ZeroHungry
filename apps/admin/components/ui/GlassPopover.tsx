"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GlassOverlay } from "@/components/ui/GlassOverlay";
import { computePopoverPosition } from "@/lib/popover-position";

interface GlassPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  anchorEl?: HTMLElement | null;
  align?: "left" | "right";
  title?: string;
  children: React.ReactNode;
  widthClass?: string;
  roleType?: "menu" | "dialog";
}

export function GlassPopover({
  isOpen,
  onClose,
  anchorRect,
  anchorEl,
  align = "right",
  title,
  children,
  widthClass = "w-[280px]",
  roleType = "dialog",
}: GlassPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    transformOrigin: string;
  }>({
    top: 60,
    left: 16,
    transformOrigin: align === "right" ? "top right" : "top left",
  });

  const recalculate = useCallback(() => {
    const rect = anchorEl?.getBoundingClientRect() ?? anchorRect;
    if (!rect || typeof window === "undefined") return;

    const popEl = popoverRef.current;
    const popWidth = Math.min(
      popEl?.offsetWidth || 280,
      window.innerWidth - 16
    );
    const popHeight = popEl?.offsetHeight || 220;

    const pos = computePopoverPosition(
      rect,
      { width: popWidth, height: popHeight },
      { width: window.innerWidth, height: window.innerHeight },
      align,
      8
    );

    setCoords({
      top: pos.top,
      left: pos.left,
      transformOrigin: pos.transformOrigin,
    });
  }, [anchorEl, anchorRect, align]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = window.requestAnimationFrame(() => {
      recalculate();
      if (roleType === "menu") {
        const firstItem = popoverRef.current?.querySelector<HTMLElement>(
          '[role="menuitem"]:not([disabled]), button:not([disabled])'
        );
        firstItem?.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (
        roleType === "menu" &&
        (e.key === "ArrowDown" || e.key === "ArrowUp") &&
        popoverRef.current
      ) {
        const items = Array.from(
          popoverRef.current.querySelectorAll<HTMLElement>(
            '[role="menuitem"]:not([disabled])'
          )
        );
        if (items.length === 0) return;
        e.preventDefault();
        const currentIdx = items.indexOf(
          document.activeElement as HTMLElement
        );
        const nextIdx =
          e.key === "ArrowDown"
            ? (currentIdx + 1) % items.length
            : (currentIdx - 1 + items.length) % items.length;
        items[nextIdx]?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        !(anchorEl && anchorEl.contains(target))
      ) {
        onClose();
      }
    };

    window.addEventListener("resize", recalculate);
    window.addEventListener("scroll", recalculate, true);
    document.addEventListener("keydown", handleKeyDown);
    const clickTimer = window.setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 10);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(clickTimer);
      window.removeEventListener("resize", recalculate);
      window.removeEventListener("scroll", recalculate, true);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose, recalculate, roleType, anchorEl]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* Mobile (<640px) Bottom Sheet */}
      <div className="admin-root fixed inset-0 z-[60] flex items-end sm:hidden">
        <GlassOverlay onClick={onClose} />
        <div
          ref={popoverRef}
          role={roleType}
          aria-label={title ?? "Menu aksi"}
          className="animate-glass-sheet-in relative z-10 w-full rounded-t-[20px] bg-white/[0.98] dark:bg-[#1B2420]/[0.98] backdrop-blur-md border-t border-[var(--border)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_12px_32px_rgba(16,24,20,0.14)]"
        >
          <div
            className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted/30"
            aria-hidden="true"
          />
          {title ? (
            <h3 className="mb-2.5 text-sm font-semibold text-ink">{title}</h3>
          ) : null}
          {children}
        </div>
      </div>

      {/* Desktop / Tablet (>=640px) Solid Collision-Safe Popover */}
      <div
        ref={popoverRef}
        role={roleType}
        aria-label={title ?? "Menu aksi"}
        style={{
          top: coords.top,
          left: coords.left,
          transformOrigin: coords.transformOrigin,
        }}
        className={`admin-root animate-popover-in fixed z-[60] hidden sm:block ${widthClass} max-w-[calc(100vw-16px)] rounded-[16px] bg-white/[0.98] dark:bg-[#1B2420]/[0.98] backdrop-blur-md border border-[var(--border)] p-2 shadow-[0_12px_32px_rgba(16,24,20,0.14)]`}
      >
        {title ? (
          <h3 className="px-2 pt-1 pb-2 text-xs font-semibold text-ink border-b border-[var(--border)] mb-1.5">
            {title}
          </h3>
        ) : null}
        {children}
      </div>
    </>,
    document.body
  );
}
