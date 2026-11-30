"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderCog,
  Info,
  Leaf,
  Pencil,
  Plus,
  Search,
  Snowflake,
  Sun,
  Tag,
  Thermometer,
  Trash2,
} from "lucide-react";
import {
  formatNumberID,
  type IngredientItem,
  type StorageTemperature,
} from "@/lib/dashboard-data";
import {
  CATEGORY_COLOR_SWATCHES,
  DEFAULT_INGREDIENT_CATEGORIES,
  formatDecimalId,
  ingredientCategoriesAdapter,
  normalizeLegacyCategory,
  validateNewCategoryName,
  type IngredientCategoryItem,
} from "@/lib/data/ingredient-categories";
import { CATEGORY_ICON_MAP } from "@/components/features/ingredients/CategoryCombobox";
import { useAdminStore } from "@/lib/admin-store";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { GlassModal } from "@/components/ui/GlassModal";
import { useToast } from "@/components/ui/ToastProvider";

interface IngredientsPageProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (item: IngredientItem) => void;
}

export const INGREDIENT_TABLE_COLUMNS = [
  { key: "select", label: "Pilih", align: "left" as const },
  { key: "commodity", label: "Komoditas", align: "left" as const },
  { key: "category", label: "Kategori", align: "left" as const },
  { key: "shelfLife", label: "Umur Simpan", align: "left" as const },
  { key: "temperature", label: "Suhu", align: "left" as const },
  { key: "portion", label: "Porsi/kg", align: "left" as const },
  { key: "carbon", label: "Jejak Karbon", align: "left" as const },
  { key: "actions", label: "Aksi", align: "right" as const },
] as const;

const TEMP_BADGE: Record<
  StorageTemperature,
  {
    label: string;
    className: string;
    Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }
> = {
  room: {
    label: "Suhu Ruang",
    className: "bg-amber-bg text-[#92400E] dark:text-[#FCD34D]",
    Icon: Sun,
  },
  fridge: {
    label: "Kulkas (4°C)",
    className: "bg-blue-bg text-[#1D4ED8] dark:text-[#93C5FD]",
    Icon: Thermometer,
  },
  freezer: {
    label: "Freezer",
    className: "bg-green-100 text-[#1E6B43] dark:text-[#9BF5A8]",
    Icon: Snowflake,
  },
};

