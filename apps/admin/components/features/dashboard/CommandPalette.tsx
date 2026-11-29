"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Search, X } from "lucide-react";
import {
  COMMAND_SEARCH_ITEMS,
  type CommandSearchEntry,
  type SidebarMenuId,
} from "@/lib/dashboard-data";
import { GlassOverlay } from "@/components/ui/GlassOverlay";
import { GlassButton } from "@/components/ui/GlassButton";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoute: (route: SidebarMenuId) => void;
}

const GROUPS: CommandSearchEntry["group"][] = [
  "Bahan",
  "Resep",
  "Pengguna",
  "Laporan",
];

function PaletteResultRow({
  entry,
  isSelected,
  onSelect,
}: {
  entry: CommandSearchEntry;
  isSelected: boolean;
  onSelect: (entry: CommandSearchEntry) => void;
}) {
  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({ tone: "light" });

  return (
    <button
      type="button"
      onClick={() => onSelect(entry)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left cursor-pointer ${
        isSelected
          ? "bg-green-100 text-[#1E6B43] dark:text-[#9BF5A8]"
          : "hover:bg-bg-card text-ink"
      }`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <span className="glass-interactive-content relative z-10 flex w-full items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {entry.title}
          </span>
          <span className="block truncate text-xs text-muted">
            {entry.subtitle}
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
      </span>
    </button>
  );
}

export function CommandPalette({
  isOpen,
  onClose,
  onSelectRoute,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useBodyScrollLock(isOpen);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_SEARCH_ITEMS;
    return COMMAND_SEARCH_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      setQuery("");
      setSelectedIndex(0);
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0
            ? (prev - 1 + filtered.length) % filtered.length
            : 0
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        onSelectRoute(filtered[selectedIndex].route);
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose, onSelectRoute]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="admin-root fixed inset-0 z-[100] flex items-start justify-center md:pt-20 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat Command Palette"
    >
      <GlassOverlay onClick={onClose} />

      <div className="glass-modal-surface animate-glass-modal-in relative z-10 flex h-full w-full flex-col md:h-auto md:max-h-[75dvh] md:max-w-xl md:rounded-[28px] overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5 sm:px-5">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Cari bahan, resep, pengguna, atau laporan..."
            aria-label="Kata kunci pencarian"
            className="h-9 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex rounded-md border border-border-subtle px-1.5 py-0.5 text-[10px] font-semibold text-muted">
            ESC
          </kbd>
          <GlassButton
            variant="icon"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="h-9 w-9 min-h-[44px] min-w-[44px] md:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">
              Tidak ada hasil untuk &ldquo;{query}&rdquo;
            </div>
          ) : (
            GROUPS.map((group) => {
              const items = filtered.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                    {group}
                  </p>
                  <div className="space-y-1">
                    {items.map((item) => {
                      const flatIndex = filtered.findIndex(
                        (f) => f.id === item.id
                      );
                      return (
                        <PaletteResultRow
                          key={item.id}
                          entry={item}
                          isSelected={flatIndex === selectedIndex}
                          onSelect={(entry) => {
                            onSelectRoute(entry.route);
                            onClose();
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
