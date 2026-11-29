"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Leaf,
  Pencil,
  Plus,
  Search,
  Snowflake,
  Sun,
  Thermometer,
  Trash2,
} from "lucide-react";
import {
  INGREDIENT_CATEGORIES,
  formatNumberID,
  type IngredientItem,
  type StorageTemperature,
} from "@/lib/dashboard-data";
import { useAdminStore } from "@/lib/admin-store";
import { GlassButton } from "@/components/ui/GlassButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { GlassModal } from "@/components/ui/GlassModal";
import { useToast } from "@/components/ui/ToastProvider";

interface IngredientsPageProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (item: IngredientItem) => void;
}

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
    deleteIngredient,
    bulkDeleteIngredients,
  } = useAdminStore();
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tempFilter, setTempFilter] = useState<"all" | StorageTemperature>(
    "all"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IngredientItem | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === "all" || item.category === categoryFilter;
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
      "CO2e/kg",
    ];
    const rows = filtered.map((i) => [
      i.sku,
      i.name,
      i.category,
      i.shelfLife,
      TEMP_BADGE[i.temperature].label,
      String(i.portionFactor),
      String(i.carbonFactor),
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

  const totalPages = 25;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-muted">
            Standar Nutrisi &amp; Logistik Pangan &rsaquo;{" "}
            <span className="text-[#1E6B43] dark:text-[#9BF5A8] font-semibold">
              SDG 12.3 Zero Food Waste Target
            </span>
          </p>
          <h1 className="mt-2 text-[clamp(1.5rem,2.8vw,2.25rem)] font-bold tracking-[-0.02em] text-ink">
            Database Bahan &amp; Komoditas Pangan
          </h1>
          <p className="mt-1.5 text-sm text-muted max-w-2xl">
            Kelola standar umur simpan higienis, suhu penyimpanan, konversi
            porsi, dan faktor jejak karbon per komoditas.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <GlassButton
            variant="outline"
            onClick={() => setExportModalOpen(true)}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh CSV</span>
          </GlassButton>
          <GlassButton
            variant="primary"
            onClick={onOpenAddModal}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Bahan</span>
          </GlassButton>
        </div>
      </div>

      {/* 4 Mini Stat Cards */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Komoditas",
            value: `${formatNumberID(totalIngredientsCount)} Jenis`,
          },
          { label: "Rerata Umur Simpan", value: "5.4 Hari" },
          { label: "Potensi Hindari Emisi", value: "2.84 kg CO2eq" },
          { label: "Rasio Penyelamatan", value: "3.2 Porsi/kg" },
        ].map((card) => (
          <div
            key={card.label}
            className="theme-transition rounded-[20px] bg-bg-card p-5 border border-border-subtle/50"
          >
            <p className="text-xs font-medium text-muted">{card.label}</p>
            <p className="mt-1.5 text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Toolbar: Search + Filters */}
      <div className="theme-transition rounded-[24px] bg-bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama bahan atau SKU..."
              aria-label="Cari nama bahan atau SKU"
              className="h-11 w-full rounded-full bg-bg-inner pl-10 pr-4 text-sm text-ink placeholder:text-muted border border-border-subtle focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori komoditas"
            className="h-11 rounded-full bg-bg-inner px-4 text-sm text-ink border border-border-subtle focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
          >
            <option value="all">Semua Kategori</option>
            {INGREDIENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={tempFilter}
            onChange={(e) =>
              setTempFilter(e.target.value as "all" | StorageTemperature)
            }
            aria-label="Filter kondisi suhu"
            className="h-11 rounded-full bg-bg-inner px-4 text-sm text-ink border border-border-subtle focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
          >
            <option value="all">Semua Suhu</option>
            <option value="room">Suhu Ruang</option>
            <option value="fridge">Kulkas (4°C)</option>
            <option value="freezer">Freezer</option>
          </select>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[var(--mint-100)] px-3.5 py-2 text-[12px]">
            <span className="font-semibold text-[#14532D]">
              {selectedIds.length} komoditas dipilih
            </span>
            <div className="flex items-center gap-2">
              <GlassButton
                variant="outline"
                onClick={() => setSelectedIds([])}
                className="h-[30px] px-3 text-[11px]"
              >
                Batal Pilih
              </GlassButton>
              <GlassButton
                variant="danger"
                onClick={() => setBulkDeleteOpen(true)}
                className="h-[30px] px-3 text-[11px]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Hapus Terpilih
              </GlassButton>
            </div>
          </div>
        ) : null}

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto rounded-[20px] bg-bg-inner border border-border-subtle">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-subtle text-[11px] font-bold uppercase tracking-wider text-muted">
                <th className="py-3.5 pl-4 pr-2 w-10">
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
                </th>
                <th className="py-3.5 px-4">Komoditas</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Umur Simpan</th>
                <th className="py-3.5 px-4">Suhu</th>
                <th className="py-3.5 px-4">Porsi / kg</th>
                <th className="py-3.5 px-4">Jejak Karbon</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-sm text-muted"
                  >
                    Tidak ada komoditas yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const tempInfo = TEMP_BADGE[item.temperature];
                  const TempIcon = tempInfo.Icon;
                  return (
                    <tr
                      key={item.id}
                      className={`${
                        item.isNew ? "animate-row-highlight" : ""
                      } hover:bg-bg-card/60 transition-colors`}
                    >
                      <td className="py-3.5 pl-4 pr-2">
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
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            className="h-11 w-11 shrink-0 rounded-xl object-cover bg-bg-card border border-border-subtle"
                          />
                          <div>
                            <p className="font-semibold text-ink">{item.name}</p>
                            <p className="text-xs text-muted">{item.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pl-4 pr-2">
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
                      <td className="py-3.5 px-4">
                        <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink whitespace-nowrap">
                        {item.shelfLife}
                      </td>
                      <td className="py-3.5 pl-4 pr-2">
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
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tempInfo.className}`}
                        >
                          <TempIcon className="h-3.5 w-3.5" aria-hidden={true} />
                          {tempInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink tabular-nums">
                        {item.portionFactor} porsi
                      </td>
                      <td className="py-3.5 pl-4 pr-2">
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
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E6B43] dark:text-[#9BF5A8] tabular-nums">
                          <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                          {item.carbonFactor} kg CO2e
                        </span>
                        {item.notes ? (
                          <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-muted">
                            {item.notes}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <GlassButton
                            variant="icon"
                            onClick={() => onOpenEditModal(item)}
                            aria-label={`Edit ${item.name}`}
                            className="h-9 w-9 min-h-[38px] min-w-[38px]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </GlassButton>
                          <GlassButton
                            variant="icon"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus ${item.name}`}
                            className="h-9 w-9 min-h-[38px] min-w-[38px] text-[#D92D20] hover:bg-[#FEE4E2]/70"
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
        <div className="space-y-3 md:hidden">
          {filtered.map((item) => {
            const tempInfo = TEMP_BADGE[item.temperature];
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-bg-inner p-4 border border-border-subtle space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      className="h-12 w-12 rounded-xl object-cover border border-border-subtle"
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted">
                        {item.sku} &bull; {item.shelfLife}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <GlassButton
                      variant="icon"
                      onClick={() => onOpenEditModal(item)}
                      aria-label={`Edit ${item.name}`}
                      className="h-10 w-10 min-h-[44px] min-w-[44px]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </GlassButton>
                    <GlassButton
                      variant="icon"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus ${item.name}`}
                      className="h-10 w-10 min-h-[44px] min-w-[44px] text-[#D92D20]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </GlassButton>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 font-semibold text-[#1E6B43] dark:text-[#9BF5A8]">
                    {item.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${tempInfo.className}`}
                  >
                    {tempInfo.label}
                  </span>
                  <span className="rounded-full bg-bg-card px-2.5 py-0.5 font-medium text-ink">
                    {item.portionFactor} porsi/kg &bull; {item.carbonFactor} CO2e
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2 text-xs text-muted">
          <p>
            Menampilkan 1&ndash;{filtered.length} dari{" "}
            {formatNumberID(totalIngredientsCount)} komoditas pangan terdaftar
          </p>

          <div className="flex flex-wrap items-center gap-1.5">
            <GlassButton
              variant="outline"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-[38px] px-3 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Sebelumnya
            </GlassButton>
            {[1, 2, 3].map((page) => (
              <GlassButton
                key={page}
                variant={currentPage === page ? "primary" : "outline"}
                onClick={() => setCurrentPage(page)}
                className="min-h-[38px] min-w-[38px] px-3 text-xs"
              >
                {page}
              </GlassButton>
            ))}
            <span className="px-1">&hellip;</span>
            <GlassButton
              variant={currentPage === totalPages ? "primary" : "outline"}
              onClick={() => setCurrentPage(totalPages)}
              className="min-h-[38px] min-w-[38px] px-3 text-xs"
            >
              {totalPages}
            </GlassButton>
            <GlassButton
              variant="outline"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[38px] px-3 text-xs"
            >
              Selanjutnya
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </GlassButton>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={bulkDeleteOpen}
        onCancel={() => setBulkDeleteOpen(false)}
        onConfirm={() => {
          bulkDeleteIngredients(selectedIds);
          setSelectedIds([]);
          setBulkDeleteOpen(false);
        }}
        title={`Hapus ${selectedIds.length} Komoditas Terpilih?`}
        description="Komoditas yang dipilih akan dihapus dari daftar aktif. Anda dapat membatalkannya lewat notifikasi."
        confirmLabel="Hapus Semua"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteIngredient(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        title={`Hapus ${deleteTarget?.name ?? "Bahan"}?`}
        description="Komoditas ini akan dihapus dari daftar aktif. Anda dapat membatalkannya dalam 5 detik melalui notifikasi."
        confirmLabel="Hapus Bahan"
        variant="danger"
      />

      <GlassModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        maxWidthClass="max-w-md"
        title="Unduh Database Bahan"
        description="Ekspor daftar komoditas pangan terstandardisasi dalam format CSV."
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <GlassButton
              variant="outline"
              onClick={() => setExportModalOpen(false)}
              className="min-h-[44px] px-5 text-sm"
            >
              Batal
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={handleDownloadCsv}
              className="min-h-[44px] px-5 text-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh CSV
            </GlassButton>
          </div>
        }
      >
        <p className="text-sm text-muted">
          Total <strong className="text-ink">{filtered.length}</strong> baris
          komoditas sesuai filter aktif siap diekspor ke CSV.
        </p>
      </GlassModal>
    </div>
  );
}
