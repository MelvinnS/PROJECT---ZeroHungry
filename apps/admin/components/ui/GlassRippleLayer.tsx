"use client";

import type { GlassRippleItem } from "@/hooks/useGlassRipple";

interface GlassRippleLayerProps {
  ripples: GlassRippleItem[];
  onRemoveRipple?: (id: number) => void;
}

export function GlassRippleLayer({
  ripples,
  onRemoveRipple,
}: GlassRippleLayerProps) {
  if (ripples.length === 0) return null;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          onAnimationEnd={() => onRemoveRipple?.(ripple.id)}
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
