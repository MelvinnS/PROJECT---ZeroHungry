"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Eye,
  GripVertical,
  ImagePlus,
  Info,
  Leaf,
  Loader2,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { EquipmentPicker } from "@/components/admin/features/recipes/EquipmentPicker";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import { formatNumberID } from "@/lib/admin/i18n";
import {
  INDONESIAN_PROVINCES_LIST,
  RECIPE_UNITS,
  reorderArray,
  validateRecipeCreateForm,
  type RecipeCreateErrors,
  type RecipeCreatePayload,
  type RecipeUnit,
} from "@/lib/admin/recipe-create-utils";

const DRAFT_STORAGE_KEY = "food-rescue-admin-recipe-draft-v1";

function createInitialPayload(): RecipeCreatePayload {
  return {
    title: "",
    description: "",
    originProvince: "Jawa Timur",
    tools: ["Wajan Penggorengan"],
    difficulty: "Mudah",
    durationMinutes: "30",
    estimatedCost: "10.000",
    shelfLife: "3 Hari (Wadah Kedap)",
    photoUrl: "",
    ingredients: [
      {
        id: "ing-row-1",
        name: "Pisang Cavendish",
        amount: "400",
        unit: "Gram",
        isSurplus: true,
      },
    ],
    steps: [
      {
        id: "step-row-1",
        title: "Pencucian & Sortasi Higienis",
        instruction:
          "Cuci bahan dengan air mengalir, buang bagian yang memar atau berubah warna.",
        durationMinutes: "10",
        safetyNote: "Gunakan talenan bersih terpisah dari bahan mentah hewani.",
      },
    ],
  };
}

