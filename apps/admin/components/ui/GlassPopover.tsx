"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { GlassOverlay } from "@/components/ui/GlassOverlay";

interface GlassPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRect?: DOMRect | null;
  align?: "left" | "right";
  title?: string;
  children: React.ReactNode;
  widthClass?: string;
}

export function GlassPopover({
  isOpen,
  onClose,
  anchorRect,
  align = "right",
  title,
  children,
  widthClass = "w-80",
}: GlassPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const timer = window.setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 10);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const top = anchorRect ? anchorRect.bottom + 8 : 76;
  const right =
    anchorRect && align === "right"
      ? Math.max(window.innerWidth - anchorRect.right, 16)
      : undefined;
  const left =
    anchorRect && align === "left" ? Math.max(anchorRect.left, 16) : undefined;

  return createPortal(
    <>
      {/* Mobile bottom sheet backdrop */}
      <div className="admin-root fixed inset-0 z-[60] flex items-end md:hidden">
        <GlassOverlay onClick={onClose} />
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={title ?? "Panel info"}
          className="glass-modal-surface animate-glass-sheet-in relative z-10 w-full rounded-t-[28px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <div
            className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted/30"
            aria-hidden="true"
          />
          {title ? (
            <h3 className="mb-3 text-sm font-semibold text-ink">{title}</h3>
          ) : null}
          {children}
        </div>
      </div>

      {/* Desktop/Tablet anchored popover */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-label={title ?? "Panel info"}
        style={{
          top,
          right,
          left,
          transformOrigin: align === "right" ? "top right" : "top left",
        }}
        className={`admin-root glass-surface-lg animate-popover-in fixed z-[60] hidden md:block ${widthClass} rounded-[18px] p-3.5`}
      >
        {title ? (
          <h3 className="mb-2.5 text-sm font-semibold text-ink">{title}</h3>
        ) : null}
        {children}
      </div>
    </>,
    document.body
  );
}
