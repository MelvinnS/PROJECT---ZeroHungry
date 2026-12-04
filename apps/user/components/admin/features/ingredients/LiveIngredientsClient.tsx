"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Database,
  Download,
  FolderPlus,
  Leaf,
  Loader2,
  Pencil,
  Plus,
  Search,
  Snowflake,
  Sun,
  Thermometer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  BAHAN_TEMPERATURES,
  BAHAN_UNITS,
  MAX_INGREDIENT_PHOTO_BYTES,
  type BahanShelfLifeUnit,
  type BahanTemperature,
  type DbIngredient,
  type DbIngredientCategory,
} from "@/lib/admin/bahan-schema";

interface LiveIngredientsClientProps {
  initialIngredients: DbIngredient[];
  initialCategories: DbIngredientCategory[];
  tableMissing: boolean;
  loadError: string | null;
  openAddInitially?: boolean;
}

const TEMP_LABEL: Record<
  BahanTemperature,
  { label: string; className: string }
> = {
  room: {
    label: "Suhu Ruang",
    className: "bg-[#FFF1D6] text-[#92400E] dark:bg-[#3A2A12] dark:text-[#FCD34D]",
  },
  fridge: {
    label: "Kulkas (4°C)",
    className: "bg-[#DCEBFF] text-[#1D4ED8] dark:bg-[#1E3A5F] dark:text-[#93C5FD]",
  },
  freezer: {
    label: "Freezer",
    className: "bg-[#E8F5EC] text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]",
  },
};

function escapeCsv(v: string | number): string {
  return `"${String(v).replace(/"/g, '""')}"`;
}

