"use client";

import React from "react";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

export type GlassButtonVariant =
  | "primary"
  | "outline"
  | "white"
  | "ghost"
  | "icon";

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
    "bg-white text-[#111111] border border-[#EAEAEA] hover:bg-[#F5F5F5] shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
  white:
    "bg-white text-[#1E6B43] hover:bg-[#E6F4EA] shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
  ghost:
    "bg-transparent text-[#6B6B6B] hover:bg-[#E6F4EA]/60 hover:text-[#1E6B43]",
  icon: "bg-white text-[#111111] border border-[#EAEAEA] hover:bg-[#F5F5F5] shadow-[0_1px_2px_rgba(0,0,0,0.04)]",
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
    rippleTone ?? (variant === "primary" ? "dark" : "light");

  const {
    ripples,
    isBlurring,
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
      <GlassRippleLayer ripples={ripples} />
      <span className="glass-interactive-content relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
