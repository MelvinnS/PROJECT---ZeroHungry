"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Edit3,
  Info,
  ListFilter,
  MapPin,
  MoreVertical,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassPopover } from "@/components/admin/ui/GlassPopover";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { WilayahPicker } from "@/components/admin/ui/WilayahPicker";
import { CulinaryNewsPanel } from "@/components/admin/features/map/CulinaryNewsPanel";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import {
  getProvinceByCode,
  getProvinceBySlug,
  getRegencyByCode,
  type WilayahSelection,
} from "@/lib/admin/data/wilayah";
import {
  INITIAL_CULINARY_DISHES,
  INITIAL_PROVINCES,
  REGION_GROUPS,
  VERIFIED_PROVINCE_MIN_DISHES,
  dishesAdapter,
  getRegionBounds,
  provincesAdapter,
  searchProvincesAndIslands,
  type CulinaryDishItem,
  type ProvinceRecord,
  type RegionGroup,
} from "@/lib/admin/culinary-map-data";

const CulinaryMapCanvas = dynamic(
  () =>
    import("@/components/admin/features/map/CulinaryMapCanvas").then(
      (m) => m.CulinaryMapCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="admin-skeleton h-[360px] lg:h-[460px] w-full rounded-[16px] flex items-center justify-center text-xs text-muted">
        Menyiapkan kanvas peta Nusantara...
      </div>
    ),
  }
);

const DEFAULT_CULINARY_TRAITS = [
  "Seafood",
  "Fermentasi",
  "Pedas",
  "Santan",
  "Olahan Singkong",
  "Olahan Sagu",
  "Jajanan Pasar",
  "Kuliner Pesisir",
  "Kuliner Pegunungan",
  "Olahan Sisa Pangan",
];