export function RecipeCreatePage() {
  const { navigate, ingredients: dbIngredients } = useAdminStore();
  const { showToast } = useToast();

  const [form, setForm] = useState<RecipeCreatePayload>(createInitialPayload);
  const [errors, setErrors] = useState<RecipeCreateErrors>({});
  const [shakeKey, setShakeKey] = useState(0);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [openIngMenuId, setOpenIngMenuId] = useState<string | null>(null);
  const [openStepMenuId, setOpenStepMenuId] = useState<string | null>(null);
  const [showFormulaInfo, setShowFormulaInfo] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishMissing, setPublishMissing] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [savedMinutesLabel, setSavedMinutesLabel] = useState("baru saja");
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  const [dragIngIdx, setDragIngIdx] = useState<number | null>(null);
  const [dragStepIdx, setDragStepIdx] = useState<number | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const { co2Saved, co2Label, surplusKgLabel } = useMemo(() => {
    const unitToKg = (amt: number, unit: RecipeUnit) => {
      if (unit === "Kg" || unit === "Liter") return amt;
      if (unit === "Gram" || unit === "Ml") return amt / 1000;
      if (unit === "Sendok Makan") return (amt * 15) / 1000;
      if (unit === "Sendok Teh") return (amt * 5) / 1000;
      if (unit === "Buah") return (amt * 60) / 1000;
      return amt / 1000;
    };
    let totalCo2 = 0;
    let totalKg = 0;
    for (const row of form.ingredients) {
      if (!row.isSurplus) continue;
      const num = parseFloat(row.amount.replace(",", "."));
      if (!Number.isFinite(num) || num <= 0) continue;
      const kg = unitToKg(num, row.unit);
      totalKg += kg;
      const dbMatch = dbIngredients.find(
        (d) => d.name.trim().toLowerCase() === row.name.trim().toLowerCase()
      );
      const factor = dbMatch ? dbMatch.carbonFactor : 1.8;
      totalCo2 += kg * factor;
    }
    return {
      co2Saved: totalCo2,
      co2Label: formatNumberID(Number(totalCo2.toFixed(2)), 2),
      surplusKgLabel: formatNumberID(Number(totalKg.toFixed(2)), 2),
    };
  }, [form.ingredients, dbIngredients]);

  const completedSectionsCount = useMemo(() => {
    let count = 0;
    if (form.photoUrl) count++;
    if (form.title.trim().length >= 3 && form.description.trim().length >= 10) count++;
    if (form.tools.length > 0) count++;
    if (Number(form.durationMinutes) > 0 && form.shelfLife.trim().length > 0) count++;
    if (form.ingredients.some((i) => i.name.trim().length > 0 && Number(i.amount) > 0)) count++;
    if (form.steps.some((s) => s.title.trim().length > 0 && s.instruction.trim().length > 0)) count++;
    return count;
  }, [form]);

  const provinceOptions = useMemo(
    () => [
      ...INDONESIAN_PROVINCES_LIST.map((p) => ({ value: p, label: p })),
      { value: "Lainnya", label: "Lainnya (Di luar 38 provinsi)" },
    ],
    []
  );

  // Auto-save draft every 3s when dirty
  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
        setLastSavedAt(Date.now());
        setSavedMinutesLabel("baru saja");
      } catch {
        // Ignore storage quota errors
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [form, isDirty]);

  // Live relative saved time
  useEffect(() => {
    if (!lastSavedAt) return;
    const interval = window.setInterval(() => {
      const mins = Math.floor((Date.now() - lastSavedAt) / 60000);
      setSavedMinutesLabel(mins <= 0 ? "baru saja" : `${mins} menit lalu`);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [lastSavedAt]);

  const updateForm = (
    updater: (prev: RecipeCreatePayload) => RecipeCreatePayload
  ) => {
    setIsDirty(true);
    setForm(updater);
  };

  const handlePhotoFile = (file: File | undefined) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setErrors((e) => ({
        ...e,
        photoUrl: "Format foto harus JPG, PNG, atau WebP.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((e) => ({ ...e, photoUrl: "Ukuran foto maksimal 5MB." }));
      return;
    }

    setUploadProgress(25);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadProgress(80);
      window.setTimeout(() => {
        updateForm((p) => ({ ...p, photoUrl: String(reader.result ?? "") }));
        setErrors((e) => ({ ...e, photoUrl: undefined }));
        setUploadProgress(null);
      }, 260);
    };
    reader.readAsDataURL(file);
  };

  const formatRupiahInput = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    return new Intl.NumberFormat("id-ID").format(Number(digits));
  };

  const handleSubmit = (mode: "draft" | "publish") => {
    const validation = validateRecipeCreateForm(form, mode);
    setErrors(validation);
    const missingList = Object.values(validation).filter(Boolean) as string[];
    setPublishMissing(mode === "publish" ? missingList : []);
    if (missingList.length > 0) {
      setShakeKey((k) => k + 1);
      if (validation.title) {
        titleInputRef.current?.focus();
      }
      showToast({
        message: `Masih ada ${missingList.length} bagian yang perlu dilengkapi.`,
        tone: "warning",
      });
      return;
    }

    if (mode === "draft") {
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      } catch {
        // ignore
      }
      setLastSavedAt(Date.now());
      setIsDirty(false);
      showToast({ message: "Draf resep tersimpan.", tone: "success" });
      return;
    }

    setIsPublishing(true);
    window.setTimeout(() => {
      setIsPublishing(false);
      setIsDirty(false);
      showToast({
        message: `Resep "${form.title}" berhasil diterbitkan!`,
        tone: "success",
      });
      navigate("resep");
    }, 800);
  };

  return (
    <div className="space-y-4 pb-20">
      <PageHeader
        breadcrumb="Resep & Olahan › Tambah Resep Baru"
        sdgBadge="Target SDG 12.3: Reduksi Limbah Pangan"
        title="Tambah Resep Penyelamatan Baru"
        description="Buat panduan olahan bahan pangan surplus atau hampir kedaluwarsa dengan standar keamanan pangan yang jelas."
        rightSlot={
          <div className="flex items-center gap-2">
            <span className="inline-flex h-[32px] items-center rounded-full bg-[var(--mint-100)] px-3 text-[12px] font-semibold text-[#14532D] dark:text-[#9BF5A8] tabular-nums">
              {completedSectionsCount} dari 6 bagian lengkap
            </span>
            <GlassButton
              variant="outline"
              onClick={() => setPreviewOpen(true)}
              className="h-[32px] px-3 text-[12px]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Pratinjau Resep
            </GlassButton>
          </div>
        }
      />

      {/* Sticky Section Anchor Bar */}
      <nav
        aria-label="Navigasi bagian formulir resep"
        className="sticky top-[56px] z-20 flex items-center justify-between gap-2 overflow-x-auto rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)]/95 backdrop-blur-md px-3 py-1.5 text-[12px] admin-thin-scroll"
      >
        <div className="flex items-center gap-1">
          {[
            { href: "#sec-foto", label: "Foto" },
            { href: "#sec-info", label: "Informasi" },
            { href: "#sec-bahan", label: "Bahan" },
            { href: "#sec-langkah", label: "Langkah" },
            { href: "#sec-tinjau", label: "Tinjau" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex h-[28px] shrink-0 items-center rounded-full px-2.5 font-semibold text-muted hover:bg-[var(--bg-soft)] hover:text-ink transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1E6B43] whitespace-nowrap tabular-nums">
          <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
          &plusmn;{co2Label} kg CO₂e tercegah
        </span>
      </nav>

      {publishMissing.length > 0 ? (
        <div
          role="alert"
          className="rounded-[12px] border border-[#D92D20]/40 bg-[#FEE4E2]/40 px-3.5 py-2.5 text-[12px] text-[#B42318] dark:text-[#FCA5A5]"
        >
          <p className="font-semibold">
            Lengkapi bagian berikut sebelum menerbitkan resep:
          </p>
          <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[11.5px]">
            {publishMissing.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        className="admin-enter grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
        style={{ "--enter-index": 1 } as React.CSSProperties}
      >
        {/* Left Column (5/12): Photo + General Info + Difficulty */}
        <div className="lg:col-span-5 space-y-4">
          {/* Photo Card (maks tinggi 240px) */}
          <section
            id="sec-foto"
            className="scroll-mt-28 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">
                Foto Masakan / Hasil Olahan
              </h2>
              <span className="text-[11px] text-muted whitespace-nowrap">
                Rasio 4:3 &bull; Maks 5MB
              </span>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handlePhotoFile(e.dataTransfer.files[0]);
              }}
              className={`relative w-full max-h-[240px] overflow-hidden rounded-[12px] bg-[var(--bg-soft)] border border-dashed flex flex-col items-center justify-center text-center p-4 transition-all ${
                form.photoUrl ? "h-[240px]" : "h-[168px]"
              } ${
                errors.photoUrl ? "border-[#D92D20]" : "border-[var(--border)]"
              }`}
            >
              {form.photoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.photoUrl}
                    alt="Pratinjau foto masakan"
                    style={{ transform: `scale(${photoZoom})` }}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-150"
                  />
                  <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] text-white">
                      <span>Pangkas</span>
                      <input
                        type="range"
                        min={1}
                        max={1.8}
                        step={0.05}
                        value={photoZoom}
                        onChange={(e) => setPhotoZoom(parseFloat(e.target.value))}
                        aria-label="Zoom crop foto"
                        className="w-16 accent-[#9BF5A8]"
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      <GlassButton
                        variant="white"
                        onClick={() => photoInputRef.current?.click()}
                        className="h-[32px] px-3 text-[11px]"
                      >
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        Ganti Foto
                      </GlassButton>
                      <GlassButton
                        variant="danger"
                        onClick={() => {
                          setPhotoZoom(1);
                          updateForm((p) => ({ ...p, photoUrl: "" }));
                        }}
                        aria-label="Hapus foto"
                        className="h-[32px] w-[32px] p-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </GlassButton>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--mint-100)] text-[#1E6B43]">
                    <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-[13px] font-semibold text-ink">
                    Seret &amp; lepas foto atau klik untuk unggah
                  </p>
                  <p className="text-[11px] text-muted">
                    JPG, PNG, atau WebP (maks. 5MB)
                  </p>
                  <GlassButton
                    variant="outline"
                    onClick={() => photoInputRef.current?.click()}
                    className="h-[34px] px-4 text-[12px] text-[#1E6B43]"
                  >
                    Pilih Foto
                  </GlassButton>
                </div>
              )}

              {uploadProgress !== null ? (
                <div className="absolute inset-x-4 bottom-3 h-1.5 overflow-hidden rounded-full bg-white/60">
                  <div
                    className="h-full bg-[#1E6B43] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              ) : null}
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handlePhotoFile(e.target.files?.[0])}
            />
            {errors.photoUrl ? (
              <p role="alert" className="text-xs text-[#D92D20]">
                {errors.photoUrl}
              </p>
            ) : null}
          </section>

          {/* General Info Card */}
          <section
            id="sec-info"
            className="scroll-mt-28 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3.5"
          >
            <h2 className="text-[15px] font-semibold text-ink">
              Informasi Umum Resep
            </h2>

            <div
              key={`title-${errors.title ? shakeKey : 0}`}
              className={errors.title ? "animate-field-shake" : ""}
            >
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="rc-title"
                  className="text-[12px] font-medium text-ink"
                >
                  Judul Resep
                </label>
                <span className="text-[10px] text-muted tabular-nums">
                  {form.title.length}/80
                </span>
              </div>
              <input
                ref={titleInputRef}
                id="rc-title"
                type="text"
                maxLength={80}
                value={form.title}
                onChange={(e) => {
                  updateForm((p) => ({ ...p, title: e.target.value }));
                  if (errors.title)
                    setErrors((er) => ({ ...er, title: undefined }));
                }}
                placeholder="Contoh: Nugget Batang Bayam & Tempe"
                className={`h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border px-3 text-[13px] text-ink focus:ring-2 focus:ring-[#1E6B43] ${
                  errors.title ? "border-[#D92D20]" : "border-[var(--border)]"
                }`}
              />
              {errors.title ? (
                <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                  {errors.title}
                </p>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="rc-desc"
                  className="text-[12px] font-medium text-ink"
                >
                  Deskripsi &amp; Cerita Penyelamatan Pangan
                </label>
                <span className="text-[10px] text-muted tabular-nums">
                  {form.description.length}/500
                </span>
              </div>
              <textarea
                id="rc-desc"
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(e) => {
                  e.target.style.height = "auto";
                  e.target.style.height = `${e.target.scrollHeight}px`;
                  updateForm((p) => ({ ...p, description: e.target.value }));
                }}
                placeholder="Ceritakan bahan surplus yang diselamatkan dan nilai tambahnya..."
                className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[13px] text-ink focus:ring-2 focus:ring-[#1E6B43]"
              />
            </div>

            {/* Searchable Province Combobox (38 Provinsi + Lainnya) */}
            <div>
              <label
                htmlFor="rc-province"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Asal Tradisi / Daerah
              </label>
              <GlassSelect
                id="rc-province"
                value={form.originProvince}
                onChange={(prov) =>
                  updateForm((p) => ({ ...p, originProvince: prov }))
                }
                options={provinceOptions}
                searchable
                placeholder="Pilih provinsi..."
                searchPlaceholder="Cari 38 provinsi atau Lainnya..."
                ariaLabel="Asal Tradisi atau Daerah"
                className="h-[36px] w-full bg-[var(--bg-soft)]"
              />
            </div>

            {/* Cooking Tools Picker with + Tambahkan Peralatan & Kitchen Icons */}
            <div>
              <span className="block text-[12px] font-medium text-ink mb-1.5">
                Peralatan Masak Utama
              </span>
              <EquipmentPicker
                selectedNames={form.tools}
                onChange={(nextTools) =>
                  updateForm((p) => ({ ...p, tools: nextTools }))
                }
              />
            </div>
          </section>

          {/* Difficulty, Duration, Cost, Shelf Life */}
          <section className="rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3.5">
            <h2 className="text-[15px] font-semibold text-ink">
              Tingkat Kesulitan &amp; Estimasi
            </h2>

            <div className="grid grid-cols-3 gap-2">
              {(["Mudah", "Sedang", "Mahir"] as const).map((lvl) => {
                const active = form.difficulty === lvl;
                return (
                  <GlassButton
                    key={lvl}
                    variant={active ? "primary" : "outline"}
                    onClick={() => updateForm((p) => ({ ...p, difficulty: lvl }))}
                    className="h-[34px] text-[12px]"
                  >
                    {lvl}
                  </GlassButton>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="rc-duration"
                  className="block text-[12px] font-medium text-ink mb-1"
                >
                  Durasi Pengolahan
                </label>
                <div className="relative">
                  <input
                    id="rc-duration"
                    type="number"
                    min="1"
                    value={form.durationMinutes}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        durationMinutes: e.target.value,
                      }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-3 pr-14 text-[13px] text-ink"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-muted">
                    Menit
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="rc-cost"
                  className="block text-[12px] font-medium text-ink mb-1"
                >
                  Estimasi Biaya Tambahan
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-muted">
                    Rp
                  </span>
                  <input
                    id="rc-cost"
                    type="text"
                    value={form.estimatedCost}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        estimatedCost: formatRupiahInput(e.target.value),
                      }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[13px] text-ink tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="rc-shelf"
                className="block text-[12px] font-medium text-ink mb-1"
              >
                Ketahanan &amp; Umur Simpan
              </label>
              <div className="relative">
                <Clock
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="rc-shelf"
                  type="text"
                  value={form.shelfLife}
                  onChange={(e) =>
                    updateForm((p) => ({ ...p, shelfLife: e.target.value }))
                  }
                  placeholder="Contoh: 3 Hari di Suhu Kulkas"
                  className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[13px] text-ink"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (7/12): Ingredients Builder + Steps Builder */}
        <div className="lg:col-span-7 space-y-4">
          {/* Surplus Ingredients Builder */}
          <section
            id="sec-bahan"
            className="scroll-mt-28 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">
                  Daftar Bahan &amp; Komoditas Surplus
                </h2>
                <p className="text-[11px] text-muted">
                  Susun urutan bahan (drag handle atau tombol panah).
                </p>
              </div>
              <GlassButton
                variant="outline"
                onClick={() =>
                  updateForm((p) => ({
                    ...p,
                    ingredients: [
                      ...p.ingredients,
                      {
                        id: `ing-row-${Date.now()}`,
                        name: "",
                        amount: "100",
                        unit: "Gram",
                        isSurplus: true,
                      },
                    ],
                  }))
                }
                className="h-[32px] px-3 text-[12px] text-[#1E6B43] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Bahan
              </GlassButton>
            </div>

            {errors.ingredients ? (
              <p role="alert" className="text-xs font-medium text-[#D92D20]">
                {errors.ingredients}
              </p>
            ) : null}

            <datalist id="db-ingredients-list">
              {dbIngredients.map((item) => (
                <option key={item.id} value={item.name} />
              ))}
            </datalist>

            <ul className="space-y-2">
              {form.ingredients.map((row, idx) => (
                <li
                  key={row.id}
                  draggable
                  onDragStart={() => setDragIngIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIngIdx !== null) {
                      updateForm((p) => ({
                        ...p,
                        ingredients: reorderArray(
                          p.ingredients,
                          dragIngIdx,
                          idx
                        ),
                      }));
                    }
                    setDragIngIdx(null);
                  }}
                  className={`rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2 flex flex-wrap sm:flex-nowrap items-center gap-1.5 transition-transform ${
                    dragIngIdx === idx ? "scale-[1.01] shadow-md" : ""
                  }`}
                >
                  <span
                    className="cursor-grab text-muted p-1 shrink-0"
                    title="Seret untuk mengubah urutan"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>

                  <input
                    type="text"
                    list="db-ingredients-list"
                    value={row.name}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        ingredients: p.ingredients.map((r) =>
                          r.id === row.id ? { ...r, name: e.target.value } : r
                        ),
                      }))
                    }
                    placeholder="Nama bahan (autocomplete DB)..."
                    aria-label={`Nama bahan ke-${idx + 1}`}
                    className="h-[34px] min-w-[130px] flex-1 rounded-[8px] bg-bg-inner border border-[var(--border)] px-2.5 text-[12px] text-ink"
                  />

                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={row.amount}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        ingredients: p.ingredients.map((r) =>
                          r.id === row.id ? { ...r, amount: e.target.value } : r
                        ),
                      }))
                    }
                    aria-label={`Jumlah bahan ke-${idx + 1}`}
                    className="h-[34px] w-[72px] shrink-0 rounded-[8px] bg-bg-inner border border-[var(--border)] px-2 text-[12px] text-ink tabular-nums"
                  />

                  <GlassSelect
                    value={row.unit}
                    onChange={(u) =>
                      updateForm((p) => ({
                        ...p,
                        ingredients: p.ingredients.map((r) =>
                          r.id === row.id
                            ? { ...r, unit: u as RecipeUnit }
                            : r
                        ),
                      }))
                    }
                    options={RECIPE_UNITS.map((u) => ({ value: u, label: u }))}
                    ariaLabel={`Satuan bahan ke-${idx + 1}`}
                    className="h-[34px] w-[112px] shrink-0 bg-bg-inner text-[12px]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      updateForm((p) => ({
                        ...p,
                        ingredients: p.ingredients.map((r) =>
                          r.id === row.id
                            ? { ...r, isSurplus: !r.isSurplus }
                            : r
                        ),
                      }))
                    }
                    className={`h-[28px] rounded-full px-2.5 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      row.isSurplus
                        ? "bg-[var(--mint-100)] text-[#1E6B43]"
                        : "bg-bg-inner border border-[var(--border)] text-muted"
                    }`}
                  >
                    {row.isSurplus ? "✓ Surplus" : "Tambahan"}
                  </button>

                  <div className="relative shrink-0">
                    <GlassButton
                      variant="icon"
                      onClick={() =>
                        setOpenIngMenuId((prev) =>
                          prev === row.id ? null : row.id
                        )
                      }
                      aria-label={`Menu bahan ke-${idx + 1}`}
                      className="h-[30px] w-[30px]"
                    >
                      <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                    </GlassButton>
                    {openIngMenuId === row.id ? (
                      <div className="absolute right-0 top-full mt-1 z-30 w-40 rounded-[10px] bg-[var(--bg-card)] border border-[var(--border)] p-1 shadow-[0_10px_24px_rgba(16,24,20,0.14)] space-y-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            updateForm((p) => ({
                              ...p,
                              ingredients: reorderArray(p.ingredients, idx, idx - 1),
                            }));
                            setOpenIngMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-ink hover:bg-[var(--bg-soft)] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          Geser ke Atas
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.ingredients.length - 1}
                          onClick={() => {
                            updateForm((p) => ({
                              ...p,
                              ingredients: reorderArray(p.ingredients, idx, idx + 1),
                            }));
                            setOpenIngMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-ink hover:bg-[var(--bg-soft)] disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Geser ke Bawah
                        </button>
                        <button
                          type="button"
                          disabled={form.ingredients.length <= 1}
                          onClick={() => {
                            updateForm((p) => ({
                              ...p,
                              ingredients: p.ingredients.filter(
                                (r) => r.id !== row.id
                              ),
                            }));
                            setOpenIngMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-[#D92D20] hover:bg-[#FEE4E2]/50 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus Bahan
                        </button>
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>

            {/* Ringkasan satu baris + tooltip rumus */}
            <div className="rounded-[10px] bg-[var(--mint-50)] border border-[var(--border)] px-3 py-2 text-[12px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink tabular-nums">
                  <Sparkles className="h-3.5 w-3.5 text-[#1E6B43] shrink-0" aria-hidden="true" />
                  <span>
                    {form.ingredients.length} bahan &bull; {surplusKgLabel} kg surplus &bull;{" "}
                    <strong className="text-[#1E6B43]">
                      &plusmn;{co2Saved > 0 ? co2Label : "0"} kg CO₂e tercegah
                    </strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowFormulaInfo((v) => !v)}
                  aria-label="Lihat rumus dan sumber emisi CO2e"
                  title="Rumus: Σ(berat surplus kg × faktor CO₂e Database Bahan)"
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#1E6B43] hover:bg-[var(--mint-100)] cursor-pointer"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  Rumus
                </button>
              </div>
              {showFormulaInfo ? (
                <p className="mt-1.5 text-[11px] text-muted">
                  Rumus: &Sigma;(berat bahan bertanda Surplus dalam kg &times; faktor CO₂e/kg dari Database Bahan; bawaan 1,8 kg CO₂e/kg untuk bahan kustom).
                </p>
              ) : null}
            </div>
          </section>

          {/* Cooking Steps Builder */}
          <section
            id="sec-langkah"
            className="scroll-mt-28 rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">
                  Instruksi &amp; Langkah Memasak
                </h2>
                <p className="text-[11px] text-muted">
                  Sertakan durasi &amp; catatan keamanan pangan per langkah.
                </p>
              </div>
              <GlassButton
                variant="outline"
                onClick={() =>
                  updateForm((p) => ({
                    ...p,
                    steps: [
                      ...p.steps,
                      {
                        id: `step-row-${Date.now()}`,
                        title: "",
                        instruction: "",
                        durationMinutes: "",
                        safetyNote: "",
                      },
                    ],
                  }))
                }
                className="h-[32px] px-3 text-[12px] text-[#1E6B43] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Langkah
              </GlassButton>
            </div>

            {errors.steps ? (
              <p role="alert" className="text-xs font-medium text-[#D92D20]">
                {errors.steps}
              </p>
            ) : null}

            <ol className="space-y-3">
              {form.steps.map((step, idx) => (
                <li
                  key={step.id}
                  draggable
                  onDragStart={() => setDragStepIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragStepIdx !== null) {
                      updateForm((p) => ({
                        ...p,
                        steps: reorderArray(p.steps, dragStepIdx, idx),
                      }));
                    }
                    setDragStepIdx(null);
                  }}
                  className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E6B43] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) =>
                        updateForm((p) => ({
                          ...p,
                          steps: p.steps.map((s) =>
                            s.id === step.id
                              ? { ...s, title: e.target.value }
                              : s
                          ),
                        }))
                      }
                      placeholder={`Judul langkah ${idx + 1}...`}
                      className="h-[34px] min-w-0 flex-1 rounded-[8px] bg-bg-inner border border-[var(--border)] px-2.5 text-[13px] font-medium text-ink"
                    />
                    <div className="relative">
                      <GlassButton
                        variant="icon"
                        onClick={() =>
                          setOpenStepMenuId((prev) =>
                            prev === step.id ? null : step.id
                          )
                        }
                        aria-label={`Menu urutan langkah ${idx + 1}`}
                        className="h-[30px] w-[30px]"
                      >
                        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                      </GlassButton>
                      {openStepMenuId === step.id ? (
                        <div className="absolute right-0 top-full mt-1 z-20 w-40 rounded-[12px] bg-[rgba(255,255,255,0.98)] dark:bg-[rgba(27,36,32,0.98)] border border-[var(--border)] p-1 shadow-[0_10px_24px_rgba(16,24,20,0.14)] space-y-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              updateForm((p) => ({
                                ...p,
                                steps: reorderArray(p.steps, idx, idx - 1),
                              }));
                              setOpenStepMenuId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-ink hover:bg-[var(--bg-soft)] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            Geser ke Atas
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.steps.length - 1}
                            onClick={() => {
                              updateForm((p) => ({
                                ...p,
                                steps: reorderArray(p.steps, idx, idx + 1),
                              }));
                              setOpenStepMenuId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12px] text-ink hover:bg-[var(--bg-soft)] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            Geser ke Bawah
                          </button>
                        </div>
                      ) : null}
                    </div>
                    <GlassButton
                      variant="icon"
                      disabled={form.steps.length <= 1}
                      onClick={() =>
                        updateForm((p) => ({
                          ...p,
                          steps: p.steps.filter((s) => s.id !== step.id),
                        }))
                      }
                      aria-label={`Hapus langkah ${idx + 1}`}
                      className="h-[30px] w-[30px] text-[#D92D20]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </GlassButton>
                  </div>

                  <textarea
                    rows={2}
                    value={step.instruction}
                    onChange={(e) => {
                      e.target.style.height = "auto";
                      e.target.style.height = `${e.target.scrollHeight}px`;
                      updateForm((p) => ({
                        ...p,
                        steps: p.steps.map((s) =>
                          s.id === step.id
                            ? { ...s, instruction: e.target.value }
                            : s
                        ),
                      }));
                    }}
                    placeholder="Jelaskan langkah pengolahan secara rinci..."
                    className="w-full rounded-[8px] bg-bg-inner border border-[var(--border)] p-2.5 text-[12px] text-ink"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[10px] font-semibold text-[#1E6B43] whitespace-nowrap">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Standar Keamanan Pangan
                    </span>

                    <input
                      type="text"
                      value={step.safetyNote}
                      onChange={(e) =>
                        updateForm((p) => ({
                          ...p,
                          steps: p.steps.map((s) =>
                            s.id === step.id
                              ? { ...s, safetyNote: e.target.value }
                              : s
                          ),
                        }))
                      }
                      placeholder="Catatan keamanan opsional..."
                      className="h-[30px] flex-1 min-w-[160px] rounded-[8px] bg-bg-inner border border-[var(--border)] px-2.5 text-[11px] text-ink"
                    />

                    <input
                      type="number"
                      min="1"
                      value={step.durationMinutes}
                      onChange={(e) =>
                        updateForm((p) => ({
                          ...p,
                          steps: p.steps.map((s) =>
                            s.id === step.id
                              ? { ...s, durationMinutes: e.target.value }
                              : s
                          ),
                        }))
                      }
                      placeholder="Mnt"
                      aria-label={`Durasi langkah ${idx + 1} (menit)`}
                      className="h-[30px] w-16 rounded-[8px] bg-bg-inner border border-[var(--border)] px-2 text-[11px] text-ink tabular-nums"
                    />
                  </div>
                </li>
              ))}
            </ol>

            <div className="pt-1">
              <GlassButton
                variant="outline"
                onClick={() =>
                  updateForm((p) => ({
                    ...p,
                    steps: [
                      ...p.steps,
                      {
                        id: `step-row-${Date.now()}`,
                        title: "",
                        instruction: "",
                        durationMinutes: "",
                        safetyNote: "",
                      },
                    ],
                  }))
                }
                className="h-[34px] w-full text-[12px] text-[#1E6B43]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Langkah Baru
              </GlassButton>
            </div>
          </section>
        </div>
      </div>

      {/* Sticky Glass Footer Bar */}
      <div
        id="sec-tinjau"
        className="glass-surface-lg sticky bottom-3 z-[35] rounded-[16px] px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <p className="text-[12px] text-muted">
          {lastSavedAt
            ? `Draf tersimpan otomatis • diperbarui ${savedMinutesLabel}`
            : isDirty
            ? "Menyimpan perubahan draf otomatis..."
            : `${completedSectionsCount} dari 6 bagian lengkap`}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <GlassButton
            variant="outline"
            onClick={() => setPreviewOpen(true)}
            className="h-[34px] px-3 text-[12px] whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Pratinjau Resep
          </GlassButton>
          <GlassButton
            variant="outline"
            onClick={() =>
              isDirty ? setCancelConfirmOpen(true) : navigate("resep")
            }
            className="h-[34px] px-3.5 text-[12.5px] whitespace-nowrap"
          >
            Batal
          </GlassButton>
          <GlassButton
            variant="outline"
            onClick={() => handleSubmit("draft")}
            className="h-[34px] px-3.5 text-[12.5px] whitespace-nowrap"
          >
            Simpan Draf
          </GlassButton>
          <GlassButton
            variant="primary"
            disabled={isPublishing}
            onClick={() => handleSubmit("publish")}
            className="h-[34px] px-4 text-[12.5px] whitespace-nowrap"
          >
            {isPublishing ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isPublishing ? "Menerbitkan..." : "Terbitkan Resep"}
            </span>
          </GlassButton>
        </div>
      </div>

      {/* Modal Pratinjau Versi Pengguna */}
      <GlassModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidthClass="max-w-lg"
        title="Pratinjau Resep (Tampilan Pengguna)"
        description="Simulasi kartu dan detail resep yang akan dilihat komunitas."
      >
        <div className="space-y-3 text-[12.5px]">
          {form.photoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={form.photoUrl}
              alt={form.title || "Foto resep"}
              className="h-44 w-full rounded-[12px] object-cover border border-[var(--border)]"
            />
          ) : (
            <div className="flex h-36 w-full items-center justify-center rounded-[12px] bg-[var(--bg-soft)] text-muted border border-dashed border-[var(--border)]">
              Belum ada foto masakan
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded-full bg-[var(--mint-100)] px-2.5 py-0.5 font-semibold text-[#14532D]">
                {form.originProvince}
              </span>
              <span className="rounded-full bg-[var(--bg-soft)] px-2.5 py-0.5 font-medium text-ink">
                {form.difficulty} &bull; {form.durationMinutes || "0"} mnt
              </span>
              <span className="rounded-full bg-[var(--mint-50)] px-2.5 py-0.5 font-semibold text-[#1E6B43]">
                &plusmn;{co2Label} kg CO₂e tercegah
              </span>
            </div>
            <h3 className="mt-2 text-[17px] font-bold text-ink">
              {form.title || "Judul Resep Belum Diisi"}
            </h3>
            <p className="mt-1 text-muted">
              {form.description || "Deskripsi penyelamatan pangan belum diisi."}
            </p>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-soft)] p-3 space-y-1">
            <p className="font-semibold text-ink">Bahan ({form.ingredients.length})</p>
            <ul className="list-disc pl-4 space-y-0.5 text-[12px] text-[var(--text-2)]">
              {form.ingredients.map((i) => (
                <li key={i.id}>
                  {i.name || "(Kosong)"} — {i.amount} {i.unit}
                  {i.isSurplus ? " (Surplus)" : ""}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[10px] bg-[var(--bg-soft)] p-3 space-y-1">
            <p className="font-semibold text-ink">Langkah ({form.steps.length})</p>
            <ol className="list-decimal pl-4 space-y-1 text-[12px] text-[var(--text-2)]">
              {form.steps.map((s) => (
                <li key={s.id}>
                  <strong className="text-ink">{s.title || "Langkah"}</strong>:{" "}
                  {s.instruction || "-"}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </GlassModal>

      <ConfirmDialog
        isOpen={cancelConfirmOpen}
        onCancel={() => setCancelConfirmOpen(false)}
        onConfirm={() => {
          setCancelConfirmOpen(false);
          navigate("resep");
        }}
        title="Keluar tanpa menyimpan?"
        description="Ada perubahan yang belum disimpan. Yakin ingin kembali ke antrean moderasi?"
        confirmLabel="Ya, Keluar"
        variant="danger"
      />
    </div>
  );
}
