"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface GlassRippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
  tone: "dark" | "light";
}

interface UseGlassRippleOptions {
  tone?: "dark" | "light";
  disabled?: boolean;
}

export function useGlassRipple({
  tone = "light",
  disabled = false,
}: UseGlassRippleOptions = {}) {
  const [ripples, setRipples] = useState<GlassRippleItem[]>([]);
  const [isBlurring, setIsBlurring] = useState(false);
  const nextIdRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerRipple = useCallback(
    (
      target: HTMLElement,
      clientX?: number,
      clientY?: number,
      overrideTone?: "dark" | "light"
    ) => {
      if (disabled) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) return;

      const rect = target.getBoundingClientRect();
      const x =
        typeof clientX === "number" && clientX !== 0
          ? clientX - rect.left
          : rect.width / 2;
      const y =
        typeof clientY === "number" && clientY !== 0
          ? clientY - rect.top
          : rect.height / 2;
      const size = Math.max(rect.width, rect.height, 44);
      const id = ++nextIdRef.current;

      setRipples((prev) => [
        ...prev,
        { id, x, y, size, tone: overrideTone ?? tone },
      ]);
      setIsBlurring(true);

      const blurTimer = window.setTimeout(() => {
        setIsBlurring(false);
      }, 250);

      const removeTimer = window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 680);

      timeoutsRef.current.push(blurTimer, removeTimer);
    },
    [disabled, tone]
  );

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      triggerRipple(event.currentTarget, event.clientX, event.clientY);
    },
    [triggerRipple]
  );

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        triggerRipple(event.currentTarget);
      }
    },
    [triggerRipple]
  );

  return {
    ripples,
    isBlurring,
    triggerRipple,
    onPointerDown,
    onKeyDown,
  };
}
