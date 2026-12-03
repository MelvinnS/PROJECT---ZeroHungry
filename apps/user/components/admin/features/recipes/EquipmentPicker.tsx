"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Search, X } from "lucide-react";
import {
  KITCHEN_ICON_OPTIONS,
  KitchenIcon,
  matchKitchenIconId,
  type KitchenIconId,
} from "@/components/admin/icons/kitchen";
import {
  DEFAULT_KITCHEN_EQUIPMENT,
  EQUIPMENT_CATEGORIES,
  equipmentAdapter,
  validateNewEquipment,
  type EquipmentCategory,
  type KitchenEquipmentItem,
} from "@/lib/admin/kitchen-equipment";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface EquipmentPickerProps {
  selectedNames: string[];
  onChange: (nextNames: string[]) => void;
}

export function EquipmentPicker({
  selectedNames,
  onChange,
}: EquipmentPickerProps) {
  const { showToast } = useToast();
  const [catalog, setCatalog] = useState<KitchenEquipmentItem[]>(
    DEFAULT_KITCHEN_EQUIPMENT
  );
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [miniFormOpen, setMiniFormOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<EquipmentCategory>("Persiapan");
  const [newIconId, setNewIconId] = useState<KitchenIconId>("umum");
  const [iconQuery, setIconQuery] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    equipmentAdapter.list().then((items) => {
      if (active && items.length > 0) setCatalog(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
        setMiniFormOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [popoverOpen]);

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [catalog, query]);

  const hasExactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return catalog.some((item) => item.name.toLowerCase() === q);
  }, [catalog, query]);

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    if (!q) return KITCHEN_ICON_OPTIONS;
    return KITCHEN_ICON_OPTIONS.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.keywords.some((kw) => kw.includes(q))
    );
  }, [iconQuery]);

  const toggleSelect = (name: string) => {
    if (selectedNames.includes(name)) {
      onChange(selectedNames.filter((n) => n !== name));
    } else {
      onChange([...selectedNames, name]);
    }
  };

  const moveChip = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selectedNames.length) return;
    const copy = [...selectedNames];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const openCreateMiniForm = (prefill: string) => {
    const clean = prefill.trim();
    setNewName(clean);
    setNewIconId(matchKitchenIconId(clean));
    setNewCategory("Persiapan");
    setIconQuery("");
    setFormError(null);
    setMiniFormOpen(true);
  };

  const handleSaveNewEquipment = async () => {
    const res = validateNewEquipment(newName, catalog);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    const created: KitchenEquipmentItem = {
      id: `eq-custom-${Date.now()}`,
      name: res.cleanName,
      category: newCategory,
      iconId: newIconId,
      isCustom: true,
    };
    const nextCatalog = [...catalog, created];
    setCatalog(nextCatalog);
    await equipmentAdapter.save(nextCatalog);
    if (!selectedNames.includes(created.name)) {
      onChange([...selectedNames, created.name]);
    }
    setMiniFormOpen(false);
    setQuery("");
    setPopoverOpen(false);
    showToast({
      message: `Peralatan "${created.name}" ditambahkan ke daftar.`,
      tone: "success",
    });
  };

  const selectedItems = selectedNames.map((name) => {
    const found = catalog.find(
      (c) => c.name.toLowerCase() === name.toLowerCase()
    );
    return (
      found ?? {
        id: name,
        name,
        category: "Persiapan" as EquipmentCategory,
        iconId: matchKitchenIconId(name),
      }
    );
  });

  return (
    <div ref={boxRef} className="space-y-3 relative">
      {/* Selected Chips grouped / ordered */}
      {selectedItems.length === 0 ? (
        <p className="text-[12px] text-muted">
          Belum ada peralatan dipilih. Klik tombol di bawah untuk memilih atau menambah peralatan baru.
        </p>
      ) : (
        <div className="space-y-2">
          {EQUIPMENT_CATEGORIES.map((cat) => {
            const catItems = selectedItems
              .map((item, idx) => ({ item, idx }))
              .filter(({ item }) => item.category === cat);
            if (catItems.length === 0) return null;
            return (
              <div key={cat} className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  {cat}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {catItems.map(({ item, idx }) => (
                    <span
                      key={item.name}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mint-100)] border border-[#1E6B43]/25 pl-2.5 pr-1.5 py-1 text-[12px] font-medium text-[#1E6B43]"
                    >
                      <KitchenIcon id={item.iconId} className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.name}</span>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveChip(idx, -1)}
                        aria-label={`Geser ${item.name} ke kiri`}
                        className="rounded-full p-0.5 hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedItems.length - 1}
                        onClick={() => moveChip(idx, 1)}
                        aria-label={`Geser ${item.name} ke kanan`}
                        className="rounded-full p-0.5 hover:bg-black/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.name)}
                        aria-label={`Hapus ${item.name}`}
                        className="rounded-full p-0.5 hover:bg-[#FEE4E2] hover:text-[#D92D20] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* + Tambahkan Peralatan Button */}
      <div>
        <GlassButton
          type="button"
          variant="outline"
          onClick={() => {
            setPopoverOpen((v) => !v);
            setMiniFormOpen(false);
          }}
          className="h-[34px] px-3.5 text-[12px] text-[#1E6B43]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambahkan Peralatan</span>
        </GlassButton>
      </div>

      {/* Search & Create Popover */}
      {popoverOpen ? (
        <div className="rounded-[16px] bg-[rgba(255,255,255,0.98)] dark:bg-[rgba(27,36,32,0.98)] border border-[var(--border)] p-3.5 shadow-[0_14px_34px_rgba(16,24,20,0.16)] space-y-3">
          {!miniFormOpen ? (
            <>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari peralatan (mis. spatula, wajan, kukusan)..."
                  aria-label="Cari peralatan masak"
                  className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[12.5px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
                />
              </div>

              {!hasExactMatch && query.trim().length >= 2 ? (
                <button
                  type="button"
                  onClick={() => openCreateMiniForm(query)}
                  className="flex w-full items-center gap-2 rounded-[10px] bg-[var(--mint-50)] border border-[#1E6B43]/30 px-3 py-2 text-left text-[12.5px] font-semibold text-[#1E6B43] hover:bg-[var(--mint-100)] cursor-pointer"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Buat peralatan baru &ldquo;{query.trim()}&rdquo;</span>
                </button>
              ) : null}

              <div className="admin-thin-scroll max-h-[240px] overflow-y-auto space-y-3 pr-1">
                {EQUIPMENT_CATEGORIES.map((cat) => {
                  const items = filteredCatalog.filter((i) => i.category === cat);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat} className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                        {cat}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item) => {
                          const active = selectedNames.includes(item.name);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleSelect(item.name)}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1E6B43] border-[#1E6B43] text-white font-semibold"
                                  : "bg-[var(--bg-soft)] border-[var(--border)] text-ink hover:border-[#1E6B43]"
                              }`}
                            >
                              <KitchenIcon id={item.iconId} className="h-3.5 w-3.5" />
                              <span>{item.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-ink">
                  Buat Peralatan Baru
                </p>
                <button
                  type="button"
                  onClick={() => setMiniFormOpen(false)}
                  aria-label="Kembali ke pencarian peralatan"
                  className="text-[12px] text-muted hover:text-ink cursor-pointer"
                >
                  Kembali
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-muted mb-1">
                    Nama Peralatan
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewName(val);
                      setNewIconId(matchKitchenIconId(val));
                      setFormError(null);
                    }}
                    placeholder="Contoh: Spatula Silikon"
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[12.5px] text-ink"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted mb-1">
                    Kategori
                  </label>
                  <GlassSelect
                    value={newCategory}
                    onChange={(v) => setNewCategory(v as EquipmentCategory)}
                    options={EQUIPMENT_CATEGORIES.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                    ariaLabel="Kategori peralatan baru"
                    className="h-[36px] w-full"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-muted">
                    Pilih Ikon (Otomatis &amp; Manual)
                  </label>
                  <input
                    type="search"
                    value={iconQuery}
                    onChange={(e) => setIconQuery(e.target.value)}
                    placeholder="Cari ikon..."
                    aria-label="Cari ikon peralatan"
                    className="h-[28px] w-36 rounded-[8px] bg-[var(--bg-soft)] border border-[var(--border)] px-2 text-[11px] text-ink"
                  />
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-[120px] overflow-y-auto admin-thin-scroll p-1">
                  {filteredIcons.map((ico) => {
                    const picked = newIconId === ico.id;
                    return (
                      <button
                        key={ico.id}
                        type="button"
                        onClick={() => setNewIconId(ico.id)}
                        title={ico.label}
                        aria-label={ico.label}
                        className={`flex flex-col items-center justify-center rounded-[8px] border p-1.5 cursor-pointer ${
                          picked
                            ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#1E6B43]"
                            : "border-[var(--border)] bg-[var(--bg-soft)] text-ink hover:border-[#1E6B43]/50"
                        }`}
                      >
                        <KitchenIcon id={ico.id} className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError ? (
                <p className="text-[11px] font-medium text-[#D92D20]">
                  {formError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2">
                <GlassButton
                  type="button"
                  variant="outline"
                  onClick={() => setMiniFormOpen(false)}
                  className="h-[32px] px-3 text-[12px]"
                >
                  Batal
                </GlassButton>
                <GlassButton
                  type="button"
                  variant="primary"
                  onClick={handleSaveNewEquipment}
                  className="h-[32px] px-3 text-[12px]"
                >
                  Simpan Peralatan
                </GlassButton>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
