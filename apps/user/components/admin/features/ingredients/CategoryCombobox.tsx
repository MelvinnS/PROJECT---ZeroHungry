"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Apple,
  Beef,
  Box,
  Candy,
  Carrot,
  Check,
  ChevronDown,
  Croissant,
  CupSoda,
  Droplet,
  Drumstick,
  Egg,
  Fish,
  Flame,
  Leaf,
  Milk,
  Package,
  Plus,
  Search,
  Snowflake,
  Soup,
  Tag,
  Utensils,
  Wheat,
  X,
} from "lucide-react";
import {
  CATEGORY_COLOR_SWATCHES,
  validateNewCategoryName,
  type CategoryIconKey,
  type IngredientCategoryItem,
} from "@/lib/admin/data/ingredient-categories";

export const CATEGORY_ICON_MAP: Record<
  CategoryIconKey,
  React.ComponentType<{ className?: string }>
> = {
  apple: Apple,
  leaf: Leaf,
  carrot: Carrot,
  bean: Box,
  wheat: Wheat,
  beef: Beef,
  drumstick: Drumstick,
  fish: Fish,
  egg: Egg,
  milk: Milk,
  box: Box,
  flame: Flame,
  droplet: Droplet,
  candy: Candy,
  croissant: Croissant,
  utensils: Utensils,
  package: Package,
  cup: CupSoda,
  snowflake: Snowflake,
  soup: Soup,
  tag: Tag,
};

const ICON_CHOICES: CategoryIconKey[] = [
  "apple",
  "leaf",
  "carrot",
  "wheat",
  "beef",
  "fish",
  "egg",
  "milk",
  "flame",
  "croissant",
  "soup",
  "tag",
];

interface CategoryComboboxProps {
  value: string;
  categories: IngredientCategoryItem[];
  onChange: (categoryName: string) => void;
  onCreateCategory: (cat: IngredientCategoryItem) => void;
  ariaLabel?: string;
}

