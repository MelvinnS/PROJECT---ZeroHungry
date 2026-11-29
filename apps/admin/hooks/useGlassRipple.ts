"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface GlassRippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
  tone: "dark" | "light";
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function computeRippleGeometry(
  rect: RectLike,
  clientX?: number,
  clientY?: number
): { x: number; y: number; size: number } {
  const hasPointerCoords =
    typeof clientX === "number" &&
    typeof clientY === "number" &&
    (clientX !== 0 || clientY !== 0);

  const x = hasPointerCoords ? clientX - rect.left : rect.width / 2;
  const y = hasPointerCoords ? clientY - rect.top : rect.height / 2;
  const size = Math.max(rect.width, rect.height, 44);

  return { x, y, size };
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
  const blurTimerRef = useRef<number | null>(null);
  const fallbackTimersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    const timers = fallbackTimersRef.current;
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const removeRipple = useCallback((id: number) => {
    const timer = fallbackTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      fallbackTimersRef.current.delete(id);
    }
    setRipples((prev) => prev.filter((item) => item.id !== id));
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
      const { x, y, size } = computeRippleGeometry(rect, clientX, clientY);
      const id = ++nextIdRef.current;

      setRipples((prev) => [
        ...prev.slice(-5),
        { id, x, y, size, tone: overrideTone ?? tone },
      ]);
      setIsBlurring(true);

      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        setIsBlurring(false);
      }, 250);

      // Safety fallback in case animationend doesn't fire (e.g., hidden tab)
      const fallbackId = window.setTimeout(() => {
        removeRipple(id);
      }, 800);
      fallbackTimersRef.current.set(id, fallbackId);
    },
    [disabled, tone, removeRipple]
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
    removeRipple,
    onPointerDown,
    onKeyDown,
  };
}