export function IngredientsPage({
  onOpenAddModal,
  onOpenEditModal,
}: IngredientsPageProps) {
  const {
    ingredients,
    totalIngredientsCount,
    updateIngredient,
    deleteIngredient,
    bulkDeleteIngredients,
  } = useAdminStore();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<IngredientCategoryItem[]>(
    DEFAULT_INGREDIENT_CATEGORIES
  );
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tempFilter, setTempFilter] = useState<"all" | StorageTemperature>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IngredientItem | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Modal Kelola Kategori
  const [manageCatOpen, setManageCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLOR_SWATCHES[0]);
  const [newCatErr, setNewCatErr] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<{
    cat: IngredientCategoryItem;
    count: number;
    moveTo: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    ingredientCategoriesAdapter.list().then((list) => {
      if (active && list.length > 0) setCategories(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const categoryByName = useMemo(
    () => new Map(categories.map((c) => [c.name, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((item) => {
      const normalizedCat = normalizeLegacyCategory(item.category);
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        normalizedCat.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === "all" ||
        item.category === categoryFilter ||
        normalizedCat === categoryFilter;
      const matchesTemp =
        tempFilter === "all" || item.temperature === tempFilter;
      return matchesSearch && matchesCat && matchesTemp;
    });
  }, [ingredients, search, categoryFilter, tempFilter]);

  const handleDownloadCsv = () => {
    const headers = [
      "SKU",
      "Nama Bahan",
      "Kategori",
      "Umur Simpan",
      "Suhu",
      "Porsi/kg",
      "Jejak Karbon (kg CO2e)",
    ];
    const rows = filtered.map((i) => [
      i.sku,
      i.name,
      normalizeLegacyCategory(i.category),
      i.shelfLife,
      TEMP_BADGE[i.temperature].label,
      formatDecimalId(i.portionFactor, 1),
      formatDecimalId(i.carbonFactor, 2),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "database-bahan-food-rescue.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportModalOpen(false);
    showToast({
      message: "Database bahan (CSV) berhasil diunduh.",
      tone: "success",
    });
  };

  const handleAddCategoryInManager = () => {
    const err = validateNewCategoryName(newCatName, categories);
    if (err) {
      setNewCatErr(err);
      return;
    }
    const created: IngredientCategoryItem = {
      id: `cat-custom-${Date.now()}`,
      name: newCatName.trim(),
      icon: "tag",
      color: newCatColor,
      isDefault: false,
    };
    const next = [...categories, created];
    setCategories(next);
    void ingredientCategoriesAdapter.save(next);
    setNewCatName("");
    setNewCatErr(null);
    showToast({
      message: `Kategori "${created.name}" ditambahkan.`,
      tone: "success",
    });
  };

  const handleAttemptDeleteCategory = (cat: IngredientCategoryItem) => {
    const usedItems = ingredients.filter(
      (i) => normalizeLegacyCategory(i.category) === cat.name || i.category === cat.name
    );
    if (usedItems.length > 0) {
      const fallback = categories.find((c) => c.id !== cat.id)?.name ?? "Lainnya";
      setReassignTarget({ cat, count: usedItems.length, moveTo: fallback });
      return;
    }
    const next = categories.filter((c) => c.id !== cat.id);
    setCategories(next);
    void ingredientCategoriesAdapter.save(next);
    showToast({ message: `Kategori "${cat.name}" dihapus.`, tone: "info" });
  };

  const handleConfirmReassignAndDelete = () => {
    if (!reassignTarget) return;
    const { cat, moveTo } = reassignTarget;
    ingredients.forEach((item) => {
      if (
        normalizeLegacyCategory(item.category) === cat.name ||
        item.category === cat.name
      ) {
        updateIngredient(item.id, {
          name: item.name,
          category: moveTo,
          shelfLife: item.shelfLife,
          temperature: item.temperature,
          portionFactor: item.portionFactor,
          carbonFactor: item.carbonFactor,
          notes: item.notes,
          photoUrl: item.photoUrl,
        });
      }
    });
    const next = categories.filter((c) => c.id !== cat.id);
    setCategories(next);
    void ingredientCategoriesAdapter.save(next);
    setReassignTarget(null);
    showToast({
      message: `Bahan dipindahkan ke "${moveTo}" dan kategori "${cat.name}" dihapus.`,
      tone: "success",
    });
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / 10));

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Database Bahan & Komoditas Pangan"
        sdgBadge="Target SDG 12.3 Penyelamatan Pangan"
        title="Database Bahan & Komoditas Pangan"
        description="Kelola standar umur simpan higienis, suhu penyimpanan, konversi porsi, dan faktor jejak karbon per komoditas."
        rightSlot={
          <>
            <GlassButton
              variant="outline"
              onClick={() => setManageCatOpen(true)}
              className="h-[34px] px-3 text-[12.5px]"
            >
              <FolderCog className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kelola Kategori</span>
            </GlassButton>
            <GlassButton
              variant="outline"
              onClick={() => setExportModalOpen(true)}
              className="h-[34px] px-3 text-[12.5px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh CSV</span>
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={onOpenAddModal}
              className="h-[34px] px-3.5 text-[12.5px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Bahan</span>
            </GlassButton>
          </>
        }
      />

      {/* 4 Kartu Ringkasan Kompak (72-84px) dengan Tooltip Definisi */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Total Komoditas",
            value: `${formatNumberID(totalIngredientsCount)} Jenis`,
            tooltip: "Jumlah seluruh komoditas pangan aktif yang tercatat pada basis data standar.",
          },
          {
            label: "Rerata Umur Simpan",
            value: `${formatDecimalId(5.4, 1)} Hari`,
            tooltip: "Rata-rata durasi layak konsumsi komoditas berdasarkan SOP penyimpanan higienis.",
          },
          {
            label: "Potensi Hindari Emisi",
            value: `${formatDecimalId(2.84, 2)} kg CO₂e`,
            tooltip: "Estimasi rata-rata emisi gas rumah kaca yang dicegah per kilogram pangan terselamatkan.",
          },
          {
            label: "Rasio Penyelamatan",
            value: `${formatDecimalId(3.2, 1)} porsi/kg`,
            tooltip: "Rata-rata konversi 1 kilogram bahan surplus menjadi jumlah porsi siap saji.",
          },
        ].map((card) => (
          <div
            key={card.label}
            title={card.tooltip}
            className="theme-transition min-h-[76px] rounded-[14px] bg-[var(--bg-card)] p-[var(--pad-card)] border border-[var(--border)] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[11.5px] font-medium text-muted truncate">
                {card.label}
              </p>
              <span
                title={card.tooltip}
                aria-label={card.tooltip}
                className="text-muted hover:text-ink cursor-help"
              >
                <Info className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-1 text-[21px] font-bold leading-tight text-ink tabular-nums whitespace-nowrap">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Toolbar: Search + Filters */}
      <div className="theme-transition rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama bahan, SKU, atau kategori..."
              aria-label="Cari nama bahan atau SKU"
              className="h-[34px] w-full rounded-[10px] bg-[var(--bg-soft)] pl-9 pr-3 text-[12.5px] text-ink placeholder:text-muted border border-[var(--border)] focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
            />
          </div>

          <GlassSelect
            value={categoryFilter}
            onChange={(val) => setCategoryFilter(val)}
            searchable
            ariaLabel="Filter kategori komoditas"
            options={[
              { value: "all", label: `Semua Kategori (${categories.length})` },
              ...categories.map((cat) => ({ value: cat.name, label: cat.name })),
            ]}
            className="h-[34px] md:w-56"
          />

          <GlassSelect
            value={tempFilter}
            onChange={(val) => setTempFilter(val as "all" | StorageTemperature)}
            ariaLabel="Filter kondisi suhu"
            options={[
              { value: "all", label: "Semua Suhu" },
              { value: "room", label: "Suhu Ruang" },
              { value: "fridge", label: "Kulkas (4°C)" },
              { value: "freezer", label: "Freezer" },
            ]}
            className="h-[34px] md:w-44"
          />
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--mint-100)] px-3 py-2 text-[12px]">
            <span className="font-semibold text-[#14532D]">
              {selectedIds.length} komoditas dipilih
            </span>
            <div className="flex items-center gap-2">
              <GlassButton
                variant="outline"
                onClick={() => setSelectedIds([])}
                className="h-[28px] px-2.5 text-[11px]"
              >
                Batal Pilih
              </GlassButton>
              <GlassButton
                variant="danger"
                onClick={() => setBulkDeleteOpen(true)}
                className="h-[28px] px-2.5 text-[11px]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Hapus Terpilih
              </GlassButton>
            </div>
          </div>
        ) : null}

        {/* Desktop Table — Header dan Sel memakai definisi kolom tunggal (8 kolom) */}
        <div className="hidden md:block overflow-x-auto rounded-[12px] bg-bg-inner border border-[var(--border)]">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-[11px] font-semibold text-muted">
                {INGREDIENT_TABLE_COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className={`py-2.5 px-3 whitespace-nowrap ${
                      col.key === "select" ? "w-10" : ""
                    } ${col.align === "right" ? "text-right" : "text-left"}`}
                  >
                    {col.key === "select" ? (
                      <input
                        type="checkbox"
                        aria-label="Pilih semua komoditas"
                        checked={
                          filtered.length > 0 &&
                          selectedIds.length === filtered.length
                        }
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? filtered.map((i) => i.id) : []
                          )
                        }
                        className="h-4 w-4 accent-[#1E6B43] cursor-pointer"
                      />
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={INGREDIENT_TABLE_COLUMNS.length}
                    className="py-8 text-center text-[13px] text-muted"
                  >
                    Tidak ada komoditas yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const tempInfo = TEMP_BADGE[item.temperature];
                  const TempIcon = tempInfo.Icon;
                  const displayCat = normalizeLegacyCategory(item.category);
                  const catMeta = categoryByName.get(displayCat);
                  const CatIcon = catMeta
                    ? CATEGORY_ICON_MAP[catMeta.icon] ?? Tag
                    : Tag;

                  return (
                    <tr
                      key={item.id}
                      className={`${
                        item.isNew ? "animate-row-highlight" : ""
                      } hover:bg-[var(--bg-soft)]/60 transition-colors`}
                    >
                      {/* 1. Pilih */}
                      <td className="py-2 px-3">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${item.name}`}
                          checked={selectedIds.includes(item.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, item.id]
                                : prev.filter((id) => id !== item.id)
                            )
                          }
                          className="h-4 w-4 accent-[#1E6B43] cursor-pointer"
                        />
                      </td>
                      {/* 2. Komoditas (foto 36px, nama, SKU) */}
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2.5 min-w-0 max-w-[230px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            className="h-9 w-9 shrink-0 rounded-[8px] object-cover bg-bg-card border border-[var(--border)]"
                          />
                          <div className="min-w-0">
                            <p
                              className="font-semibold text-ink truncate leading-tight"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                            <p className="text-[11px] text-muted tabular-nums">
                              {item.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      {/* 3. Kategori */}
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="inline-flex h-[24px] items-center gap-1.5 rounded-full bg-[var(--bg-soft)] border border-[var(--border)] px-2.5 text-[11px] font-semibold text-ink">
                          <span
                            className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: catMeta?.color ?? "#1E6B43" }}
                          >
                            <CatIcon className="h-2.5 w-2.5" />
                          </span>
                          <span>{displayCat}</span>
                        </span>
                      </td>
                      {/* 4. Umur Simpan */}
                      <td className="py-2 px-3 font-medium text-ink whitespace-nowrap tabular-nums">
                        {item.shelfLife.replace(".", ",")}
                      </td>
                      {/* 5. Suhu */}
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex h-[24px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${tempInfo.className}`}
                        >
                          <TempIcon className="h-3 w-3" aria-hidden={true} />
                          {tempInfo.label}
                        </span>
                      </td>
                      {/* 6. Porsi/kg */}
                      <td className="py-2 px-3 font-medium text-ink whitespace-nowrap tabular-nums">
                        {formatDecimalId(item.portionFactor, 1)} porsi/kg
                      </td>
                      {/* 7. Jejak Karbon + catatan ellipsis tooltip */}
                      <td className="py-2 px-3">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap tabular-nums">
                          <Leaf className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formatDecimalId(item.carbonFactor, 2)} kg CO₂e
                        </span>
                        {item.notes ? (
                          <p
                            title={item.notes}
                            className="mt-0.5 max-w-[190px] truncate text-[11px] text-muted"
                          >
                            {item.notes}
                          </p>
                        ) : null}
                      </td>
                      {/* 8. Aksi */}
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <GlassButton
                            variant="icon"
                            onClick={() => onOpenEditModal(item)}
                            title={`Ubah ${item.name}`}
                            aria-label={`Ubah ${item.name}`}
                            className="h-8 w-8"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </GlassButton>
                          <GlassButton
                            variant="icon"
                            onClick={() => setDeleteTarget(item)}
                            title={`Hapus ${item.name}`}
                            aria-label={`Hapus ${item.name}`}
                            className="h-8 w-8 text-[#D92D20] hover:bg-[#FEE4E2]/70"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </GlassButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="space-y-2.5 md:hidden">
          {filtered.map((item) => {
            const tempInfo = TEMP_BADGE[item.temperature];
            const displayCat = normalizeLegacyCategory(item.category);
            return (
              <div
                key={item.id}
                className="rounded-[14px] bg-bg-inner p-3.5 border border-[var(--border)] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className="h-10 w-10 shrink-0 rounded-[8px] object-cover border border-[var(--border)]"
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-muted">
                        {item.sku} &bull; {item.shelfLife.replace(".", ",")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <GlassButton
                      variant="icon"
                      onClick={() => onOpenEditModal(item)}
                      aria-label={`Ubah ${item.name}`}
                      className="h-9 w-9"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </GlassButton>
                    <GlassButton
                      variant="icon"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus ${item.name}`}
                      className="h-9 w-9 text-[#D92D20]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </GlassButton>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[var(--mint-100)] px-2.5 py-0.5 font-semibold text-[#1E6B43]">
                    {displayCat}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${tempInfo.className}`}
                  >
                    {tempInfo.label}
                  </span>
                  <span className="rounded-full bg-[var(--bg-soft)] px-2.5 py-0.5 font-medium text-ink tabular-nums">
                    {formatDecimalId(item.portionFactor, 1)} porsi/kg &bull;{" "}
                    {formatDecimalId(item.carbonFactor, 2)} kg CO₂e
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-1 text-[11.5px] text-muted">
          <p>
            Menampilkan 1&ndash;{filtered.length} dari{" "}
            {formatNumberID(totalIngredientsCount)} komoditas pangan terdaftar
          </p>
          <div className="flex items-center gap-1">
            <GlassButton
              variant="icon"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              aria-label="Halaman sebelumnya"
              className="h-8 w-8"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
            <span className="px-2 font-semibold text-ink tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <GlassButton
              variant="icon"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              aria-label="Halaman berikutnya"
              className="h-8 w-8"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
          </div>
        </div>
      </div>

      {/* Modal Kelola Kategori */}
      <GlassModal
        isOpen={manageCatOpen}
        onClose={() => {
          setManageCatOpen(false);
          setReassignTarget(null);
        }}
        maxWidthClass="max-w-lg"
        title="Kelola Kategori Bahan Pangan"
        description={`${categories.length} kategori tersedia (23 bawaan + kategori kustom tersimpan di peramban).`}
      >
        <div className="space-y-3 text-[12px]">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-2">
            <p className="font-semibold text-ink">Tambah Kategori Baru</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => {
                  setNewCatName(e.target.value);
                  setNewCatErr(null);
                }}
                placeholder="Nama kategori (3–40 karakter)..."
                className="h-[34px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-[12px] text-ink"
              />
              <GlassButton
                variant="primary"
                onClick={handleAddCategoryInManager}
                className="h-[34px] px-3 text-[12px]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </GlassButton>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_COLOR_SWATCHES.map((clr) => (
                <button
                  key={clr}
                  type="button"
                  onClick={() => setNewCatColor(clr)}
                  aria-label={`Pilih warna ${clr}`}
                  className={`h-4 w-4 rounded-full cursor-pointer ${
                    newCatColor === clr ? "ring-2 ring-offset-2 ring-[#1E6B43]" : ""
                  }`}
                  style={{ backgroundColor: clr }}
                />
              ))}
            </div>
            {newCatErr ? <p className="text-[11px] text-[#D92D20]">{newCatErr}</p> : null}
          </div>

          {reassignTarget ? (
            <div className="rounded-[10px] border border-[#F59E0B]/50 bg-[#FEF3C7]/40 p-3 space-y-2">
              <p className="font-semibold text-[#92400E] dark:text-[#FDE68A]">
                Kategori &ldquo;{reassignTarget.cat.name}&rdquo; masih dipakai oleh{" "}
                {reassignTarget.count} komoditas. Pindahkan ke kategori lain terlebih dahulu:
              </p>
              <div className="flex gap-2">
                <select
                  value={reassignTarget.moveTo}
                  onChange={(e) =>
                    setReassignTarget((prev) =>
                      prev ? { ...prev, moveTo: e.target.value } : null
                    )
                  }
                  className="h-[32px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] px-2 text-[12px] text-ink"
                >
                  {categories
                    .filter((c) => c.id !== reassignTarget.cat.id)
                    .map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <GlassButton
                  variant="primary"
                  onClick={handleConfirmReassignAndDelete}
                  className="h-[32px] px-3 text-[11.5px]"
                >
                  Pindahkan & Hapus
                </GlassButton>
              </div>
            </div>
          ) : null}

          <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border)] rounded-[10px] border border-[var(--border)] admin-thin-scroll">
            {categories.map((cat) => {
              const count = ingredients.filter(
                (i) =>
                  normalizeLegacyCategory(i.category) === cat.name ||
                  i.category === cat.name
              ).length;
              return (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="font-medium text-ink truncate">
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-muted tabular-nums">
                      ({count})
                    </span>
                  </span>
                  {cat.isDefault ? (
                    <span className="text-[10.5px] text-muted">Bawaan</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAttemptDeleteCategory(cat)}
                      className="text-[11px] font-semibold text-[#D92D20] hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </GlassModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteIngredient(deleteTarget.id);
            setSelectedIds((prev) =>
              prev.filter((id) => id !== deleteTarget.id)
            );
          }
          setDeleteTarget(null);
        }}
        title="Hapus Bahan Pangan?"
        description={`Komoditas "${deleteTarget?.name ?? ""}" akan dihapus dari database standar pangan.`}
        confirmLabel="Hapus Bahan"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={bulkDeleteOpen}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => {
          bulkDeleteIngredients(selectedIds);
          setSelectedIds([]);
          setBulkDeleteOpen(false);
        }}
        title={`Hapus ${selectedIds.length} Komoditas Terpilih?`}
        description="Seluruh komoditas yang dipilih akan dihapus permanen dari database standar pangan."
        confirmLabel="Hapus Semua"
        variant="danger"
      />

      <GlassModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        maxWidthClass="max-w-sm"
        title="Unduh Database Bahan (CSV)"
        description={`Ekspor ${filtered.length} komoditas sesuai filter aktif dalam format CSV.`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setExportModalOpen(false)}
              className="h-[34px] px-4 text-[12px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={handleDownloadCsv}
              className="h-[34px] px-4 text-[12px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Unduh CSV
            </GlassButton>
          </div>
        }
      >
        <p className="text-[12px] text-muted">
          Berkas CSV mencakup kolom SKU, Nama Bahan, Kategori, Umur Simpan,
          Suhu Penyimpanan, Rasio Porsi/kg, dan Jejak Karbon (format angka id-ID).
        </p>
      </GlassModal>
    </div>
  );
}
