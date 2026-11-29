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
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassPopover } from "@/components/ui/GlassPopover";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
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
} from "@/lib/culinary-map-data";

const CulinaryMapCanvas = dynamic(
  () =>
    import("@/components/features/map/CulinaryMapCanvas").then(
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

export function CulinaryMapPage() {
  const { showToast } = useToast();

  const [provinces, setProvinces] =
    useState<ProvinceRecord[]>(INITIAL_PROVINCES);
  const [dishes, setDishes] = useState<CulinaryDishItem[]>(
    INITIAL_CULINARY_DISHES
  );
  const [selectedSlug, setSelectedSlug] = useState("jawa-timur");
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

  // Edit Province Form
  const selectedProvince =
    provinces.find((p) => p.slug === selectedSlug) ?? provinces[0];
  const [provCapital, setProvCapital] = useState(selectedProvince.capital);
  const [provDesc, setProvDesc] = useState(selectedProvince.description);

  // Add Dish Form
  const [newDishName, setNewDishName] = useState("");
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
    if (fromUrl && provinces.some((p) => p.slug === fromUrl)) {
      const raf = window.requestAnimationFrame(() => setSelectedSlug(fromUrl));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [provinces]);

  const selectProvince = (slug: string) => {
    setSelectedSlug(slug);
    setVisibleDishesCount(5);
    const prov = provinces.find((p) => p.slug === slug);
    if (prov) {
      setFlyToBounds(prov.bounds);
      setProvCapital(prov.capital);
      setProvDesc(prov.description);
      setNewDishCity(prov.capital);
      setNewDishLng(String(prov.center[0]));
      setNewDishLat(String(prov.center[1]));
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("provinsi", slug);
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
    setProvinces((prev) =>
      prev.map((p) =>
        p.slug === selectedSlug
          ? { ...p, capital: provCapital, description: provDesc }
          : p
      )
    );
    setEditProvinceOpen(false);
    showToast({
      message: `Data daerah ${selectedProvince.name} diperbarui.`,
      tone: "success",
    });
  };

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) {
      showToast({ message: "Nama olahan khas wajib diisi.", tone: "warning" });
      return;
    }

    const created: CulinaryDishItem = {
      id: `d-${Date.now()}`,
      name: newDishName.trim(),
      provinceSlug: selectedSlug,
      city: newDishCity.trim() || selectedProvince.capital,
      coordinates: [
        Number(newDishLng) || selectedProvince.center[0],
        Number(newDishLat) || selectedProvince.center[1],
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
                setProvCapital(selectedProvince.capital);
                setProvDesc(selectedProvince.description);
                setEditProvinceOpen(true);
              }}
              className="h-[34px] px-3.5 text-[12px] whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Daerah</span>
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

      {/* Main 2-Column Layout: Map (~62%) + Right Panel (~38%) */}
      <div
        className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(330px,1fr)] gap-4 items-start"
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
              setNewDishLng(String(lng));
              setNewDishLat(String(lat));
              setPickCoordMode(false);
              setAddDishOpen(true);
              showToast({
                message: `Koordinat dipilih: ${lat}, ${lng}`,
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

        {/* Right Sticky Panel: Data Daerah */}
        <aside className="sticky top-[68px] max-h-[calc(100dvh-84px)] overflow-y-auto admin-thin-scroll rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex h-[20px] items-center rounded-full bg-[var(--mint-100)] px-2 text-[10px] font-semibold text-[#1E6B43]">
                {provinceDishes.length} Olahan Terdaftar
              </span>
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

      {/* Modal: Edit Daerah */}
      <GlassModal
        isOpen={editProvinceOpen}
        onClose={() => setEditProvinceOpen(false)}
        maxWidthClass="max-w-md"
        title={`Edit Daerah: ${selectedProvince.name}`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setEditProvinceOpen(false)}
              className="h-[36px] px-4 text-[13px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              type="submit"
              form="edit-prov-form"
              variant="primary"
              className="h-[36px] px-4 text-[13px]"
            >
              Simpan Perubahan
            </GlassButton>
          </div>
        }
      >
        <form
          id="edit-prov-form"
          onSubmit={handleSaveProvince}
          className="space-y-3"
        >
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Ibu Kota Provinsi
            </label>
            <input
              type="text"
              value={provCapital}
              onChange={(e) => setProvCapital(e.target.value)}
              className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Deskripsi Wilayah
            </label>
            <textarea
              rows={3}
              value={provDesc}
              onChange={(e) => setProvDesc(e.target.value)}
              className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[13px] text-ink"
            />
          </div>
        </form>
      </GlassModal>

      {/* Modal: Tambah Olahan Khas */}
      <GlassModal
        isOpen={addDishOpen}
        onClose={() => setAddDishOpen(false)}
        maxWidthClass="max-w-md"
        title="Tambah Olahan Khas Daerah"
        description={`Tambahkan menu penyelamatan pangan di ${selectedProvince.name}.`}
        footer={
          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setAddDishOpen(false)}
              className="h-[36px] px-4 text-[13px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              type="submit"
              form="add-dish-form"
              variant="primary"
              className="h-[36px] px-4 text-[13px]"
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
              className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-medium text-ink mb-1">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                value={newDishCity}
                onChange={(e) => setNewDishCity(e.target.value)}
                className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-ink mb-1">
                Durasi (menit)
              </label>
              <input
                type="number"
                min="5"
                value={newDishDuration}
                onChange={(e) => setNewDishDuration(e.target.value)}
                className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
              />
            </div>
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