export function LiveIngredientsClient({
  initialIngredients,
  initialCategories,
  tableMissing,
  loadError,
  openAddInitially = false,
}: LiveIngredientsClientProps) {
  const router = useRouter();
  const [ingredients, setIngredients] =
    useState<DbIngredient[]>(initialIngredients);
  const [categories, setCategories] =
    useState<DbIngredientCategory[]>(initialCategories);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [tempFilter, setTempFilter] = useState<"all" | BahanTemperature>("all");

  // Modal Tambah / Ubah Bahan
  const [modalOpen, setModalOpen] = useState(
    openAddInitially && !tableMissing
  );
  const [editing, setEditing] = useState<DbIngredient | null>(null);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(
    initialCategories[0]?.id ?? "cat-buah"
  );
  const [shelfLifeValue, setShelfLifeValue] = useState("7");
  const [shelfLifeUnit, setShelfLifeUnit] =
    useState<BahanShelfLifeUnit>("hari");
  const [temperature, setTemperature] = useState<BahanTemperature>("fridge");
  const [portionFactor, setPortionFactor] = useState("6");
  const [carbonFactor, setCarbonFactor] = useState("1.5");
  const [notes, setNotes] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hapus bahan
  const [deleteTarget, setDeleteTarget] = useState<DbIngredient | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Kategori kustom modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const categoryMap = useMemo(() => {
    const m = new Map<string, DbIngredientCategory>();
    for (const c of categories) m.set(c.id, c);
    return m;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((item) => {
      if (categoryFilter !== "all" && item.category_id !== categoryFilter) {
        return false;
      }
      if (tempFilter !== "all" && item.temperature !== tempFilter) {
        return false;
      }
      if (!q) return true;
      const catName = categoryMap.get(item.category_id)?.name ?? "";
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }, [ingredients, search, categoryFilter, tempFilter, categoryMap]);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setCategoryId(categories[0]?.id ?? "cat-buah");
    setShelfLifeValue("7");
    setShelfLifeUnit("hari");
    setTemperature("fridge");
    setPortionFactor("6");
    setCarbonFactor("1.5");
    setNotes("");
    setPhotoUrl(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: DbIngredient) => {
    setEditing(item);
    setName(item.name);
    setCategoryId(item.category_id);
    setShelfLifeValue(String(item.shelf_life_value));
    setShelfLifeUnit(item.shelf_life_unit);
    setTemperature(item.temperature);
    setPortionFactor(String(item.portion_factor));
    setCarbonFactor(String(item.carbon_factor));
    setNotes(item.notes);
    setPhotoUrl(item.photo_url);
    setFormError(null);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_INGREDIENT_PHOTO_BYTES) {
      setFormError("Ukuran foto maksimal 1 MB.");
      return;
    }

    setUploadingPhoto(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/bahan/foto", {
        method: "POST",
        body: fd,
        credentials: "same-origin",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setFormError(json?.error || "Gagal mengunggah foto.");
        return;
      }
      setPhotoUrl(json.photoUrl);
    } catch {
      setFormError("Terjadi gangguan jaringan saat mengunggah foto.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploadingPhoto) return;

    setSaving(true);
    setFormError(null);

    const payload = {
      ...(editing ? { id: editing.id } : {}),
      name: name.trim(),
      category_id: categoryId,
      shelf_life_value: Number(shelfLifeValue),
      shelf_life_unit: shelfLifeUnit,
      temperature,
      portion_factor: Number(portionFactor),
      carbon_factor: Number(carbonFactor),
      notes: notes.trim(),
      photo_url: photoUrl,
    };

    try {
      const res = await fetch("/api/admin/bahan", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setFormError(json?.error || "Gagal menyimpan data bahan.");
        setSaving(false);
        return;
      }

      const saved = json.data as DbIngredient;
      if (editing) {
        setIngredients((prev) =>
          prev.map((x) => (x.id === saved.id ? saved : x))
        );
        setToastMsg({ type: "ok", text: `Bahan "${saved.name}" diperbarui.` });
      } else {
        setIngredients((prev) => [saved, ...prev]);
        setToastMsg({ type: "ok", text: `Bahan "${saved.name}" ditambahkan.` });
      }
      setModalOpen(false);
      router.refresh();
    } catch {
      setFormError("Terjadi gangguan jaringan.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/bahan?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE", credentials: "same-origin" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setToastMsg({
          type: "err",
          text: json?.error || "Gagal menghapus bahan.",
        });
        setDeleting(false);
        return;
      }
      setIngredients((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      setToastMsg({
        type: "ok",
        text: `Bahan "${deleteTarget.name}" dihapus.`,
      });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      setToastMsg({ type: "err", text: "Gagal menghapus bahan." });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catSaving) return;
    setCatSaving(true);
    setCatError(null);
    try {
      const res = await fetch("/api/admin/bahan/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setCatError(json?.error || "Gagal menambahkan kategori.");
        setCatSaving(false);
        return;
      }
      const created = json.data as DbIngredientCategory;
      setCategories((prev) => [...prev, created]);
      setNewCatName("");
      setToastMsg({
        type: "ok",
        text: `Kategori "${created.name}" ditambahkan.`,
      });
    } catch {
      setCatError("Terjadi gangguan jaringan.");
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: DbIngredientCategory) => {
    try {
      const res = await fetch(
        `/api/admin/bahan/categories?id=${encodeURIComponent(cat.id)}`,
        { method: "DELETE", credentials: "same-origin" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setCatError(json?.error || "Gagal menghapus kategori.");
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setToastMsg({ type: "ok", text: `Kategori "${cat.name}" dihapus.` });
    } catch {
      setCatError("Gagal menghapus kategori.");
    }
  };

  const handleExportCsv = () => {
    const header = [
      "SKU",
      "Nama Bahan",
      "Kategori",
      "Umur Simpan",
      "Suhu",
      "Porsi/kg",
      "Jejak Karbon",
      "Catatan",
    ];
    const rows = filtered.map((item) => [
      item.sku,
      item.name,
      categoryMap.get(item.category_id)?.name ?? item.category_id,
      `${item.shelf_life_value} ${item.shelf_life_unit}`,
      TEMP_LABEL[item.temperature].label,
      item.portion_factor,
      item.carbon_factor,
      item.notes,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map(escapeCsv).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "database-bahan-sirkula.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (tableMissing) {
    return (
      <div className="w-full max-w-2xl mx-auto py-10">
        <div className="rounded-[26px] border border-[#B45309]/40 bg-[var(--bg-card)] p-8 text-center space-y-3 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1D6] text-[#B45309]">
            <Database className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-[var(--text)]">
            Tabel belum tersedia
          </h1>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            Tabel <code>public.ingredient_categories</code> dan{" "}
            <code>public.ingredients</code> belum terpasang di Supabase. Jalankan
            migrasi <code>supabase/004_fondasi_admin.sql</code> lalu{" "}
            <code>supabase/005_bahan.sql</code> untuk mengaktifkan modul ini.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex h-[24px] items-center gap-1.5 rounded-full bg-[#E8F5EC] px-2.5 text-[11px] font-semibold text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]">
            <Leaf className="h-3 w-3" aria-hidden="true" />
            Data Langsung Supabase · {ingredients.length} Bahan
          </span>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[var(--text)] tracking-tight">
            Database Bahan Pangan
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
            Kelola katalog komoditas pangan, kategori, umur simpan, dan jejak karbon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCatError(null);
              setCatModalOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[#133E2B] transition-colors"
          >
            <FolderPlus className="h-4 w-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
            <span>Kategori ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[#133E2B] transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
            <span>Ekspor CSV</span>
          </button>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#133E2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B6B3A] transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Bahan</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#B45309]/40 bg-[var(--bg-card)] px-4 py-3 text-sm font-semibold text-[var(--text)] flex items-center gap-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B45309]" />
          <span>{loadError}</span>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 ${
            toastMsg.type === "ok"
              ? "bg-[#E8F5EC] border-[#133E2B]/25 text-[#133E2B]"
              : "bg-[#FEF2F2] border-[#B42318]/25 text-[#B42318]"
          }`}
        >
          <span>{toastMsg.text}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            aria-label="Tutup notifikasi"
            className="p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, SKU, atau kategori…"
            aria-label="Cari bahan pangan"
            className="w-full min-h-[40px] pl-10 pr-4 py-2 rounded-full bg-[var(--bg-card)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[#133E2B]/25"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter kategori bahan"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter suhu penyimpanan"
            value={tempFilter}
            onChange={(e) =>
              setTempFilter(e.target.value as "all" | BahanTemperature)
            }
            className="min-h-[40px] rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-[var(--text)]"
          >
            <option value="all">Semua Suhu</option>
            {BAHAN_TEMPERATURES.map((t) => (
              <option key={t} value={t}>
                {TEMP_LABEL[t].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty state / Tabel */}
      {filtered.length === 0 ? (
        <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border)] p-10 text-center space-y-3 shadow-sm">
          <Leaf className="w-8 h-8 text-[#133E2B] mx-auto" aria-hidden="true" />
          <p className="font-bold text-base text-[var(--text)]">
            {ingredients.length === 0
              ? "Belum ada data bahan pangan."
              : "Tidak ada bahan yang cocok dengan filter."}
          </p>
          {ingredients.length === 0 && (
            <p className="text-xs text-[var(--muted)]">
              Klik tombol &ldquo;Tambah Bahan&rdquo; untuk mulai mengisi katalog bahan pangan.
            </p>
          )}
        </div>
      ) : (
        <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                <th className="py-3 px-4">Komoditas</th>
                <th className="py-3 px-3">Kategori</th>
                <th className="py-3 px-3">Umur Simpan</th>
                <th className="py-3 px-3">Suhu</th>
                <th className="py-3 px-3">Porsi/kg</th>
                <th className="py-3 px-3">Karbon</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-sm">
              {filtered.map((item) => {
                const cat = categoryMap.get(item.category_id);
                const tempMeta = TEMP_LABEL[item.temperature];
                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-soft)]/60">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {item.photo_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.photo_url}
                            alt={item.name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[var(--border)]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center shrink-0">
                            <Leaf className="w-4 h-4" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-[var(--text)] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[var(--muted)] font-mono">
                            {item.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-[var(--text)]">
                      {cat?.name ?? item.category_id}
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text)]">
                      {item.shelf_life_value} {item.shelf_life_unit}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${tempMeta.className}`}
                      >
                        {item.temperature === "room" ? (
                          <Sun className="w-3 h-3" />
                        ) : item.temperature === "fridge" ? (
                          <Thermometer className="w-3 h-3" />
                        ) : (
                          <Snowflake className="w-3 h-3" />
                        )}
                        {tempMeta.label}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs tabular-nums text-[var(--text)]">
                      {item.portion_factor} porsi
                    </td>
                    <td className="py-3 px-3 text-xs tabular-nums text-[var(--muted)]">
                      {item.carbon_factor} kg CO2e
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Ubah ${item.name}`}
                          className="p-2 rounded-lg border border-[var(--border)] hover:border-[#133E2B] text-[var(--text)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.name}`}
                          className="p-2 rounded-lg border border-[var(--border)] hover:border-[#B42318] text-[#B42318]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Tambah / Ubah Bahan */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bahan-modal-title"
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border)] max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="bahan-modal-title"
                className="text-lg font-extrabold text-[var(--text)]"
              >
                {editing ? `Ubah Bahan (${editing.sku})` : "Tambah Bahan Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup modal"
                className="p-1.5 rounded-full hover:bg-[var(--bg-soft)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[var(--text)] mb-1">
                  Nama Bahan *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Pisang Kepok Matang"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3.5 py-2 text-sm text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text)] mb-1">
                  Kategori *
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--text)]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] mb-1">
                    Umur Simpan *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    required
                    value={shelfLifeValue}
                    onChange={(e) => setShelfLifeValue(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] mb-1">
                    Satuan *
                  </label>
                  <select
                    value={shelfLifeUnit}
                    onChange={(e) =>
                      setShelfLifeUnit(e.target.value as BahanShelfLifeUnit)
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--text)]"
                  >
                    {BAHAN_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] mb-1">
                    Suhu *
                  </label>
                  <select
                    value={temperature}
                    onChange={(e) =>
                      setTemperature(e.target.value as BahanTemperature)
                    }
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 py-2 text-xs text-[var(--text)]"
                  >
                    {BAHAN_TEMPERATURES.map((t) => (
                      <option key={t} value={t}>
                        {TEMP_LABEL[t].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] mb-1">
                    Porsi / kg *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    required
                    value={portionFactor}
                    onChange={(e) => setPortionFactor(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--text)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] mb-1">
                    CO2e / kg *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    required
                    value={carbonFactor}
                    onChange={(e) => setCarbonFactor(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-sm text-[var(--text)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text)] mb-1">
                  Foto Bahan (JPG/PNG/WebP, maks 1 MB)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3.5 py-2 text-xs font-bold cursor-pointer hover:border-[#133E2B]">
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {uploadingPhoto ? "Mengunggah…" : "Pilih Foto"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrl(null)}
                      className="text-xs font-semibold text-[#B42318]"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text)] mb-1">
                  Catatan SOP Penyimpanan
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tips penanganan agar tidak cepat busuk..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] p-3 text-sm text-[var(--text)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 rounded-full border border-[var(--border)] text-xs font-bold text-[var(--text)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="min-h-[40px] px-5 rounded-full bg-[#133E2B] text-white text-xs font-bold hover:bg-[#1B6B3A] disabled:opacity-50"
                >
                  {saving ? "Menyimpan…" : editing ? "Simpan Perubahan" : "Simpan Bahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Bahan */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border)] max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-[var(--text)]">
              Hapus Bahan Pangan?
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Bahan <strong>{deleteTarget.name}</strong> ({deleteTarget.sku}) akan
              dihapus permanen dari basis data.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] px-4 rounded-full border border-[var(--border)] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[40px] px-5 rounded-full bg-[#B42318] text-white text-xs font-bold disabled:opacity-50"
              >
                {deleting ? "Menghapus…" : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Kelola Kategori */}
      {catModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[125] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border)] max-w-md w-full p-6 shadow-2xl max-h-[85vh] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--text)]">
                Kategori Bahan ({categories.length})
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                aria-label="Tutup modal kategori"
                className="p-1.5 rounded-full hover:bg-[var(--bg-soft)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="flex gap-2">
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nama kategori baru…"
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2 text-xs text-[var(--text)]"
              />
              <button
                type="submit"
                disabled={catSaving}
                className="px-4 rounded-xl bg-[#133E2B] text-white text-xs font-bold disabled:opacity-50"
              >
                {catSaving ? "…" : "Tambah"}
              </button>
            </form>

            {catError && (
              <p className="text-xs font-semibold text-[#B42318]">{catError}</p>
            )}

            <div className="overflow-y-auto divide-y divide-[var(--border)] pr-1">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-semibold text-[var(--text)]">
                    {c.name}
                  </span>
                  {c.is_default ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--bg-soft)] text-[var(--muted)]">
                      Bawaan
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c)}
                      className="text-[11px] font-bold text-[#B42318] hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
