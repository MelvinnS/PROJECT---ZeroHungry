"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";

export type ToastTone = "success" | "info" | "warning";

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastItem extends ToastOptions {
  id: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(0);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id = ++nextIdRef.current;
      setToasts((prev) => [...prev.slice(-2), { ...options, id }]);

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 4000);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="admin-root pointer-events-none fixed top-[60px] left-1/2 -translate-x-1/2 md:top-auto md:bottom-5 md:left-auto md:right-5 md:translate-x-0 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.tone === "warning"
              ? AlertCircle
              : toast.tone === "info"
              ? Info
              : CheckCircle2;

          return (
            <div
              key={toast.id}
              role="status"
              className="glass-surface-lg animate-popover-in pointer-events-auto relative overflow-hidden rounded-2xl px-4 py-3 text-sm text-ink"
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    toast.tone === "warning"
                      ? "text-[#E0A100]"
                      : toast.tone === "info"
                      ? "text-[#2F6FDB]"
                      : "text-[#1E6B43] dark:text-[#9BF5A8]"
                  }`}
                  aria-hidden="true"
                />
                <p className="flex-1 text-xs sm:text-[13px] font-medium leading-snug">
                  {toast.message}
                </p>
                {toast.actionLabel && toast.onAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      dismissToast(toast.id);
                    }}
                    className="shrink-0 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8] hover:opacity-80 cursor-pointer"
                  >
                    {toast.actionLabel}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Tutup notifikasi"
                  className="shrink-0 rounded-full p-1 text-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div
                aria-hidden="true"
                className="animate-toast-progress absolute bottom-0 left-0 right-0 h-0.5 bg-[#1E6B43] dark:bg-[#9BF5A8]"
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