export function CategoryCombobox({
  value,
  categories,
  onChange,
  onCreateCategory,
  ariaLabel = "Pilih kategori bahan",
}: CategoryComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState<CategoryIconKey>("tag");
  const [newColor, setNewColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [newParentId, setNewParentId] = useState("");
  const [createErr, setCreateErr] = useState<string | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedCat = useMemo(
    () => categories.find((c) => c.name === value),
    [categories, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, query]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => searchRef.current?.focus());
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setCreating(false);
    };
    const onPos = () => {
      setRect(triggerRef.current?.getBoundingClientRect() ?? null);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("resize", onPos);
    window.addEventListener("scroll", onPos, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", onPos);
      window.removeEventListener("scroll", onPos, true);
    };
  }, [open]);

  const popoverStyle: React.CSSProperties = useMemo(() => {
    if (!rect || typeof window === "undefined") return { top: 0, left: 0 };
    const width = Math.max(rect.width, 280);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estH = creating ? 360 : 320;
    const top =
      spaceBelow >= estH || spaceBelow >= rect.top
        ? rect.bottom + 6
        : Math.max(8, rect.top - estH - 6);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    return { position: "fixed", top, left, width, zIndex: 130 };
  }, [rect, creating]);

  const SelectedIcon = selectedCat
    ? CATEGORY_ICON_MAP[selectedCat.icon] ?? Tag
    : Tag;

  const openMiniForm = (prefill = "") => {
    setNewName(prefill);
    setNewIcon("tag");
    setNewColor(CATEGORY_COLOR_SWATCHES[0]);
    setNewParentId("");
    setCreateErr(null);
    setCreating(true);
  };

  const submitNewCategory = () => {
    const err = validateNewCategoryName(newName, categories);
    if (err) {
      setCreateErr(err);
      return;
    }
    const created: IngredientCategoryItem = {
      id: `cat-custom-${Date.now()}`,
      name: newName.trim(),
      icon: newIcon,
      color: newColor,
      parentId: newParentId || undefined,
      isDefault: false,
    };
    onCreateCategory(created);
    onChange(created.name);
    setCreating(false);
    setOpen(false);
    setQuery("");
  };

  return (
    <div>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          setRect(triggerRef.current?.getBoundingClientRect() ?? null);
          setQuery("");
          setCreating(false);
          setOpen((v) => !v);
        }}
        className="flex h-[36px] w-full items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-left text-[12.5px] text-ink cursor-pointer hover:border-[#1E6B43]/50"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"
            style={{ backgroundColor: selectedCat?.color ?? "#1E6B43" }}
          >
            <SelectedIcon className="h-3 w-3" />
          </span>
          <span className="truncate font-medium">
            {selectedCat?.name || value || "Pilih kategori..."}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              style={popoverStyle}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[0_18px_44px_rgba(15,23,20,0.22)] overflow-hidden"
            >
              {creating ? (
                <div className="p-3 space-y-2.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-ink">Tambah Kategori Baru</p>
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      aria-label="Tutup form kategori"
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Nama Kategori (3–40 karakter)
                    </label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        setCreateErr(null);
                      }}
                      placeholder="Contoh: Fermentasi Tradisional"
                      className="h-[32px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Ikon
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {ICON_CHOICES.map((ic) => {
                        const IcComp = CATEGORY_ICON_MAP[ic];
                        return (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => setNewIcon(ic)}
                            className={`flex h-7 w-7 items-center justify-center rounded-[7px] border cursor-pointer ${
                              newIcon === ic
                                ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#14532D]"
                                : "border-[var(--border)] bg-[var(--bg-soft)] text-muted"
                            }`}
                          >
                            <IcComp className="h-3.5 w-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Warna
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_COLOR_SWATCHES.map((clr) => (
                        <button
                          key={clr}
                          type="button"
                          onClick={() => setNewColor(clr)}
                          aria-label={`Pilih warna ${clr}`}
                          className={`h-5 w-5 rounded-full cursor-pointer ${
                            newColor === clr
                              ? "ring-2 ring-offset-2 ring-[#1E6B43]"
                              : ""
                          }`}
                          style={{ backgroundColor: clr }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-muted">
                      Induk Kategori (Opsional)
                    </label>
                    <select
                      value={newParentId}
                      onChange={(e) => setNewParentId(e.target.value)}
                      className="h-[32px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2 text-[12px] text-ink"
                    >
                      <option value="">Tanpa induk</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {createErr ? (
                    <p className="text-[11px] text-[#D92D20]">{createErr}</p>
                  ) : null}
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="h-[30px] rounded-[8px] border border-[var(--border)] px-2.5 text-[11.5px] font-medium text-ink cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={submitNewCategory}
                      className="h-[30px] rounded-[8px] bg-[#1E6B43] px-3 text-[11.5px] font-semibold text-white cursor-pointer"
                    >
                      Simpan Kategori
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 border-b border-[var(--border)] px-2.5 py-2">
                    <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
                    <input
                      ref={searchRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari kategori bahan..."
                      className="w-full bg-transparent text-[12px] text-ink placeholder:text-muted focus:outline-none"
                    />
                  </div>
                  <div className="max-h-[220px] overflow-y-auto p-1 admin-thin-scroll">
                    {filtered.length === 0 ? (
                      <div className="p-2 text-center space-y-2">
                        <p className="text-[11.5px] text-muted">
                          Kategori tidak ditemukan.
                        </p>
                        {query.trim() ? (
                          <button
                            type="button"
                            onClick={() => openMiniForm(query.trim())}
                            className="inline-flex h-[30px] items-center gap-1 rounded-[8px] bg-[var(--mint-100)] px-3 text-[11.5px] font-semibold text-[#14532D] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Buat kategori &ldquo;{query.trim()}&rdquo;
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      filtered.map((c) => {
                        const Ic = CATEGORY_ICON_MAP[c.icon] ?? Tag;
                        const isSel = c.name === value;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onChange(c.name);
                              setOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] cursor-pointer ${
                              isSel
                                ? "bg-[var(--mint-100)] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
                                : "text-ink hover:bg-[var(--bg-soft)]"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"
                                style={{ backgroundColor: c.color }}
                              >
                                <Ic className="h-3 w-3" />
                              </span>
                              <span className="truncate">{c.name}</span>
                            </span>
                            {isSel ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" />
                            ) : null}
                          </button>
                        );
                      })
                    )}
                  </div>
                  <div className="border-t border-[var(--border)] p-1.5">
                    <button
                      type="button"
                      onClick={() => openMiniForm(query.trim())}
                      className="flex w-full h-[32px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-semibold text-[#1E6B43] hover:bg-[var(--mint-50)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah kategori baru
                    </button>
                  </div>
                </>
              )}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
