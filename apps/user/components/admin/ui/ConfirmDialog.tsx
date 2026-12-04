"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassButton } from "@/components/admin/ui/GlassButton";

interface ConfirmDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
}

export function ConfirmDialog({
  isOpen,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "danger",
}: ConfirmDialogProps) {
  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onCancel}
      maxWidthClass="max-w-md"
      zIndexClass="z-[85]"
      mobileAsSheet={false}
      title={
        <span className="inline-flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full ${
              variant === "danger"
                ? "bg-[#FEE4E2] text-[#D92D20]"
                : "bg-green-100 text-[#1E6B43]"
            }`}
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>{title}</span>
        </span>
      }
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <GlassButton
            variant="outline"
            onClick={onCancel}
            className="min-h-[44px] px-5 py-2 text-sm"
          >
            {cancelLabel}
          </GlassButton>
          <GlassButton
            variant={variant}
            onClick={onConfirm}
            className="min-h-[44px] px-5 py-2 text-sm"
          >
            {confirmLabel}
          </GlassButton>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{description}</p>
    </GlassModal>
  );
}
