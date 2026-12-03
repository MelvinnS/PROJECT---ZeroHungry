"use client";

import React from "react";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/admin/ui/GlassRippleLayer";

export type GlassButtonVariant =
  | "primary"
  | "outline"
  | "white"
  | "ghost"
  | "icon"
  | "danger";

export interface GlassButtonProps
  extends React.ComponentPropsWithRef<"button"> {
  variant?: GlassButtonVariant;
  rippleTone?: "dark" | "light";
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<GlassButtonVariant, string> = {
  primary:
    "bg-[#1E6B43] text-white hover:bg-[#185736] shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
  outline:
    "bg-bg-inner text-ink border border-border-subtle hover:bg-bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
  white:
    "bg-white text-[#1E6B43] hover:bg-[#E6F4EA] shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
  ghost:
    "bg-transparent text-muted hover:bg-green-100/60 hover:text-[#1E6B43] dark:hover:text-[#9BF5A8]",
  icon: "bg-bg-inner text-ink border border-border-subtle hover:bg-bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
  danger:
    "bg-[#D92D20] text-white hover:bg-[#B42318] shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
};

export function GlassButton({
  variant = "outline",
  rippleTone,
  className = "",
  children,
  onPointerDown,
  onKeyDown,
  disabled,
  type = "button",
  ref,
  ...props
}: GlassButtonProps) {
  const resolvedTone =
    rippleTone ??
    (variant === "primary" || variant === "danger" ? "dark" : "light");

  const {
    ripples,
    isBlurring,
    removeRipple,
    onPointerDown: handleRipplePointerDown,
    onKeyDown: handleRippleKeyDown,
  } = useGlassRipple({
    tone: resolvedTone,
    disabled: Boolean(disabled),
  });

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onPointerDown={(e) => {
        handleRipplePointerDown(e);
        onPointerDown?.(e);
      }}
      onKeyDown={(e) => {
        handleRippleKeyDown(e);
        onKeyDown?.(e);
      }}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } inline-flex items-center justify-center gap-2 rounded-full font-semibold cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${className}`}
      {...props}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <span className="glass-interactive-content relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
