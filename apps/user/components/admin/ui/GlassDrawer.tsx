"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { GlassOverlay } from "@/components/admin/ui/GlassOverlay";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface GlassDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  side?: "left" | "right";
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  widthClass?: string;
  zIndexClass?: string;
  hideHeader?: boolean;
}

export function GlassDrawer({
  isOpen,
  onClose,
  side = "right",
  title,
  subtitle,
  children,
  widthClass = "w-[360px] max-w-[90vw]",
  zIndexClass = "z-[70]",
  hideHeader = false,
}: GlassDrawerProps) {
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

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

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      const first = drawerRef.current?.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled])'
      );
      first?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
  }, [isOpen, onClose]);

  if (!mounted || typeof document === "undefined") return null;

  const animClass =
    side === "left"
      ? closing
        ? "animate-drawer-left-out"
        : "animate-drawer-left-in"
      : closing
      ? "animate-drawer-right-out"
      : "animate-drawer-right-in";

  return createPortal(
    <div
      className={`admin-root fixed inset-0 overflow-hidden ${zIndexClass} flex ${
        side === "left" ? "justify-start" : "justify-end"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <GlassOverlay closing={closing} onClick={onClose} />

      <div
        ref={drawerRef}
        className={`glass-modal-surface ${animClass} relative z-10 flex h-full flex-col ${widthClass} ${
          side === "left"
            ? "border-r border-border-subtle"
            : "border-l border-border-subtle"
        }`}
      >
        {!hideHeader && title ? (
          <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4">
            <div>
              <h2 id={titleId} className="text-lg font-semibold text-ink">
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
              ) : null}
            </div>
            <GlassButton
              variant="icon"
              onClick={onClose}
              aria-label="Tutup panel"
              className="h-10 w-10 min-h-[44px] min-w-[44px] shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
          </div>
        ) : null}

        <div className="admin-thin-scroll flex-1 min-h-0 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
