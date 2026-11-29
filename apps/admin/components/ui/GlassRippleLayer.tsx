"use client";

import type { GlassRippleItem } from "@/hooks/useGlassRipple";

interface GlassRippleLayerProps {
  ripples: GlassRippleItem[];
}

export function GlassRippleLayer({ ripples }: GlassRippleLayerProps) {
  if (ripples.length === 0) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className={`glass-ripple-circle ${
            ripple.tone === "dark"
              ? "glass-ripple-circle--dark"
              : "glass-ripple-circle--light"
          }`}
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
          }}
        />
      ))}
    </span>
  );
}