export function CulinaryMapPage() {
  const { showToast } = useToast();
  const { ingredients: dbIngredients, addAuditLog } = useAdminStore();

  const [provinces, setProvinces] =
    useState<ProvinceRecord[]>(INITIAL_PROVINCES);
  const [dishes, setDishes] = useState<CulinaryDishItem[]>(
    INITIAL_CULINARY_DISHES
  );
  const [selectedSlug, setSelectedSlug] = useState("jawa-timur");
  const [rightTab, setRightTab] = useState<"berita" | "daerah">("berita");
  const [regionFilter, setRegionFilter] = useState<RegionGroup>("Jawa & Madura");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [flyToBounds, setFlyToBounds] = useState<
    [number, number, number, number] | null
  >(null);
  const [hoveredDishId, setHoveredDishId] = useState<string | null>(null);
  const [visibleDishesCount, setVisibleDishesCount] = useState(5);
  const [showListTable, setShowListTable] = useState(false);

  // Modals & Popovers
  const [allProvincesModalOpen, setAllProvincesModalOpen] = useState(false);
  const [modalProvinceSearch, setModalProvinceSearch] = useState("");
  const [editProvinceOpen, setEditProvinceOpen] = useState(false);
  const [addDishOpen, setAddDishOpen] = useState(false);
  const [pickCoordMode, setPickCoordMode] = useState(false);
  const [panelMenuAnchor, setPanelMenuAnchor] = useState<DOMRect | null>(null);
  const [panelMenuOpen, setPanelMenuOpen] = useState(false);
  const [deleteDishTarget, setDeleteDishTarget] =
    useState<CulinaryDishItem | null>(null);

  // Edit Province Form (Seluruh Indonesia via WilayahPicker, tanpa mengetik manual)
  const selectedProvince =
    provinces.find((p) => p.slug === selectedSlug) ?? provinces[0];
  const [editProvCode, setEditProvCode] = useState<string>(
    getProvinceBySlug(selectedProvince.slug)?.code ?? "35"
  );
  const [editStatus, setEditStatus] = useState<"empty" | "partial" | "full">(
    selectedProvince.status
  );
  const [traitOptions, setTraitOptions] = useState<string[]>(DEFAULT_CULINARY_TRAITS);
  const [selectedTraits, setSelectedTraits] = useState<string[]>([
    "Pedas",
    "Olahan Sisa Pangan",
  ]);
  const [newTraitText, setNewTraitText] = useState("");
  const [selectedCommodities, setSelectedCommodities] = useState<string[]>([]);
  const [manualDescMode, setManualDescMode] = useState(false);
  const [provDesc, setProvDesc] = useState(selectedProvince.description);
  const [editDirty, setEditDirty] = useState(false);
  const [editDiscardOpen, setEditDiscardOpen] = useState(false);

  const editProvMeta = useMemo(
    () => getProvinceByCode(editProvCode),
    [editProvCode]
  );

  const autoComposedDesc = useMemo(() => {
    const provName = editProvMeta?.name ?? selectedProvince.name;
    const regionName = editProvMeta?.region ?? "Nusantara";
    const traitsStr =
      selectedTraits.length > 0
        ? selectedTraits.join(", ")
        : "kuliner tradisional setempat";
    const commStr =
      selectedCommodities.length > 0
        ? selectedCommodities.join(", ")
        : "komoditas pangan lokal";
    return `Wilayah ${provName} (${regionName}) dikenal dengan kekhasan ${traitsStr}, dengan fokus penyelamatan komoditas surplus utama berupa ${commStr}.`;
  }, [editProvMeta, selectedProvince.name, selectedTraits, selectedCommodities]);

  // Add Dish Form
  const [newDishName, setNewDishName] = useState("");
  const [newDishWilayah, setNewDishWilayah] = useState<WilayahSelection>({
    provinceCode: getProvinceBySlug(selectedProvince.slug)?.code ?? "35",
    regencyCode: "",
    districtCode: "",
  });
  const [newDishCity, setNewDishCity] = useState(selectedProvince.capital);
  const [newDishLng, setNewDishLng] = useState(
    String(selectedProvince.center[0])
  );
  const [newDishLat, setNewDishLat] = useState(
    String(selectedProvince.center[1])
  );
  const [newDishDuration, setNewDishDuration] = useState("30");
  const [newDishSurplus, setNewDishSurplus] = useState("Sayur Pasar");
  const [newDishDesc, setNewDishDesc] = useState("");

  // Sync URL query ?provinsi= & adapter lokal
  useEffect(() => {
    let active = true;
    provincesAdapter.list().then((pList) => {
      if (active && pList.length > 0) setProvinces(pList);
    });
    dishesAdapter.list().then((dList) => {
      if (active && dList.length > 0) setDishes(dList);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("provinsi");
    if (!fromUrl) return;
    const byCode = getProvinceByCode(fromUrl);
    const targetSlug = byCode?.slug ?? fromUrl;
    if (provinces.some((p) => p.slug === targetSlug)) {
      const raf = window.requestAnimationFrame(() => {
        setSelectedSlug(targetSlug);
        setRightTab("daerah");
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [provinces]);

  const selectProvince = (slug: string, openDetailTab = false) => {
    setSelectedSlug(slug);
    setVisibleDishesCount(5);
    if (openDetailTab) setRightTab("daerah");
    const prov = provinces.find((p) => p.slug === slug);
    const meta = getProvinceBySlug(slug);
    if (prov) {
      setFlyToBounds(prov.bounds);
      setEditProvCode(meta?.code ?? prov.code);
      setEditStatus(prov.status);
      setProvDesc(prov.description);
      setManualDescMode(false);
      setEditDirty(false);
      setNewDishWilayah({
        provinceCode: meta?.code ?? prov.code,
        regencyCode: "",
        districtCode: "",
      });
      setNewDishCity(prov.capital);
      setNewDishLng(String(prov.center[0]));
      setNewDishLat(String(prov.center[1]));
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("provinsi", meta?.code ?? slug);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const filledProvincesCount = useMemo(
    () => provinces.filter((p) => p.status !== "empty").length,
    [provinces]
  );
  const filledPercent = Math.round(
    (filledProvincesCount / provinces.length) * 100
  );

  const provinceDishes = useMemo(
    () => dishes.filter((d) => d.provinceSlug === selectedSlug),
    [dishes, selectedSlug]
  );

  const searchSuggestions = useMemo(
    () => searchProvincesAndIslands(searchQuery, provinces).slice(0, 6),
    [searchQuery, provinces]
  );

  const popularProvinces = useMemo(
    () => provinces.filter((p) => p.isPopular),
    [provinces]
  );

  const handleSaveProvince = (e: React.FormEvent) => {
    e.preventDefault();
    const targetMeta = getProvinceByCode(editProvCode);
    const targetSlug = targetMeta?.slug ?? selectedSlug;
    const finalDesc = manualDescMode ? provDesc.trim() || autoComposedDesc : autoComposedDesc;
    const nextFocus =
      selectedCommodities.length > 0
        ? selectedCommodities.slice(0, 2).join(" & ")
        : selectedProvince.surplusFocus;

    const updatedList = provinces.map((p) =>
      p.slug === targetSlug
        ? {
            ...p,
            capital: targetMeta?.capital ?? p.capital,
            status: editStatus,
            description: finalDesc,
            surplusFocus: nextFocus,
          }
        : p
    );
    setProvinces(updatedList);
    void provincesAdapter.save(updatedList);
    setSelectedSlug(targetSlug);
    setEditDirty(false);
    setEditProvinceOpen(false);
    addAuditLog(
      "Memperbarui data daerah peta kuliner",
      `${targetMeta?.name ?? selectedProvince.name} (${editProvCode})`,
      "system"
    );
    showToast({
      message: `Data daerah ${targetMeta?.name ?? selectedProvince.name} diperbarui.`,
      tone: "success",
    });
  };

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) {
      showToast({ message: "Nama olahan khas wajib diisi.", tone: "warning" });
      return;
    }

    const dishProvMeta = getProvinceByCode(newDishWilayah.provinceCode);
    const dishRegMeta = getRegencyByCode(newDishWilayah.regencyCode);
    const targetSlug = dishProvMeta?.slug ?? selectedSlug;
    const targetProv =
      provinces.find((p) => p.slug === targetSlug) ?? selectedProvince;

    const created: CulinaryDishItem = {
      id: `d-${Date.now()}`,
      name: newDishName.trim(),
      provinceSlug: targetSlug,
      city: dishRegMeta?.name || newDishCity.trim() || targetProv.capital,
      coordinates: [
        Number(newDishLng) || targetProv.center[0],
        Number(newDishLat) || targetProv.center[1],
      ],
      durationMinutes: Number(newDishDuration) || 30,
      description:
        newDishDesc.trim() ||
        "Olahan pangan lokal berbasis bahan surplus komunitas.",
      surplusIngredients: newDishSurplus
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg",
    };

    const nextDishes = [created, ...dishes];
    const nextProvinces = provinces.map((p) =>
      p.slug === selectedSlug && p.status === "empty"
        ? { ...p, status: "partial" as const, surplusTonsPerMonth: 1.4 }
        : p
    );
    setDishes(nextDishes);
    setProvinces(nextProvinces);
    void dishesAdapter.save(nextDishes);
    void provincesAdapter.save(nextProvinces);
    setAddDishOpen(false);
    setNewDishName("");
    setNewDishDesc("");
    showToast({
      message: `"${created.name}" ditambahkan ke peta ${selectedProvince.name}!`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Peta Kuliner › Manajemen Wilayah & Resep Tradisi"
        sdgBadge={`${filledProvincesCount} dari ${provinces.length} Provinsi Terisi (${filledPercent}% Terdata)`}
        title="Manajemen Peta Kuliner Nusantara"
        description="Pemetaan wilayah geografis Indonesia untuk olahan pangan hemat limbah, volume surplus daerah, dan standar higienis lokal."
        rightSlot={
          <>
            <GlassButton
              variant="outline"
              onClick={() => {
                setEditProvCode(
                  getProvinceBySlug(selectedProvince.slug)?.code ??
                    selectedProvince.code
                );
                setEditStatus(selectedProvince.status);
                setProvDesc(selectedProvince.description);
                setManualDescMode(false);
                setEditDirty(false);
                setEditProvinceOpen(true);
              }}
              className="h-[34px] px-3.5 text-[12px] whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ubah Daerah</span>
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => setAddDishOpen(true)}
              className="h-[34px] px-3.5 text-[12px] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Olahan Khas</span>
            </GlassButton>
          </>
        }
      />

      {/* Search, Region Filter & Popular Province Quick Chips */}
      <div
        className="admin-enter rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-3.5 space-y-2.5"
        style={{ "--enter-index": 1 } as React.CSSProperties}
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSuggestOpen(true)}
              onBlur={() =>
                window.setTimeout(() => setSuggestOpen(false), 150)
              }
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSuggestOpen(true);
              }}
              placeholder="Cari provinsi atau pulau..."
              aria-label="Cari provinsi atau pulau"
              className="h-[34px] w-full rounded-full bg-[var(--bg-soft)] border border-[var(--border)] pl-9 pr-3 text-[13px] text-ink"
            />
            {suggestOpen && searchQuery.trim() ? (
              <ul className="glass-surface-lg absolute z-30 mt-1 w-full rounded-[14px] p-1">
                {searchSuggestions.length === 0 ? (
                  <li className="px-3 py-2 text-xs text-muted">
                    Provinsi tidak ditemukan.
                  </li>
                ) : (
                  searchSuggestions.map((prov) => (
                    <li key={prov.slug}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          selectProvince(prov.slug);
                          setSearchQuery(prov.name);
                          setSuggestOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-[12px] text-ink hover:bg-[var(--mint-100)] cursor-pointer"
                      >
                        <span className="font-semibold">{prov.name}</span>
                        <span className="text-[11px] text-muted">
                          {prov.capital} &bull; {prov.region}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </div>

          <GlassSelect
            value={regionFilter}
            onChange={(val) => {
              const reg = val as RegionGroup;
              setRegionFilter(reg);
              setFlyToBounds(getRegionBounds(reg, provinces));
            }}
            ariaLabel="Filter wilayah kepulauan"
            options={REGION_GROUPS.map((reg) => ({ value: reg, label: reg }))}
            className="h-[34px] rounded-full bg-[var(--bg-soft)] text-[12px] font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted mr-1">
            Akses Cepat Provinsi Populer:
          </span>
          {popularProvinces.map((prov) => (
            <GlassButton
              key={prov.slug}
              variant={selectedSlug === prov.slug ? "primary" : "outline"}
              onClick={() => selectProvince(prov.slug)}
              className="h-[26px] px-2.5 text-[11px] whitespace-nowrap"
            >
              {prov.name}
            </GlassButton>
          ))}
          <GlassButton
            variant="ghost"
            onClick={() => setAllProvincesModalOpen(true)}
            className="h-[26px] px-2.5 text-[11px] font-semibold text-[#1E6B43] whitespace-nowrap"
          >
            Semua ({provinces.length}) &rarr;
          </GlassButton>
        </div>
      </div>

      {/* Main 2-Column Layout: Map (~62%) + Right Tabbed Panel (~38%) */}
      <div
        className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,62fr)_minmax(330px,38fr)] gap-4 items-start"
        style={{ "--enter-index": 2 } as React.CSSProperties}
      >
        {/* Left: Real Interactive Map + Legend + Corridor Card */}
        <div className="space-y-3 min-w-0">
          <CulinaryMapCanvas
            provinces={provinces}
            dishes={dishes}
            selectedProvinceSlug={selectedSlug}
            hoveredDishId={hoveredDishId}
            pickMode={pickCoordMode}
            flyToBounds={flyToBounds}
            onSelectProvince={selectProvince}
            onSelectDish={(d) => selectProvince(d.provinceSlug)}
            onEditDish={(d) => {
              selectProvince(d.provinceSlug);
              setNewDishName(d.name);
              setNewDishCity(d.city);
              setNewDishLng(String(d.coordinates[0]));
              setNewDishLat(String(d.coordinates[1]));
              setNewDishDuration(String(d.durationMinutes));
              setNewDishSurplus(d.surplusIngredients.join(", "));
              setNewDishDesc(d.description);
              setAddDishOpen(true);
            }}
            onHoverDish={setHoveredDishId}
            onPickCoordinates={([lng, lat]) => {
              // Cari provinsi terdekat berdasarkan titik tengah koordinat
              let nearest = selectedProvince;
              let bestDist = Infinity;
              for (const p of provinces) {
                const dist =
                  Math.pow(p.center[0] - lng, 2) + Math.pow(p.center[1] - lat, 2);
                if (dist < bestDist) {
                  bestDist = dist;
                  nearest = p;
                }
              }
              const nearMeta = getProvinceBySlug(nearest.slug);
              setSelectedSlug(nearest.slug);
              setNewDishWilayah({
                provinceCode: nearMeta?.code ?? nearest.code,
                regencyCode: "",
                districtCode: "",
              });
              setNewDishCity(nearest.capital);
              setNewDishLng(String(lng));
              setNewDishLat(String(lat));
              setPickCoordMode(false);
              setAddDishOpen(true);
              showToast({
                message: `Koordinat dipilih (${nearest.name}): ${lat}, ${lng}`,
                tone: "success",
              });
            }}
          />

          {/* Legend & List Accessibility Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#1E6B43]" />
                Provinsi Terpilih
              </span>
              <span
                className="inline-flex items-center gap-1.5 font-medium text-ink"
                title={`Provinsi Terisi / Terdata Penuh = memiliki minimal ${VERIFIED_PROVINCE_MIN_DISHES} olahan khas terverifikasi`}
              >
                <span className="h-2.5 w-2.5 rounded-sm bg-[#9BF5A8]" />
                Terdata Penuh
                <Info
                  className="h-3 w-3 text-muted"
                  aria-label={`Provinsi Terisi memiliki minimal ${VERIFIED_PROVINCE_MIN_DISHES} olahan khas terverifikasi`}
                />
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-muted">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#CBD5D0]" />
                Sebagian / Belum
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowListTable((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
            >
              <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
              {showListTable
                ? "Sembunyikan daftar aksesibilitas"
                : "Tampilkan sebagai daftar"}
            </button>
          </div>

          {showListTable ? (
            <div className="max-h-60 overflow-y-auto rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] p-3">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border)] text-muted">
                    <th className="py-1.5">Provinsi</th>
                    <th className="py-1.5">Ibu Kota</th>
                    <th className="py-1.5">Surplus/Bln</th>
                    <th className="py-1.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {provinces.map((p) => (
                    <tr key={p.slug}>
                      <td className="py-1.5 font-medium text-ink">{p.name}</td>
                      <td className="py-1.5 text-muted">{p.capital}</td>
                      <td className="py-1.5">{p.surplusTonsPerMonth} Ton</td>
                      <td className="py-1.5 text-right">
                        <button
                          type="button"
                          onClick={() => selectProvince(p.slug)}
                          className="font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                        >
                          Pilih
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* Java Corridor Card with Sparkline */}
          <div className="rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                Target Reduksi Food Loss Koridor Jawa
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-bold text-ink tabular-nums">
                  148.6 Ton
                </span>
                <span className="text-[12px] text-muted">
                  Pangan terselamatkan Q1
                </span>
              </div>
            </div>
            <svg
              viewBox="0 0 120 36"
              className="h-9 w-28 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M 4 30 L 28 24 L 52 26 L 76 14 L 100 10 L 116 4"
                fill="none"
                stroke="#1E6B43"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Right Sticky Tabbed Panel: Berita Terkini (default) & Data Daerah */}
        <aside className="sticky top-[68px] max-h-[calc(100dvh-84px)] overflow-y-auto admin-thin-scroll rounded-[16px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-3.5">
          <div
            role="tablist"
            aria-label="Panel kanan peta kuliner"
            className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--bg-soft)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "berita"}
              onClick={() => setRightTab("berita")}
              className={`h-[30px] rounded-[8px] text-[12px] font-semibold cursor-pointer transition-colors ${
                rightTab === "berita"
                  ? "bg-[var(--bg-card)] text-[#1E6B43] shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Berita Terkini
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "daerah"}
              onClick={() => setRightTab("daerah")}
              className={`h-[30px] rounded-[8px] text-[12px] font-semibold cursor-pointer transition-colors truncate px-2 ${
                rightTab === "daerah"
                  ? "bg-[var(--bg-card)] text-[#1E6B43] shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              Data Daerah
            </button>
          </div>

          {rightTab === "berita" ? (
            <CulinaryNewsPanel selectedProvinceName={selectedProvince.name} />
          ) : (
            <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex h-[20px] items-center rounded-full bg-[var(--mint-100)] px-2 text-[10px] font-semibold text-[#1E6B43]">
                  {provinceDishes.length} Olahan Terdaftar
                </span>
                <span className="inline-flex h-[20px] items-center rounded-full bg-[var(--bg-soft)] border border-[var(--border)] px-2 text-[10px] font-medium text-muted">
                  Data contoh
                </span>
              </div>
              <h2 className="mt-1.5 text-[16px] font-bold text-ink">
                Data Daerah: {selectedProvince.name}
              </h2>
              <p className="text-[11px] text-muted">
                Ibu Kota: {selectedProvince.capital} &bull; Kode Wilayah:{" "}
                {selectedProvince.code}
              </p>
            </div>

            <GlassButton
              variant="icon"
              onClick={(e) => {
                setPanelMenuAnchor(e.currentTarget.getBoundingClientRect());
                setPanelMenuOpen((v) => !v);
              }}
              aria-label="Opsi daerah"
              className="h-8 w-8 shrink-0"
            >
              <MoreVertical className="h-4 w-4" />
            </GlassButton>
          </div>

          <p className="text-[12px] text-[var(--text-2)] leading-relaxed">
            {selectedProvince.description}
          </p>

          {/* 3 Uniform Stat Cards */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5">
              <p className="text-[10px] text-muted">Olahan</p>
              <p className="mt-0.5 text-[14px] font-bold text-ink tabular-nums">
                {provinceDishes.length} Menu
              </p>
              <p className="text-[10px] text-[#1E6B43] font-semibold truncate">
                +3 bln ini
              </p>
            </div>
            <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5">
              <p className="text-[10px] text-muted">Surplus Pangan</p>
              <p className="mt-0.5 text-[14px] font-bold text-ink tabular-nums">
                {selectedProvince.surplusTonsPerMonth} Ton/Bln
              </p>
              <p className="text-[10px] text-muted truncate">
                {selectedProvince.surplusFocus}
              </p>
            </div>
            <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5">
              <p className="text-[10px] text-muted">Higienis SOP</p>
              <p className="mt-0.5 text-[14px] font-bold text-[#1E6B43] tabular-nums">
                {selectedProvince.sopCompliancePercent}%
              </p>
              <p className="text-[10px] text-muted truncate">Standar BPOM</p>
            </div>
          </div>

          {/* Dish List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-ink">
                Daftar Olahan Khas &amp; Penyelamatan
              </h3>
              <span className="text-[11px] text-muted whitespace-nowrap">
                {Math.min(visibleDishesCount, provinceDishes.length)} dari{" "}
                {provinceDishes.length}
              </span>
            </div>

            {provinceDishes.length === 0 ? (
              <div className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-6 text-center space-y-2.5">
                <Sparkles className="mx-auto h-5 w-5 text-[#1E6B43]" />
                <p className="text-[13px] font-semibold text-ink">
                  Belum ada olahan terdata di {selectedProvince.name}
                </p>
                <GlassButton
                  variant="primary"
                  onClick={() => setAddDishOpen(true)}
                  className="h-[32px] px-3.5 text-[12px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Olahan Khas
                </GlassButton>
              </div>
            ) : (
              <ul className="space-y-2">
                {provinceDishes.slice(0, visibleDishesCount).map((dish) => (
                  <li
                    key={dish.id}
                    onMouseEnter={() => setHoveredDishId(dish.id)}
                    onMouseLeave={() => setHoveredDishId(null)}
                    className={`rounded-[12px] bg-[var(--bg-soft)] border p-2.5 flex gap-2.5 transition-all ${
                      hoveredDishId === dish.id
                        ? "border-[#1E6B43] shadow-sm"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dish.photoUrl}
                      alt={dish.name}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover border border-[var(--border)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <p className="text-[12px] font-semibold text-ink line-clamp-1">
                          {dish.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => setDeleteDishTarget(dish)}
                          aria-label={`Hapus ${dish.name}`}
                          className="text-muted hover:text-[#D92D20] cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-muted line-clamp-2 mt-0.5">
                        {dish.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                        <span className="inline-flex items-center gap-0.5 text-muted">
                          <MapPin className="h-3 w-3 text-[#1E6B43]" />
                          {dish.city} &bull; {dish.durationMinutes} mnt
                        </span>
                        {dish.surplusIngredients.slice(0, 2).map((ing) => (
                          <span
                            key={ing}
                            className="rounded-full bg-[var(--mint-100)] px-2 py-0.5 font-semibold text-[#1E6B43]"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {visibleDishesCount < provinceDishes.length ? (
              <GlassButton
                variant="outline"
                onClick={() => setVisibleDishesCount((c) => c + 5)}
                className="h-[32px] w-full text-[12px]"
              >
                Muat lebih banyak
              </GlassButton>
            ) : null}
          </div>
            </div>
          )}
        </aside>
      </div>

      {/* Popover Menu Daerah */}
      <GlassPopover
        isOpen={panelMenuOpen}
        onClose={() => setPanelMenuOpen(false)}
        anchorRect={panelMenuAnchor}
        align="right"
        widthClass="w-48"
      >
        <div className="space-y-1 text-[12px]">
          <button
            type="button"
            onClick={() => {
              setPanelMenuOpen(false);
              setEditProvinceOpen(true);
            }}
            className="flex w-full h-[32px] items-center rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            Edit data daerah
          </button>
          <button
            type="button"
            onClick={() => {
              setPanelMenuOpen(false);
              setFlyToBounds(selectedProvince.bounds);
            }}
            className="flex w-full h-[32px] items-center rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            Lihat di peta
          </button>
        </div>
      </GlassPopover>

      {/* Modal: Semua 38 Provinsi */}
      <GlassModal
        isOpen={allProvincesModalOpen}
        onClose={() => setAllProvincesModalOpen(false)}
        maxWidthClass="max-w-lg"
        title={`Semua ${provinces.length} Provinsi Indonesia`}
        description="Pilih provinsi untuk melihat detail olahan dan memusatkan peta."
      >
        <div className="space-y-3">
          <input
            type="search"
            value={modalProvinceSearch}
            onChange={(e) => setModalProvinceSearch(e.target.value)}
            placeholder="Cari nama provinsi atau ibu kota..."
            className="h-[36px] w-full rounded-full bg-[var(--bg-soft)] border border-[var(--border)] px-3.5 text-[13px] text-ink"
          />
          <ul className="max-h-72 overflow-y-auto divide-y divide-[var(--border)]">
            {searchProvincesAndIslands(modalProvinceSearch, provinces).map(
              (p) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      selectProvince(p.slug);
                      setAllProvincesModalOpen(false);
                    }}
                    className="flex w-full items-center justify-between py-2.5 px-2 text-left text-[13px] hover:bg-[var(--bg-soft)] rounded-lg cursor-pointer"
                  >
                    <span className="font-semibold text-ink">{p.name}</span>
                    <span className="text-[11px] text-muted">
                      {p.capital} &bull; {p.region}
                    </span>
                  </button>
                </li>
              )
            )}
          </ul>
        </div>
      </GlassModal>

      {/* Modal: Edit Daerah (Seluruh Indonesia via WilayahPicker, tanpa mengetik manual) */}
      <GlassModal
        isOpen={editProvinceOpen}
        onClose={() => {
          if (editDirty) setEditDiscardOpen(true);
          else setEditProvinceOpen(false);
        }}
        maxWidthClass="max-w-lg"
        title={`Edit Daerah: ${editProvMeta?.name ?? selectedProvince.name}`}
        description="Pilih provinsi di seluruh Indonesia; ibu kota, kode wilayah, dan region terisi otomatis."
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => {
                if (editDirty) setEditDiscardOpen(true);
                else setEditProvinceOpen(false);
              }}
              className="h-[34px] px-4 text-[12.5px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              type="submit"
              form="edit-prov-form"
              variant="primary"
              className="h-[34px] px-4 text-[12.5px]"
            >
              Simpan Perubahan
            </GlassButton>
          </div>
        }
      >
        <form
          id="edit-prov-form"
          onSubmit={handleSaveProvince}
          className="space-y-3 text-[12px]"
        >
          <div>
            <label className="block text-[11.5px] font-semibold text-ink mb-1">
              Provinsi (38 Provinsi Indonesia)
            </label>
            <WilayahPicker
              mode="single"
              value={{ provinceCode: editProvCode, regencyCode: "" }}
              onChange={(sel) => {
                if (!sel.provinceCode) return;
                setEditProvCode(sel.provinceCode);
                const meta = getProvinceByCode(sel.provinceCode);
                const existing = provinces.find((p) => p.slug === meta?.slug);
                if (existing) {
                  setEditStatus(existing.status);
                  setProvDesc(existing.description);
                }
                setEditDirty(true);
              }}
              showRegency={false}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-[11.5px]">
            <div>
              <p className="text-[10.5px] text-muted">Ibu Kota</p>
              <p className="font-semibold text-ink truncate">
                {editProvMeta?.capital ?? selectedProvince.capital}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-muted">Kode Kemendagri</p>
              <p className="font-semibold text-ink tabular-nums">
                {editProvCode}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-muted">Pulau / Region</p>
              <p className="font-semibold text-ink truncate">
                {editProvMeta?.region ?? "Nusantara"}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink mb-1">
              Status Keterdataan
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "empty", label: "Belum Terdata" },
                  { id: "partial", label: "Sebagian" },
                  { id: "full", label: "Terdata Penuh" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setEditStatus(st.id);
                    setEditDirty(true);
                  }}
                  className={`h-[32px] rounded-[8px] border text-[11.5px] font-semibold cursor-pointer ${
                    editStatus === st.id
                      ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#14532D]"
                      : "border-[var(--border)] bg-[var(--bg-soft)] text-muted"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink mb-1">
              Kekhasan Kuliner (Pilihan Ganda)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {traitOptions.map((trait) => {
                const active = selectedTraits.includes(trait);
                return (
                  <button
                    key={trait}
                    type="button"
                    onClick={() => {
                      setSelectedTraits((prev) =>
                        prev.includes(trait)
                          ? prev.filter((t) => t !== trait)
                          : [...prev, trait]
                      );
                      setEditDirty(true);
                    }}
                    className={`h-[26px] rounded-full px-2.5 text-[11px] font-semibold cursor-pointer ${
                      active
                        ? "bg-[#1E6B43] text-white"
                        : "bg-[var(--bg-soft)] border border-[var(--border)] text-ink"
                    }`}
                  >
                    {trait}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-1.5">
              <input
                type="text"
                value={newTraitText}
                onChange={(e) => setNewTraitText(e.target.value)}
                placeholder="Tambah kekhasan baru..."
                className="h-[30px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[11.5px] text-ink"
              />
              <GlassButton
                type="button"
                variant="outline"
                onClick={() => {
                  const t = newTraitText.trim();
                  if (t.length < 2) return;
                  if (!traitOptions.includes(t)) {
                    setTraitOptions((prev) => [...prev, t]);
                  }
                  if (!selectedTraits.includes(t)) {
                    setSelectedTraits((prev) => [...prev, t]);
                  }
                  setNewTraitText("");
                  setEditDirty(true);
                }}
                className="h-[30px] px-2.5 text-[11px]"
              >
                + Tambah
              </GlassButton>
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-ink mb-1">
              Komoditas Surplus Utama (dari Database Bahan)
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto admin-thin-scroll">
              {dbIngredients.slice(0, 14).map((ing) => {
                const active = selectedCommodities.includes(ing.name);
                return (
                  <button
                    key={ing.id}
                    type="button"
                    onClick={() => {
                      setSelectedCommodities((prev) =>
                        prev.includes(ing.name)
                          ? prev.filter((x) => x !== ing.name)
                          : [...prev, ing.name]
                      );
                      setEditDirty(true);
                    }}
                    className={`h-[24px] rounded-full px-2.5 text-[11px] font-medium cursor-pointer ${
                      active
                        ? "bg-[var(--mint-100)] text-[#14532D] font-semibold border border-[#1E6B43]"
                        : "bg-[var(--bg-soft)] border border-[var(--border)] text-muted"
                    }`}
                  >
                    {ing.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11.5px] font-semibold text-ink">
                Deskripsi Wilayah (Otomatis dari Pilihan)
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!manualDescMode) setProvDesc(autoComposedDesc);
                  setManualDescMode((v) => !v);
                }}
                className="text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
              >
                {manualDescMode ? "Gunakan otomatis" : "Ubah teks"}
              </button>
            </div>
            {manualDescMode ? (
              <textarea
                rows={3}
                value={provDesc}
                onChange={(e) => {
                  setProvDesc(e.target.value);
                  setEditDirty(true);
                }}
                className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[12px] text-ink"
              />
            ) : (
              <p className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-[12px] text-[var(--text-2)] leading-relaxed">
                {autoComposedDesc}
              </p>
            )}
          </div>
        </form>
      </GlassModal>

      <ConfirmDialog
        isOpen={editDiscardOpen}
        onCancel={() => setEditDiscardOpen(false)}
        onConfirm={() => {
          setEditDiscardOpen(false);
          setEditDirty(false);
          setEditProvinceOpen(false);
        }}
        title="Buang Perubahan Edit Daerah?"
        description="Ada perubahan data daerah yang belum disimpan."
        confirmLabel="Buang Perubahan"
        variant="danger"
      />

      {/* Modal: Tambah Olahan Khas */}
      <GlassModal
        isOpen={addDishOpen}
        onClose={() => setAddDishOpen(false)}
        maxWidthClass="max-w-lg"
        title="Tambah Olahan Khas Daerah"
        description="Pilih wilayah menggunakan WilayahPicker atau klik titik pada peta untuk koordinat."
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setAddDishOpen(false)}
              className="h-[34px] px-4 text-[12.5px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              type="submit"
              form="add-dish-form"
              variant="primary"
              className="h-[34px] px-4 text-[12.5px]"
            >
              Simpan ke Peta
            </GlassButton>
          </div>
        }
      >
        <form
          id="add-dish-form"
          onSubmit={handleAddDish}
          className="space-y-3"
        >
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Nama Olahan Khas
            </label>
            <input
              type="text"
              required
              value={newDishName}
              onChange={(e) => setNewDishName(e.target.value)}
              placeholder="Contoh: Rujak Cingur Hemat"
              className="h-[34px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[12.5px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Daerah Asal (Kode Kemendagri)
            </label>
            <WilayahPicker
              mode="single"
              value={newDishWilayah}
              onChange={(sel) => {
                setNewDishWilayah(sel);
                const reg = getRegencyByCode(sel.regencyCode);
                const prov = getProvinceByCode(sel.provinceCode);
                if (reg) setNewDishCity(reg.name);
                else if (prov) setNewDishCity(prov.capital);
              }}
              showRegency
              compact
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Durasi Pengolahan (menit)
            </label>
            <input
              type="number"
              min="5"
              value={newDishDuration}
              onChange={(e) => setNewDishDuration(e.target.value)}
              className="h-[34px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[12.5px] text-ink tabular-nums"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[12px] font-medium text-ink">
                Koordinat (Lng, Lat)
              </label>
              <button
                type="button"
                onClick={() => {
                  setAddDishOpen(false);
                  setPickCoordMode(true);
                  showToast({
                    message: "Klik titik pada peta untuk mengambil koordinat.",
                    tone: "info",
                  });
                }}
                className="text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
              >
                Pilih di Peta
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newDishLng}
                onChange={(e) => setNewDishLng(e.target.value)}
                aria-label="Longitude"
                className="h-[34px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[12px] text-ink tabular-nums"
              />
              <input
                type="text"
                value={newDishLat}
                onChange={(e) => setNewDishLat(e.target.value)}
                aria-label="Latitude"
                className="h-[34px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[12px] text-ink tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Bahan Surplus (pisahkan koma)
            </label>
            <input
              type="text"
              value={newDishSurplus}
              onChange={(e) => setNewDishSurplus(e.target.value)}
              className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              rows={2}
              value={newDishDesc}
              onChange={(e) => setNewDishDesc(e.target.value)}
              className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[13px] text-ink"
            />
          </div>
        </form>
      </GlassModal>

      <ConfirmDialog
        isOpen={Boolean(deleteDishTarget)}
        onCancel={() => setDeleteDishTarget(null)}
        onConfirm={() => {
          if (!deleteDishTarget) return;
          const removed = deleteDishTarget;
          setDishes((prev) => prev.filter((d) => d.id !== removed.id));
          setDeleteDishTarget(null);
          showToast({
            message: `"${removed.name}" dihapus dari peta.`,
            tone: "warning",
          });
        }}
        title="Hapus Olahan Khas?"
        description={`"${deleteDishTarget?.name ?? ""}" akan dihapus dari peta ${selectedProvince.name}.`}
        confirmLabel="Hapus"
        variant="danger"
      />
    </div>
  );
}
