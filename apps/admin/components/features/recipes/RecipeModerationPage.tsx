"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Timer,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin-store";
import { formatNumberID } from "@/lib/dashboard-data";
import {
  CURATOR_QUICK_CHIPS,
  INITIAL_MODERATION_RECIPES,
  REJECTION_TEMPLATES,
  filterAndSortRecipes,
  type ModerationSort,
  type ModerationStatus,
  type ModerationTab,
  type RecipeModerationItem,
} from "@/lib/recipes-moderation-data";

const ITEMS_PER_PAGE = 4;

export function RecipeModerationPage() {
  const { navigate, addAuditLog } = useAdminStore();
  const { showToast } = useToast();

  const [recipes, setRecipes] = useState<RecipeModerationItem[]>(
    INITIAL_MODERATION_RECIPES
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkAction, setBulkAction] = useState<"approve" | "reject" | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<ModerationTab>("queue");
  const [priorityMode, setPriorityMode] = useState("Surplus Cepat Busuk");
  const [statusFilter, setStatusFilter] = useState<ModerationStatus>("pending");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<ModerationSort>("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string>(
    INITIAL_MODERATION_RECIPES[0].id
  );
  const [curatorNote, setCuratorNote] = useState("");
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Action Modals
  const [approveTarget, setApproveTarget] =
    useState<RecipeModerationItem | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<RecipeModerationItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const counts = useMemo(() => {
    const pending = recipes.filter((r) => r.status === "pending").length;
    const revision = recipes.filter((r) => r.status === "revision").length;
    const rejected = recipes.filter((r) => r.status === "rejected").length;
    return { pending, revision, rejected, totalAll: 142 };
  }, [recipes]);

  const filteredList = useMemo(() => {
    const base = filterAndSortRecipes(recipes, {
      statusFilter,
      searchQuery: debouncedSearch,
      categoryFilter,
      sortBy,
    });
    const list = [...base];
    if (priorityMode === "Surplus Cepat Busuk") {
      list.sort((a, b) => b.spoilagePriority - a.spoilagePriority);
    } else if (priorityMode === "Volume Surplus Terbesar") {
      list.sort((a, b) => b.surplusGrams - a.surplusGrams);
    } else if (priorityMode === "Mitra Baru") {
      list.sort(
        (a, b) =>
          Number(a.partnerVerified) - Number(b.partnerVerified) ||
          Number(b.isNew) - Number(a.isNew)
      );
    }
    return list;
  }, [recipes, statusFilter, debouncedSearch, categoryFilter, sortBy, priorityMode]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedItems = filteredList.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const selectedRecipe =
    recipes.find((r) => r.id === selectedId) ?? pagedItems[0] ?? null;

  const handleApproveConfirm = () => {
    if (!approveTarget) return;
    const target = approveTarget;
    const prevStatus = target.status;

    setRecipes((prev) =>
      prev.map((r) => (r.id === target.id ? { ...r, status: "approved" } : r))
    );
    addAuditLog("Menyetujui resep", target.title, "recipe");
    setApproveTarget(null);
    setMobileSheetOpen(false);

    showToast({
      message: `Resep "${target.title}" diterbitkan`,
      tone: "success",
      actionLabel: "Urungkan",
      onAction: () => {
        setRecipes((prev) =>
          prev.map((r) =>
            r.id === target.id ? { ...r, status: prevStatus } : r
          )
        );
        setSelectedId(target.id);
      },
    });
  };

  const handleRejectConfirm = () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    const target = rejectTarget;
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === target.id
          ? { ...r, status: "rejected", curatorNote: rejectReason.trim() }
          : r
      )
    );
    addAuditLog("Menolak resep", `${target.title} — Alasan: ${rejectReason.trim()}`, "recipe");
    setRejectTarget(null);
    setRejectReason("");
    setMobileSheetOpen(false);
    showToast({
      message: `Resep "${target.title}" ditolak.`,
      tone: "warning",
    });
  };

  const handleRequestRevision = (item: RecipeModerationItem) => {
    if (!curatorNote.trim()) {
      showToast({
        message: "Isi Catatan Kurator sebelum mengirim permintaan revisi.",
        tone: "warning",
      });
      return;
    }
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === item.id
          ? { ...r, status: "revision", curatorNote: curatorNote.trim() }
          : r
      )
    );
    addAuditLog("Meminta revisi resep", `${item.title} — Catatan: ${curatorNote.trim()}`, "recipe");
    setCuratorNote("");
    setMobileSheetOpen(false);
    showToast({
      message: `Permintaan revisi dikirim ke ${item.authorName}.`,
      tone: "info",
    });
  };

  const handleBulkConfirm = () => {
    if (!bulkAction || selectedIds.length === 0) return;
    const idsSet = new Set(selectedIds);
    const snapshot = recipes.filter((r) => idsSet.has(r.id));
    const nextStatus: ModerationStatus =
      bulkAction === "approve" ? "approved" : "rejected";

    setRecipes((prev) =>
      prev.map((r) => (idsSet.has(r.id) ? { ...r, status: nextStatus } : r))
    );
    addAuditLog(
      bulkAction === "approve" ? "Menyetujui massal" : "Menolak massal",
      `${selectedIds.length} resep`,
      "recipe"
    );
    setSelectedIds([]);
    setBulkAction(null);

    showToast({
      message: `${snapshot.length} resep ${
        bulkAction === "approve" ? "diterbitkan" : "ditolak"
      }.`,
      tone: bulkAction === "approve" ? "success" : "warning",
      actionLabel: "Urungkan",
      onAction: () => {
        const statusById = new Map(snapshot.map((s) => [s.id, s.status]));
        setRecipes((prev) =>
          prev.map((r) =>
            statusById.has(r.id)
              ? { ...r, status: statusById.get(r.id) as ModerationStatus }
              : r
          )
        );
      },
    });
  };

  const renderPreviewPanel = (recipe: RecipeModerationItem) => (
    <div className="flex flex-col h-full">
      {/* Sticky Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] px-4 py-3.5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#1E6B43]">
            PRATINJAU &amp; KURASI
          </p>
          <h2 className="mt-0.5 text-[15px] font-semibold text-ink">
            Detail Pengajuan Resep
          </h2>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="inline-flex h-[20px] items-center rounded-full bg-[#FFF1D6] px-2 text-[10px] font-semibold text-[#B45309] whitespace-nowrap">
            {recipe.status === "pending"
              ? "Menunggu Kurasi"
              : recipe.status === "revision"
              ? "Perlu Revisi"
              : recipe.status === "rejected"
              ? "Ditolak"
              : "Diterbitkan"}
          </span>
          <span className="text-[11px] font-medium text-muted">
            {recipe.code}
          </span>
        </div>
      </div>

      {/* Scrollable Preview Body */}
      <div className="admin-thin-scroll flex-1 overflow-y-auto p-4 space-y-4">
        {/* Contributor Card */}
        <div className="flex items-center justify-between gap-2.5 rounded-[12px] bg-[var(--bg-soft)] p-2.5 border border-[var(--border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6F4EA] text-xs font-bold text-[#1E6B43]">
              {recipe.authorInitials}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[13px] font-semibold text-ink truncate">
                <span>{recipe.authorName}</span>
                {recipe.authorVerified ? (
                  <BadgeCheck
                    className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]"
                    aria-hidden="true"
                  />
                ) : null}
              </p>
              <p className="text-[11px] text-muted truncate">
                {recipe.authorLocation} &bull; {recipe.authorApprovedCount} Resep
                Lolos
              </p>
            </div>
          </div>
          <GlassButton
            variant="outline"
            onClick={() => navigate("pengguna")}
            className="h-[28px] px-2.5 text-[11px] shrink-0 whitespace-nowrap"
          >
            Profil
          </GlassButton>
        </div>

        {/* Hero Photo with Dark Gradient Overlay */}
        <div className="relative h-44 w-full overflow-hidden rounded-[18px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={recipe.photoUrl}
            alt={recipe.title}
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
          />
          <span className="absolute top-3 left-3 inline-flex h-[22px] items-center rounded-full bg-[#9BF5A8] px-2.5 text-[10px] font-bold text-[#14532D] whitespace-nowrap">
            {recipe.surplusScore}
          </span>
          <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9BF5A8]">
              {recipe.categoryLabel}
            </p>
            <h3 className="mt-0.5 text-[17px] font-bold leading-snug line-clamp-2">
              {recipe.title}
            </h3>
          </div>
        </div>

        {/* 4 Mini Stats */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "Durasi", value: `${recipe.durationMinutes} Mnt` },
            {
              label: "Biaya Tambah",
              value: `Rp ${formatNumberID(recipe.extraCostRp)}`,
            },
            { label: "Kesulitan", value: recipe.difficulty },
            { label: "Porsi", value: recipe.portionsLabel },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-[10px] bg-[var(--bg-soft)] p-2 text-center border border-[var(--border)]"
            >
              <p className="text-[10px] text-muted truncate">{m.label}</p>
              <p className="mt-0.5 text-[12px] font-semibold text-ink truncate">
                {m.value}
              </p>
            </div>
          ))}
        </div>

        {/* Ingredients */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-ink">
              Bahan &amp; Komposisi Surplus
            </h4>
            <span className="inline-flex h-[20px] items-center rounded-full bg-[var(--mint-100)] px-2 text-[10px] font-semibold text-[#1E6B43] whitespace-nowrap">
              100% Edible Waste
            </span>
          </div>
          <ul className="divide-y divide-[var(--border)] rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] px-3">
            {recipe.ingredients.map((ing) => (
              <li
                key={ing.name}
                className="flex items-center justify-between gap-3 py-2 text-[12px]"
              >
                <span className="flex items-center gap-2 text-ink min-w-0">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      ing.isMainSurplus ? "bg-[#1E6B43]" : "bg-muted/40"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{ing.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-ink whitespace-nowrap">
                  {ing.amount}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Steps & Sanitation Note */}
        <div className="space-y-2">
          <h4 className="text-[13px] font-semibold text-ink">
            Instruksi &amp; Validasi Keamanan
          </h4>
          <ol className="space-y-1.5">
            {recipe.steps.map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-[12px] text-[var(--text-2)]"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--mint-100)] text-[11px] font-bold text-[#14532D]">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>

          <div className="rounded-[12px] bg-[#FFF1D6] p-3 text-[12px] text-[#92400E] flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Catatan Sanitasi</p>
              <p className="mt-0.5 leading-snug">{recipe.sanitationNote}</p>
            </div>
          </div>
        </div>

        {/* Curator Note */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="curator-note-input"
              className="text-[12px] font-semibold text-ink"
            >
              Catatan Kurator / Masukan Revisi
            </label>
            <span className="text-[10px] text-muted">
              Terkirim ke email relawan
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CURATOR_QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() =>
                  setCuratorNote((prev) =>
                    prev
                      ? `${prev}\n${chip.replace("+ ", "")}`
                      : chip.replace("+ ", "")
                  )
                }
                className="rounded-full bg-[var(--bg-soft)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] hover:border-[#1E6B43] hover:text-[#1E6B43] cursor-pointer whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>

          <textarea
            id="curator-note-input"
            rows={3}
            maxLength={400}
            value={curatorNote}
            onChange={(e) => setCuratorNote(e.target.value)}
            placeholder="Tulis catatan perbaikan sanitasi atau takaran..."
            className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[12px] text-ink placeholder:text-muted focus:ring-2 focus:ring-[#1E6B43]"
          />
          <p className="text-right text-[10px] text-muted tabular-nums">
            {curatorNote.length}/400
          </p>
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="sticky bottom-0 z-10 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2 border-t border-[var(--border)] bg-bg-inner/95 backdrop-blur-sm px-4 py-3">
        <GlassButton
          variant="outline"
          onClick={() => {
            setRejectTarget(recipe);
            setRejectReason("");
          }}
          className="h-[34px] px-3 text-[12px] text-[#D92D20] whitespace-nowrap"
        >
          Tolak Resep
        </GlassButton>
        <GlassButton
          variant="outline"
          onClick={() => handleRequestRevision(recipe)}
          className="h-[34px] px-3 text-[12px] text-[#B45309] whitespace-nowrap"
        >
          Minta Revisi
        </GlassButton>
        <GlassButton
          variant="primary"
          onClick={() => setApproveTarget(recipe)}
          className="col-span-2 sm:col-span-1 h-[34px] px-3.5 text-[12px] whitespace-nowrap"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Setujui &amp; Terbitkan</span>
        </GlassButton>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Resep & Olahan › Antrean Moderasi"
        sdgBadge="SDG 12.3: Validasi Food Safety & Kurasi Organik"
        title="Antrean Moderasi Resep"
        description="Tinjau kelayakan pangan, kebersihan SOP pengolahan, dan akurasi nilai penyelamatan dari kiriman komunitas."
        rightSlot={
          <>
            <div className="flex items-center gap-2 rounded-[12px] bg-[var(--bg-card)] border border-[var(--border)] px-3 py-1.5">
              <Timer className="h-4 w-4 text-[#1E6B43]" aria-hidden="true" />
              <div className="leading-tight">
                <p className="text-[10px] text-muted">Rata-rata Review</p>
                <p className="text-[12px] font-semibold text-[#1E6B43]">
                  &lt; 6 Jam (SLA Hijau)
                </p>
              </div>
            </div>

            <GlassButton
              variant="primary"
              onClick={() => navigate("resep-baru")}
              className="admin-lift h-[36px] px-4 text-[13px] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Resep Baru</span>
            </GlassButton>
          </>
        }
      />

      {/* Tabs & Priority Dropdown */}
      <div
        className="admin-enter flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-[var(--border)] pb-3"
        style={{ "--enter-index": 1 } as React.CSSProperties}
      >
        <div
          role="tablist"
          aria-label="Tab modul resep"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0"
        >
          {(
            [
              {
                id: "all",
                label: `Semua Resep (${counts.totalAll})`,
              },
              {
                id: "queue",
                label: `Moderasi Kiriman (${counts.pending})`,
              },
              {
                id: "guidelines",
                label: "Pedoman Kurasi & Standar Sanitasi",
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <GlassButton
                key={tab.id}
                role="tab"
                aria-selected={active}
                variant={active ? "primary" : "ghost"}
                onClick={() => setActiveTab(tab.id)}
                className="h-[34px] px-3.5 text-[12px] whitespace-nowrap shrink-0"
              >
                {tab.label}
              </GlassButton>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[12px] text-muted whitespace-nowrap">
            Prioritas Kurasi:
          </span>
          <GlassSelect
            value={priorityMode}
            onChange={(val) => setPriorityMode(val)}
            ariaLabel="Prioritas Kurasi"
            options={[
              { value: "Surplus Cepat Busuk", label: "Surplus Cepat Busuk" },
              { value: "Volume Surplus Terbesar", label: "Volume Surplus Terbesar" },
              { value: "Mitra Baru", label: "Mitra Baru" },
            ]}
            className="h-[34px] rounded-full bg-[var(--bg-card)] text-[12px] font-semibold"
          />
        </div>
      </div>

      {activeTab === "guidelines" ? (
        <section className="rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-6 space-y-4">
          <h2 className="text-[16px] font-semibold text-ink">
            Pedoman Kurasi &amp; Standar Sanitasi Pangan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
            {[
              {
                title: "1. Uji Kelayakan Sensorik",
                body: "Bahan surplus tidak boleh berbau busuk, berlendir, atau memiliki spora jamur pada bahan lunak.",
              },
              {
                title: "2. Suhu & Durasi Pengolahan",
                body: "Resep wajib mencantumkan langkah pencucian higienis dan suhu pemanasan minimal 74°C untuk nasi/protein.",
              },
              {
                title: "3. Transparansi Takaran",
                body: "Komposisi surplus ditulis dalam gram/ml yang terukur untuk perhitungan emisi CO2e.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-4"
              >
                <p className="font-semibold text-[#1E6B43]">{card.title}</p>
                <p className="mt-1.5 text-[var(--text-2)] leading-relaxed">
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div
          className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(340px,1fr)] gap-4 items-start"
          style={{ "--enter-index": 2 } as React.CSSProperties}
        >
          {/* Left Column: Filter Toolbar + Queue Cards */}
          <div className="space-y-3 min-w-0">
            <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-3.5 space-y-3">
              {/* Status Chips */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      id: "pending",
                      label: `Menunggu Review (${counts.pending})`,
                    },
                    {
                      id: "revision",
                      label: `Perlu Revisi (${counts.revision})`,
                    },
                    {
                      id: "rejected",
                      label: `Ditolak (${counts.rejected})`,
                    },
                  ] as const
                ).map((chip) => {
                  const active = statusFilter === chip.id;
                  return (
                    <GlassButton
                      key={chip.id}
                      variant={active ? "primary" : "outline"}
                      onClick={() => {
                        setStatusFilter(chip.id);
                        setCurrentPage(1);
                      }}
                      className="h-[30px] px-3 text-[12px] whitespace-nowrap"
                    >
                      {chip.label}
                    </GlassButton>
                  );
                })}
              </div>

              {/* Search + Category + Sort */}
              <div className="flex flex-col xl:flex-row gap-2 min-w-0">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari judul resep atau nama kontributor..."
                    aria-label="Cari judul resep atau nama kontributor"
                    className="h-[34px] w-full min-w-0 rounded-full bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[13px] text-ink placeholder:text-muted focus:ring-2 focus:ring-[#1E6B43]"
                  />
                </div>

                <div className="flex flex-wrap sm:flex-nowrap gap-2 min-w-0">
                  <GlassSelect
                    value={categoryFilter}
                    onChange={(val) => {
                      setCategoryFilter(val);
                      setCurrentPage(1);
                    }}
                    ariaLabel="Kategori Surplus"
                    options={[
                      { value: "all", label: "Semua Kategori Surplus" },
                      { value: "Biji & Kulit", label: "Biji & Kulit" },
                      { value: "Sayuran & Buah", label: "Sayuran & Buah" },
                      { value: "Roti & Tepung", label: "Roti & Tepung" },
                      { value: "Protein Nabati", label: "Protein Nabati" },
                    ]}
                    className="h-[34px] min-w-0 flex-1 xl:flex-none rounded-full bg-[var(--bg-soft)] text-[12px]"
                  />

                  <GlassSelect
                    value={sortBy}
                    onChange={(val) => setSortBy(val as ModerationSort)}
                    ariaLabel="Urutkan antrean"
                    options={[
                      { value: "newest", label: "Terbaru" },
                      { value: "oldest", label: "Terlama" },
                      { value: "surplus_desc", label: "Surplus Terbanyak" },
                      { value: "spoilage_priority", label: "Prioritas Busuk" },
                    ]}
                    className="h-[34px] min-w-0 flex-1 xl:flex-none rounded-full bg-[var(--bg-soft)] text-[12px]"
                  />

                  <GlassButton
                    variant={bulkMode ? "primary" : "outline"}
                    onClick={() => {
                      setBulkMode((prev) => {
                        if (prev) setSelectedIds([]);
                        return !prev;
                      });
                    }}
                    className="h-[34px] px-3 text-[12px] whitespace-nowrap shrink-0"
                  >
                    {bulkMode ? "Selesai Pilih" : "Pilih"}
                  </GlassButton>
                </div>
              </div>

              {/* Select All (only in bulkMode) */}
              {bulkMode ? (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua resep di halaman ini"
                      checked={
                        pagedItems.length > 0 &&
                        pagedItems.every((i) => selectedIds.includes(i.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(pagedItems.map((i) => i.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                      className="h-4 w-4 rounded accent-[#1E6B43] cursor-pointer"
                    />
                    <span>Pilih semua ({pagedItems.length})</span>
                  </label>
                  <span className="text-[11px] text-muted">
                    Centang kartu untuk aksi massal
                  </span>
                </div>
              ) : null}
            </div>

            {/* Cards List */}
            {pagedItems.length === 0 ? (
              <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-10 text-center space-y-3">
                <p className="text-[14px] font-semibold text-ink">
                  Tidak ada antrean resep yang sesuai
                </p>
                <p className="text-[12px] text-muted">
                  Ubah kata kunci pencarian atau pilih status moderasi lainnya.
                </p>
                <GlassButton
                  variant="outline"
                  onClick={() => {
                    setSearchInput("");
                    setCategoryFilter("all");
                    setStatusFilter("pending");
                  }}
                  className="h-[34px] px-4 text-[12px]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Filter
                </GlassButton>
              </div>
            ) : (
              <ul className="space-y-3">
                {pagedItems.map((item, idx) => {
                  const isActive = selectedRecipe?.id === item.id;
                  return (
                    <li
                      key={item.id}
                      style={{ animationDelay: `${idx * 60}ms` }}
                      className={`animate-fade-up rounded-[16px] bg-[var(--bg-card)] border transition-all duration-200 ${
                        isActive
                          ? "border-[#1E6B43] border-l-4 border-l-[#1E6B43] shadow-[0_4px_14px_rgba(30,107,67,0.08)]"
                          : "border-[var(--border)] hover:shadow-[0_4px_12px_rgba(16,24,40,0.05)]"
                      }`}
                    >
                      <div className="p-4 flex flex-col sm:flex-row gap-3.5">
                        <div className="flex items-start gap-2.5 w-full sm:w-auto shrink-0">
                          {bulkMode ? (
                            <input
                              type="checkbox"
                              aria-label={`Pilih resep ${item.title}`}
                              checked={selectedIds.includes(item.id)}
                              onChange={(e) =>
                                setSelectedIds((prev) =>
                                  e.target.checked
                                    ? [...prev, item.id]
                                    : prev.filter((id) => id !== item.id)
                                )
                              }
                              className="mt-1 h-4 w-4 rounded accent-[#1E6B43] cursor-pointer shrink-0"
                            />
                          ) : null}
                          {/* Thumbnail 120x96 */}
                          <div className="relative h-24 flex-1 min-w-0 sm:flex-none sm:w-[120px] shrink-0 overflow-hidden rounded-[14px] bg-[var(--bg-soft)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.photoUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                          {item.isNew ? (
                            <span className="absolute top-2 left-2 rounded-full bg-[#1E6B43] px-2 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
                              Baru
                            </span>
                          ) : null}
                          </div>
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedId(item.id);
                                  if (window.innerWidth < 1024) {
                                    setMobileSheetOpen(true);
                                  }
                                }}
                                className="text-left text-[15px] font-semibold text-ink hover:text-[#1E6B43] line-clamp-2 cursor-pointer"
                              >
                                {item.title}
                              </button>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-soft)] px-2 py-0.5 text-[11px] font-medium text-muted whitespace-nowrap">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {item.timeAgo}
                              </span>
                            </div>

                            <p className="mt-0.5 text-[12px] text-muted">
                              Oleh{" "}
                              <strong className="font-medium text-ink">
                                {item.authorName}
                              </strong>{" "}
                              &bull; {item.community}
                            </p>

                            {/* Info Badges */}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#1E6B43] whitespace-nowrap">
                                Surplus: {item.surplusIngredient}
                              </span>
                              {item.sanitationComplete ? (
                                <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--bg-soft)] px-2.5 text-[11px] font-medium text-[var(--text-2)] whitespace-nowrap">
                                  Sanitasi: Lengkap
                                </span>
                              ) : null}
                              {item.partnerVerified ? (
                                <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--bg-soft)] px-2.5 text-[11px] font-medium text-[var(--text-2)] whitespace-nowrap">
                                  Mitra Terverifikasi
                                </span>
                              ) : null}
                              {item.needsPesticideCheck ? (
                                <span className="inline-flex h-[22px] items-center rounded-full bg-[#FFF1D6] px-2.5 text-[11px] font-semibold text-[#B45309] whitespace-nowrap">
                                  Perlu Cek Residu Pestisida
                                </span>
                              ) : null}
                              <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--bg-soft)] px-2.5 text-[11px] font-medium text-muted whitespace-nowrap">
                                {item.durationMinutes} Menit &bull; Hemat{" "}
                                {item.savingsPercent}%
                              </span>
                            </div>
                          </div>

                          {/* Card Footer Actions */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                            {isActive ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1E6B43] whitespace-nowrap">
                                <span
                                  className="h-2 w-2 rounded-full bg-[#1E6B43]"
                                  aria-hidden="true"
                                />
                                Sedang Diperiksa di Panel Kanan
                              </span>
                            ) : (
                              <span className="text-[11px] text-muted">
                                Klik judul untuk pratinjau
                              </span>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5">
                              <GlassButton
                                variant="outline"
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectReason("");
                                }}
                                className="h-[30px] px-2.5 text-[11px] text-[#D92D20] bg-[#FEE4E2]/40 whitespace-nowrap"
                              >
                                Tolak
                              </GlassButton>
                              <GlassButton
                                variant="outline"
                                onClick={() => {
                                  setSelectedId(item.id);
                                  if (window.innerWidth < 1024) {
                                    setMobileSheetOpen(true);
                                  }
                                }}
                                className="h-[30px] px-2.5 text-[11px] text-[#B45309] bg-[#FFF1D6]/50 whitespace-nowrap"
                              >
                                Minta Revisi
                              </GlassButton>
                              <GlassButton
                                variant="primary"
                                onClick={() => setApproveTarget(item)}
                                className="h-[30px] px-3 text-[11px] whitespace-nowrap"
                              >
                                Setujui
                              </GlassButton>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1 text-[12px] text-muted">
              <p>
                Menampilkan {filteredList.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1}
                &ndash;{Math.min(safePage * ITEMS_PER_PAGE, filteredList.length)}{" "}
                dari {filteredList.length} antrean moderasi
              </p>

              <div className="flex items-center gap-1.5">
                <GlassButton
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-[32px] px-2.5 text-[12px]"
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </GlassButton>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <GlassButton
                      key={page}
                      variant={safePage === page ? "primary" : "outline"}
                      onClick={() => setCurrentPage(page)}
                      className="h-[32px] min-w-[32px] px-2.5 text-[12px]"
                    >
                      {page}
                    </GlassButton>
                  )
                )}
                <GlassButton
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-[32px] px-2.5 text-[12px]"
                  aria-label="Halaman selanjutnya"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </GlassButton>
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Preview & Curation Panel (Desktop) */}
          <aside className="hidden lg:block sticky top-[68px] h-[calc(100dvh-84px)] rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            {selectedRecipe ? (
              <div key={selectedRecipe.id} className="h-full admin-fade-in">
                {renderPreviewPanel(selectedRecipe)}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-center text-[13px] text-muted">
                Pilih salah satu resep di sebelah kiri untuk melihat pratinjau.
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Mobile Fullscreen Sheet for Preview */}
      <GlassModal
        isOpen={mobileSheetOpen && Boolean(selectedRecipe)}
        onClose={() => setMobileSheetOpen(false)}
        maxWidthClass="max-w-lg"
        title="Pratinjau & Kurasi Resep"
      >
        {selectedRecipe ? renderPreviewPanel(selectedRecipe) : null}
      </GlassModal>

      {/* Approve ConfirmDialog */}
      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        onCancel={() => setApproveTarget(null)}
        onConfirm={handleApproveConfirm}
        title="Setujui & Terbitkan Resep?"
        description={`Resep "${approveTarget?.title ?? ""}" akan langsung tampil di katalog pengguna.`}
        confirmLabel="Ya, Terbitkan"
        variant="primary"
      />

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[55] flex flex-wrap items-center gap-2 rounded-full bg-[rgba(255,255,255,0.98)] dark:bg-[rgba(27,36,32,0.98)] border border-[var(--border)] px-4 py-2 shadow-[0_14px_34px_rgba(16,24,20,0.2)]">
          <span className="text-[12px] font-semibold text-[#1E6B43] whitespace-nowrap">
            {selectedIds.length} resep dipilih
          </span>
          <GlassButton
            variant="primary"
            onClick={() => setBulkAction("approve")}
            className="h-[30px] px-3 text-[11px]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Setujui Terpilih
          </GlassButton>
          <GlassButton
            variant="danger"
            onClick={() => setBulkAction("reject")}
            className="h-[30px] px-3 text-[11px]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Tolak Terpilih
          </GlassButton>
          <GlassButton
            variant="outline"
            onClick={() => {
              setSelectedIds([]);
              setBulkMode(false);
            }}
            className="h-[30px] px-3 text-[11px]"
          >
            Batal
          </GlassButton>
        </div>
      ) : null}

      {/* Bulk Moderation Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(bulkAction)}
        onCancel={() => setBulkAction(null)}
        onConfirm={handleBulkConfirm}
        title={
          bulkAction === "approve"
            ? `Setujui ${selectedIds.length} Resep Terpilih?`
            : `Tolak ${selectedIds.length} Resep Terpilih?`
        }
        description={
          bulkAction === "approve"
            ? "Seluruh resep yang dipilih akan diterbitkan ke katalog komunitas."
            : "Seluruh resep yang dipilih akan dipindahkan ke status Ditolak."
        }
        confirmLabel={
          bulkAction === "approve" ? "Ya, Setujui Semua" : "Ya, Tolak Semua"
        }
        variant={bulkAction === "approve" ? "primary" : "danger"}
      />

      {/* Reject Reason Modal */}
      <GlassModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        maxWidthClass="max-w-md"
        title="Tolak Pengajuan Resep"
        description={`Berikan alasan penolakan untuk "${rejectTarget?.title ?? ""}".`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setRejectTarget(null)}
              className="h-[36px] px-4 text-[13px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              variant="danger"
              disabled={!rejectReason.trim()}
              onClick={handleRejectConfirm}
              className="h-[36px] px-4 text-[13px]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Konfirmasi Tolak
            </GlassButton>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {REJECTION_TEMPLATES.map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => setRejectReason(tpl)}
                className="rounded-full bg-[var(--bg-soft)] border border-[var(--border)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-2)] hover:border-[#D92D20] cursor-pointer"
              >
                {tpl}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Tuliskan alasan penolakan yang jelas untuk kontributor..."
            className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-3 text-[13px] text-ink focus:ring-2 focus:ring-[#1E6B43]"
          />
        </div>
      </GlassModal>
    </div>
  );
}
