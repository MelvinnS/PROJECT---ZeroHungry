"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Leaf,
  Loader2,
  Snowflake,
  Sun,
  Thermometer,
  Upload,
  Utensils,
} from "lucide-react";
import {
  DEFAULT_BANANA_THUMBNAIL,
  type IngredientItem,
  type StorageTemperature,
} from "@/lib/admin/dashboard-data";
import {
  DEFAULT_INGREDIENT_CATEGORIES,
  formatShelfLifeId,
  ingredientCategoriesAdapter,
  normalizeLegacyCategory,
  parseShelfLife,
  type IngredientCategoryItem,
  type ShelfLifeUnit,
} from "@/lib/admin/data/ingredient-categories";
import {
  CATEGORY_ICON_MAP,
  CategoryCombobox,
} from "@/components/admin/features/ingredients/CategoryCombobox";
import {
  MAX_SOP_NOTES_LENGTH,
  MIN_PHOTO_DIMENSION,
  validateImageFileMetadata,
  validateIngredientForm,
  type IngredientFieldErrors,
  type IngredientFormValues,
} from "@/lib/admin/ingredient-validation";
import { useAdminStore } from "@/lib/admin/admin-store";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";

interface IngredientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: IngredientItem | null;
}

const TEMP_OPTIONS: {
  id: StorageTemperature;
  label: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}[] = [
  { id: "room", label: "Suhu Ruang", Icon: Sun },
  { id: "fridge", label: "Kulkas (4°C)", Icon: Thermometer },
  { id: "freezer", label: "Freezer", Icon: Snowflake },
];

function buildInitialValues(item?: IngredientItem | null): IngredientFormValues {
  if (item) {
    return {
      name: item.name,
      category: normalizeLegacyCategory(item.category),
      shelfLife: item.shelfLife,
      temperature: item.temperature,
      portionFactor: String(item.portionFactor),
      carbonFactor: String(item.carbonFactor),
      notes: item.notes,
      photoUrl: item.photoUrl,
    };
  }
  return {
    name: "",
    category: "Buah Segar",
    shelfLife: "4 Hari",
    temperature: "fridge",
    portionFactor: "",
    carbonFactor: "",
    notes: "",
    photoUrl: "",
  };
}

