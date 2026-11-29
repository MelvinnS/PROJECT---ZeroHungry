"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function GlassModal({
  isOpen,
  onClose,
  title,
  description,
  children,
}: GlassModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glass-modal-title"
    >
      <div
        className="glass-overlay animate-overlay-enter fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="glass-modal-panel animate-modal-enter relative z-10 w-full max-w-lg rounded-[28px] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="glass-modal-title"
              className="text-xl font-bold text-[#111111]"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[#6B6B6B]">{description}</p>
            ) : null}
          </div>
          <GlassButton
            ref={closeButtonRef}
            variant="icon"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="h-11 w-11 shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
