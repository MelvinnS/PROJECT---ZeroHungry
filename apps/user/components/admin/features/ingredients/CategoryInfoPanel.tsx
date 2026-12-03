"use client";

import React, { useEffect, useRef } from "react";
import {
  Filter,
  FolderCog,
  Leaf,
  Lightbulb,
  Snowflake,
  Sun,
  Tag,
  Thermometer,
  X,
} from "lucide-react";
import type { IngredientItem, StorageTemperature } from "@/lib/admin/dashboard-data";
import {
  computeCategoryStats,
  formatDecimalId,
  getCategoryMetadata,
  type IngredientCategoryItem,
} from "@/lib/admin/data/ingredient-categories";
import { CATEGORY_ICON_MAP } from "@/components/admin/features/ingredients/CategoryCombobox";
import { GlassButton } from "@/components/admin/ui/GlassButton";

const TEMP_LABEL: Record<
  StorageTemperature,
  {
    label: string;
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }
> = {
  room: { label: "Suhu Ruang", Icon: Sun },
  fridge: { label: "Kulkas (4°C)", Icon: Thermometer },
  freezer: { label: "Freezer (-18°C)", Icon: Snowflake },
};

interface CategoryInfoPanelProps {
  categoryName: string | null;
  categoryMeta?: IngredientCategoryItem;
  anchorRect: DOMRect | null;
  ingredients: IngredientItem[];
  onClose: () => void;
  onFilterCategory: (categoryName: string) => void;
  onManageCategories: () => void;
  onSelectIngredient: (item: IngredientItem) => void;
}

export function CategoryInfoPanel({
  categoryName,
  categoryMeta,
  anchorRect,
  ingredients,
  onClose,
  onFilterCategory,
  onManageCategories,
  onSelectIngredient,
}: CategoryInfoPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!categoryName) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [categoryName, onClose]);

  useEffect(() => {
    if (!categoryName) return;
    panelRef.current?.focus();
  }, [categoryName]);

  if (!categoryName) return null;

  const stats = computeCategoryStats(categoryName, ingredients);
  const metaInfo = getCategoryMetadata(categoryName);
  const CatIcon = categoryMeta
    ? CATEGORY_ICON_MAP[categoryMeta.icon] ?? Tag
    : Tag;
  const accentColor = categoryMeta?.color ?? "#1E6B43";
  const tempMeta = TEMP_LABEL[stats.recommendedTemp];
  const TempIcon = tempMeta.Icon;

  // Hitung posisi popover desktop agar selalu masuk viewport
  let desktopStyle: React.CSSProperties | undefined;
  if (anchorRect && typeof window !== "undefined" && window.innerWidth >= 768) {
    const panelW = 360;
    const panelH = 440;
    const pad = 16;
    let left = anchorRect.left;
    if (left + panelW > window.innerWidth - pad) {
      left = Math.max(pad, window.innerWidth - panelW - pad);
    }
    let top = anchorRect.bottom + 8;
    if (top + panelH > window.innerHeight - pad) {
      top = Math.max(pad, anchorRect.top - panelH - 8);
    }
    desktopStyle = { position: "fixed", top, left, width: panelW };
  }

  return (
    <div
      className="fixed inset-0 z-[80]"
      role="dialog"
      aria-modal="true"
      aria-label={`Informasi kategori ${categoryName}`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/25 md:bg-transparent backdrop-blur-[1px] md:backdrop-blur-none transition-opacity duration-150"
      />

      {/* Panel: Bottom sheet pada mobile (<768px), Popover melayang pada desktop */}
      <div
        ref={panelRef}
        tabIndex={-1}
        style={desktopStyle}
        className="fixed inset-x-0 bottom-0 md:inset-auto z-[81] max-h-[85vh] overflow-y-auto rounded-t-[20px] md:rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-md)] p-4 space-y-3.5 outline-none animate-category-panel"
      >
        {/* Drag handle mobile */}
        <div className="mx-auto h-1 w-10 rounded-full bg-[var(--border)] md:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-10 w-10 shrink-0 rounded-[12px] flex items-center justify-center border"
              style={{
                backgroundColor: `${accentColor}18`,
                borderColor: `${accentColor}40`,
                color: accentColor,
              }}
            >
              <CatIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                Informasi Kategori
              </p>
              <h3 className="text-[15px] font-bold text-ink truncate">
                {categoryName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel kategori"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-[var(--bg-soft)] hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Deskripsi */}
        <p className="text-[12px] leading-relaxed text-[var(--text-2)]">
          {metaInfo.description}
        </p>

        {/* Statistik Live dari Store */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
            <p className="text-[10.5px] text-muted">Jumlah Bahan</p>
            <p className="text-[14px] font-bold text-ink tabular-nums">
              {stats.count} komoditas
            </p>
          </div>
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
            <p className="text-[10.5px] text-muted">Rerata Umur Simpan</p>
            <p className="text-[14px] font-bold text-ink tabular-nums">
              {stats.count > 0
                ? `${formatDecimalId(stats.avgShelfLifeDays, 1)} hari`
                : "—"}
            </p>
          </div>
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
            <p className="text-[10.5px] text-muted">Suhu Disarankan</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-ink">
              <TempIcon className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden={true} />
              <span>{tempMeta.label}</span>
            </p>
          </div>
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2">
            <p className="text-[10.5px] text-muted">Rerata Jejak Karbon</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-[#1E6B43] dark:text-[#9BF5A8] tabular-nums">
              <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {stats.count > 0
                  ? `${formatDecimalId(stats.avgCarbonFactor, 2)} kg CO₂e`
                  : "—"}
              </span>
            </p>
          </div>
        </div>

        {/* 5 Contoh Bahan Teratas */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold text-muted">
            Contoh Bahan Teratas ({stats.topItems.length})
          </p>
          {stats.topItems.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[var(--border)] px-3 py-2 text-[11.5px] text-muted">
              Belum ada komoditas terdaftar pada kategori ini.
            </p>
          ) : (
            <ul className="space-y-1">
              {stats.topItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectIngredient(item);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] hover:bg-[var(--bg-soft)] transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-ink truncate">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted tabular-nums">
                      {item.shelfLife.replace(".", ",")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Tips Penyimpanan */}
        <div className="rounded-[10px] bg-[var(--mint-50)] border border-[var(--border)] p-2.5 flex items-start gap-2">
          <Lightbulb
            className="h-4 w-4 shrink-0 text-[#1E6B43] dark:text-[#9BF5A8] mt-0.5"
            aria-hidden="true"
          />
          <div className="text-[11.5px] leading-snug text-ink">
            <span className="font-semibold">Tips Penyimpanan: </span>
            {metaInfo.storageTip}
          </div>
        </div>

        {/* Aksi */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <GlassButton
            variant="primary"
            onClick={() => {
              onFilterCategory(categoryName);
              onClose();
            }}
            className="h-[34px] flex-1 px-3 text-[12px]"
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filter tabel ke kategori ini</span>
          </GlassButton>
          <GlassButton
            variant="outline"
            onClick={() => {
              onClose();
              onManageCategories();
            }}
            className="h-[34px] px-3 text-[12px]"
          >
            <FolderCog className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kelola</span>
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
