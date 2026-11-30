"use client";

import React, { useEffect, useRef, useState } from "react";

function getReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface RevealProps {
  children: React.ReactNode;
  delay?: number; // ms
  className?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  className = "",
}) => {
  // Initialise lazily so SSR shows content; on client, reduced-motion users see it immediately
  const [visible, setVisible] = useState<boolean>(() => getReducedMotion());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Already visible (reduced-motion or already intersected)
    if (visible) return;

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setVisible(true), delay);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, visible]);

  // For reduced-motion or SSR, render without animation wrapper
  if (getReducedMotion()) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(16px)",
        transition: visible
          ? `opacity 0.5s ease ${delay}ms, transform 0.5s ease ${delay}ms`
          : "none",
      }}
    >
      {children}
    </div>
  );
};
