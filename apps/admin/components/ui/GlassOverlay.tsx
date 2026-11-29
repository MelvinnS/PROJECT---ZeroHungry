"use client";

import React from "react";

interface GlassOverlayProps {
  closing?: boolean;
  onClick?: () => void;
  className?: string;
}

export function GlassOverlay({
  closing = false,
  onClick,
  className = "",
}: GlassOverlayProps) {
  return (
    <div
      aria-hidden="true"
      onClick={onClick}
      className={`glass-overlay fixed inset-0 ${
        closing ? "glass-overlay--exit" : "glass-overlay--enter"
      } ${className}`}
    />
  );
}
