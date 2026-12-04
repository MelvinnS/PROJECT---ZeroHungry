"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";
import { computePopoverPosition } from "@/lib/admin/popover-position";

export interface GlassSelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: GlassSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  ariaLabel: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function GlassSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih opsi...",
  searchPlaceholder = "Cari opsi...",
  searchable = false,
  ariaLabel,
  id,
  disabled = false,
  className = "",
}: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 220 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.hint && o.hint.toLowerCase().includes(q))
    );
  }, [options, query]);

  const updatePosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect || typeof window === "undefined") return;
    const width = Math.min(Math.max(rect.width, 200), window.innerWidth - 16);
    const pos = computePopoverPosition(
      rect,
      { width, height: 260 },
      { width: window.innerWidth, height: window.innerHeight },
      "left",
      6
    );
    setCoords({ top: pos.top, left: pos.left, width });
  };

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      updatePosition();
      const idx = Math.max(
        0,
        filtered.findIndex((o) => o.value === value)
      );
      setActiveIdx(idx);
      if (searchable) {
        searchRef.current?.focus();
      }
    });

    const onOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        !triggerRef.current?.contains(t) &&
        !listRef.current?.contains(t)
      ) {
        setOpen(false);
      }
    };
    const onResize = () => updatePosition();
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setQuery("");
        setOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) =>
        filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      onChange(filtered[activeIdx].value);
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => {
          setQuery("");
          setOpen((v) => !v);
        }}
        onKeyDown={handleKeyDown}
        className={`inline-flex items-center justify-between gap-2 rounded-[10px] bg-bg-input border border-[var(--border)] px-3 text-left text-[13px] text-ink transition-colors hover:border-[#1E6B43]/50 focus:outline-none focus:ring-2 focus:ring-[#1E6B43] disabled:opacity-50 cursor-pointer ${className}`}
      >
        <span className={`truncate ${selected ? "text-ink" : "text-muted"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              onKeyDown={handleKeyDown}
              style={{
                top: coords.top,
                left: coords.left,
                width: coords.width,
              }}
              className="admin-root animate-popover-in fixed z-[110] rounded-[14px] bg-[rgba(255,255,255,0.98)] dark:bg-[rgba(27,36,32,0.98)] backdrop-blur-md border border-[var(--border)] p-1.5 shadow-[0_14px_34px_rgba(16,24,20,0.16)]"
            >
              {searchable ? (
                <div className="relative mb-1.5 px-1 pt-0.5">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIdx(0);
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="h-[34px] w-full rounded-[8px] bg-[var(--bg-soft)] border border-[var(--border)] pl-8 pr-2.5 text-[12px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
                  />
                </div>
              ) : null}

              <div className="admin-thin-scroll max-h-[220px] overflow-y-auto space-y-0.5">
                {filtered.length === 0 ? (
                  <p className="px-3 py-3 text-center text-[12px] text-muted">
                    Tidak ada pilihan yang cocok.
                  </p>
                ) : (
                  filtered.map((opt, idx) => {
                    const isSelected = opt.value === value;
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                          triggerRef.current?.focus();
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12.5px] cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[var(--mint-100)] font-semibold text-[#1E6B43]"
                            : isActive
                            ? "bg-[var(--bg-soft)] text-ink"
                            : "text-ink hover:bg-[var(--bg-soft)]"
                        }`}
                      >
                        <span className="min-w-0 truncate">
                          {opt.label}
                          {opt.hint ? (
                            <span className="ml-1.5 text-[11px] text-muted font-normal">
                              {opt.hint}
                            </span>
                          ) : null}
                        </span>
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