export function IngredientFormModal({
  isOpen,
  onClose,
  editingItem = null,
}: IngredientFormModalProps) {
  const { addIngredient, updateIngredient } = useAdminStore();
  const [values, setValues] = useState<IngredientFormValues>(() =>
    buildInitialValues(editingItem)
  );
  const [initialSnapshot, setInitialSnapshot] = useState<string>("");
  const [errors, setErrors] = useState<IngredientFieldErrors>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [categories, setCategories] = useState<IngredientCategoryItem[]>(
    DEFAULT_INGREDIENT_CATEGORIES
  );
  const parsedInitShelf = parseShelfLife(values.shelfLife);
  const [shelfAmount, setShelfAmount] = useState(parsedInitShelf.amount || "4");
  const [shelfUnit, setShelfUnit] = useState<ShelfLifeUnit>(parsedInitShelf.unit);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    ingredientCategoriesAdapter.list().then((list) => {
      if (active && list.length > 0) setCategories(list);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const shelfLifeRef = useRef<HTMLInputElement>(null);
  const portionRef = useRef<HTMLInputElement>(null);
  const carbonRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const isEditMode = Boolean(editingItem);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      const init = buildInitialValues(editingItem);
      const parsed = parseShelfLife(init.shelfLife);
      setValues(init);
      setShelfAmount(parsed.amount || "4");
      setShelfUnit(parsed.unit);
      setInitialSnapshot(JSON.stringify(init));
      setErrors({});
      setPhotoError(null);
      setIsSubmitting(false);
      setDiscardConfirmOpen(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, editingItem]);

  const isDirty =
    initialSnapshot !== "" && JSON.stringify(values) !== initialSnapshot;

  const handleRequestClose = () => {
    if (isSubmitting) return;
    if (isDirty) {
      setDiscardConfirmOpen(true);
    } else {
      onClose();
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);

    const metaError = validateImageFileMetadata(file);
    if (metaError) {
      setPhotoError(metaError);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const img = new window.Image();
      img.onload = () => {
        if (
          img.naturalWidth < MIN_PHOTO_DIMENSION ||
          img.naturalHeight < MIN_PHOTO_DIMENSION
        ) {
          setPhotoError(
            `Resolusi foto minimal ${MIN_PHOTO_DIMENSION}×${MIN_PHOTO_DIMENSION} px.`
          );
          return;
        }
        setValues((prev) => ({ ...prev, photoUrl: dataUrl }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateIngredientForm(values);
    setErrors(validationErrors);

    const keys = Object.keys(validationErrors) as (keyof IngredientFormValues)[];
    if (keys.length > 0) {
      setShakeKey((k) => k + 1);
      const firstKey = keys[0];
      const refMap: Partial<
        Record<keyof IngredientFormValues, HTMLElement | null>
      > = {
        name: nameRef.current,
        shelfLife: shelfLifeRef.current,
        portionFactor: portionRef.current,
        carbonFactor: carbonRef.current,
        notes: notesRef.current,
      };
      const targetEl = refMap[firstKey];
      targetEl?.focus();
      targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const payload = {
        name: values.name.trim(),
        category: values.category,
        shelfLife: values.shelfLife.trim(),
        temperature: values.temperature,
        portionFactor: Number(values.portionFactor),
        carbonFactor: Number(values.carbonFactor),
        notes: values.notes.trim(),
        photoUrl: values.photoUrl,
      };

      if (editingItem) {
        updateIngredient(editingItem.id, payload);
      } else {
        addIngredient(payload);
      }

      setIsSubmitting(false);
      onClose();
    }, 800);
  };

  return (
    <>
      <GlassModal
        isOpen={isOpen}
        onClose={handleRequestClose}
        maxWidthClass="max-w-[500px]"
        showTitleDot
        title={
          isEditMode ? "Ubah Bahan Pangan" : "Tambah Bahan Pangan Baru"
        }
        description="Masukkan data komoditas pangan untuk standardisasi takaran resep dan audit emisi karbon dapur komunitas."
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={handleRequestClose}
              disabled={isSubmitting}
              className="h-[40px] sm:h-[36px] w-full sm:w-auto px-4 text-[13px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              type="submit"
              form="ingredient-form"
              variant="primary"
              disabled={isSubmitting}
              className="h-[40px] sm:h-[36px] w-full sm:w-auto px-4 text-[13px]"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isSubmitting
                  ? "Menyimpan..."
                  : isEditMode
                  ? "Simpan Perubahan"
                  : "Simpan Bahan"}
              </span>
            </GlassButton>
          </div>
        }
      >
        <form
          id="ingredient-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {/* Photo Upload Box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            className={`rounded-[12px] bg-bg-input border p-3 transition-all ${
              isDragging
                ? "ring-2 ring-[#1E6B43] border-[#1E6B43] bg-[#E6F4EA]/50"
                : "border-[var(--border)]"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {values.photoUrl && values.photoUrl !== DEFAULT_BANANA_THUMBNAIL ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={values.photoUrl}
                    alt="Pratinjau foto komoditas"
                    className="h-14 w-14 shrink-0 rounded-xl object-cover bg-bg-inner border border-[var(--border)]"
                  />
                ) : (
                  (() => {
                    const activeCat = categories.find(
                      (c) => c.name === normalizeLegacyCategory(values.category)
                    );
                    const CatIcon = activeCat
                      ? CATEGORY_ICON_MAP[activeCat.icon] ?? Leaf
                      : Leaf;
                    const color = activeCat?.color ?? "#1E6B43";
                    return (
                      <div
                        className="h-14 w-14 shrink-0 rounded-xl flex items-center justify-center border"
                        style={{
                          backgroundColor: `${color}18`,
                          borderColor: `${color}40`,
                          color,
                        }}
                        aria-label={`Ikon kategori ${values.category}`}
                      >
                        <CatIcon className="h-6 w-6" aria-hidden="true" />
                      </div>
                    );
                  })()
                )}
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">
                    Foto Komoditas (Opsional)
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted leading-snug line-clamp-2">
                    Jika kosong, otomatis memakai ikon kategori. JPG/PNG maks. 2MB (min. 400&times;400 px).
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                className="sr-only"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />

              <GlassButton
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-[34px] shrink-0 px-3 text-[12px] text-[#1E6B43] whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ganti Foto</span>
              </GlassButton>
            </div>

            {photoError ? (
              <p role="alert" className="mt-2 text-xs font-medium text-[#D92D20]">
                {photoError}
              </p>
            ) : null}
          </div>

          {/* Grid 2 Kolom: Nama Bahan + Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div
              key={`name-${errors.name ? shakeKey : 0}`}
              className={errors.name ? "animate-field-shake" : ""}
            >
              <label
                htmlFor="ing-name"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Nama Bahan Pangan
              </label>
              <input
                ref={nameRef}
                id="ing-name"
                type="text"
                value={values.name}
                onChange={(e) => {
                  setValues((v) => ({ ...v, name: e.target.value }));
                  if (errors.name) setErrors((er) => ({ ...er, name: undefined }));
                }}
                onFocus={(e) =>
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                  })
                }
                placeholder="Contoh: Pisang Cavendish"
                aria-invalid={Boolean(errors.name)}
                className={`h-[36px] w-full rounded-[10px] bg-bg-input px-3 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 ${
                  errors.name
                    ? "ring-2 ring-[#D92D20]"
                    : "focus:ring-[#1E6B43]"
                }`}
              />
              {errors.name ? (
                <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="min-w-0">
              <label className="block text-[12px] font-medium text-ink mb-1">
                Kategori Komoditas
              </label>
              <CategoryCombobox
                value={values.category}
                categories={categories}
                onChange={(val) => setValues((v) => ({ ...v, category: val }))}
                onCreateCategory={(created) => {
                  const next = [...categories, created];
                  setCategories(next);
                  void ingredientCategoriesAdapter.save(next);
                }}
                ariaLabel="Kategori Komoditas"
              />
            </div>
          </div>

          {/* Grid 2 Kolom: Umur Simpan (Angka + Satuan) + Rekomendasi Kondisi Suhu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div
              key={`shelf-${errors.shelfLife ? shakeKey : 0}`}
              className={errors.shelfLife ? "animate-field-shake" : ""}
            >
              <label
                htmlFor="ing-shelf-life"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Umur Simpan Higienis (SOP)
              </label>
              <div className="flex gap-1.5">
                <input
                  ref={shelfLifeRef}
                  id="ing-shelf-life"
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={shelfAmount}
                  onChange={(e) => {
                    const amt = e.target.value;
                    setShelfAmount(amt);
                    setValues((v) => ({
                      ...v,
                      shelfLife: amt ? formatShelfLifeId(amt, shelfUnit) : "",
                    }));
                    if (errors.shelfLife)
                      setErrors((er) => ({ ...er, shelfLife: undefined }));
                  }}
                  placeholder="4"
                  aria-invalid={Boolean(errors.shelfLife)}
                  className={`h-[36px] w-24 rounded-[10px] bg-bg-input px-3 text-[13px] text-ink tabular-nums placeholder:text-muted focus:outline-none focus:ring-2 ${
                    errors.shelfLife
                      ? "ring-2 ring-[#D92D20]"
                      : "focus:ring-[#1E6B43]"
                  }`}
                />
                <select
                  aria-label="Satuan umur simpan"
                  value={shelfUnit}
                  onChange={(e) => {
                    const nextUnit = e.target.value as ShelfLifeUnit;
                    setShelfUnit(nextUnit);
                    setValues((v) => ({
                      ...v,
                      shelfLife: shelfAmount
                        ? formatShelfLifeId(shelfAmount, nextUnit)
                        : "",
                    }));
                  }}
                  className="h-[36px] flex-1 rounded-[10px] border border-[var(--border)] bg-bg-input px-2.5 text-[13px] text-ink"
                >
                  <option value="hari">Hari</option>
                  <option value="minggu">Minggu</option>
                  <option value="bulan">Bulan</option>
                </select>
              </div>
              {errors.shelfLife ? (
                <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                  {errors.shelfLife}
                </p>
              ) : null}
            </div>

            <div className="min-w-0">
              <span className="block text-[12px] font-medium text-ink mb-1">
                Rekomendasi Kondisi Suhu
              </span>
              <div
                role="radiogroup"
                aria-label="Rekomendasi kondisi suhu"
                className="grid grid-cols-3 gap-1.5"
              >
                {TEMP_OPTIONS.map(({ id, label, Icon }) => {
                  const active = values.temperature === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        setValues((v) => ({ ...v, temperature: id }))
                      }
                      className={`glass-interactive flex h-[52px] min-w-0 flex-col items-center justify-center gap-1 rounded-[10px] px-1.5 text-[11px] font-semibold cursor-pointer transition-all duration-150 focus-visible:outline-offset-[-2px] ${
                        active
                          ? "border-2 border-[#1E6B43] bg-[#E6F4EA] text-[#1E6B43]"
                          : "border border-[var(--border)] bg-bg-input text-muted hover:text-ink"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                          active ? "scale-110 text-[#1E6B43]" : ""
                        }`}
                        aria-hidden={true}
                      />
                      <span className="whitespace-nowrap leading-none">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Grid 2 Kolom: Faktor Konversi Porsi + Faktor Jejak Karbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div
              key={`portion-${errors.portionFactor ? shakeKey : 0}`}
              className={errors.portionFactor ? "animate-field-shake" : ""}
            >
              <label
                htmlFor="ing-portion"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Faktor Konversi Porsi
              </label>
              <div className="relative">
                <input
                  ref={portionRef}
                  id="ing-portion"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={values.portionFactor}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, portionFactor: e.target.value }));
                    if (errors.portionFactor)
                      setErrors((er) => ({ ...er, portionFactor: undefined }));
                  }}
                  placeholder="Contoh: 3.5"
                  aria-invalid={Boolean(errors.portionFactor)}
                  className={`h-[36px] w-full min-w-0 rounded-[10px] bg-bg-input pl-3 pr-10 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 ${
                    errors.portionFactor
                      ? "ring-2 ring-[#D92D20]"
                      : "focus:ring-[#1E6B43]"
                  }`}
                />
                <Utensils
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                  aria-hidden="true"
                />
              </div>
              {errors.portionFactor ? (
                <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                  {errors.portionFactor}
                </p>
              ) : null}
            </div>

            <div
              key={`carbon-${errors.carbonFactor ? shakeKey : 0}`}
              className={errors.carbonFactor ? "animate-field-shake" : ""}
            >
              <label
                htmlFor="ing-carbon"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Faktor Jejak Karbon (CO2e)
              </label>
              <div className="relative">
                <input
                  ref={carbonRef}
                  id="ing-carbon"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={values.carbonFactor}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, carbonFactor: e.target.value }));
                    if (errors.carbonFactor)
                      setErrors((er) => ({ ...er, carbonFactor: undefined }));
                  }}
                  placeholder="Contoh: 0.86"
                  aria-invalid={Boolean(errors.carbonFactor)}
                  className={`h-[36px] w-full min-w-0 rounded-[10px] bg-bg-input pl-3 pr-10 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 ${
                    errors.carbonFactor
                      ? "ring-2 ring-[#D92D20]"
                      : "focus:ring-[#1E6B43]"
                  }`}
                />
                <Leaf
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1E6B43]"
                  aria-hidden="true"
                />
              </div>
              {errors.carbonFactor ? (
                <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                  {errors.carbonFactor}
                </p>
              ) : null}
            </div>
          </div>

          {/* Textarea Catatan SOP */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="ing-notes"
                className="block text-[12px] font-medium text-ink"
              >
                Catatan SOP Penanganan &amp; Uji Kelayakan Sensorik
              </label>
              <span className="text-[11px] font-medium text-muted tabular-nums">
                {values.notes.length}/{MAX_SOP_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              ref={notesRef}
              id="ing-notes"
              rows={3}
              maxLength={MAX_SOP_NOTES_LENGTH}
              value={values.notes}
              onChange={(e) =>
                setValues((v) => ({ ...v, notes: e.target.value }))
              }
              placeholder="Tuliskan panduan inspeksi aroma, tekstur, warna, dan tata cara penyimpanan..."
              className="min-h-[96px] max-h-[240px] w-full resize-y rounded-[10px] bg-bg-input p-3 text-[13px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#1E6B43]"
            />
          </div>
        </form>
      </GlassModal>

      <ConfirmDialog
        isOpen={discardConfirmOpen}
        onCancel={() => setDiscardConfirmOpen(false)}
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          onClose();
        }}
        title="Buang perubahan?"
        description="Data yang sudah Anda ketik belum disimpan. Yakin ingin menutup formulir?"
        confirmLabel="Buang Perubahan"
        cancelLabel="Lanjut Mengisi"
        variant="danger"
      />
    </>
  );
}
