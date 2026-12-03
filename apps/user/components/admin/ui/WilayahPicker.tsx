"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, MapPin, Search, X } from "lucide-react";
import {
  WILAYAH_PROVINCES,
  WILAYAH_REGIONS,
  getProvinceByCode,
  getProvincesByRegion,
  getRegenciesByProvince,
  getRegencyByCode,
  loadDistrictsByRegency,
  type WilayahDistrict,
  type WilayahRegion,
  type WilayahSelection,
} from "@/lib/admin/data/wilayah";

export interface PickerOption {
  value: string;
  label: string;
  sublabel?: string;
  group?: string;
}

interface SearchableVirtualSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: PickerOption[];
  placeholder: string;
  searchPlaceholder: string;
  ariaLabel: string;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

const ITEM_HEIGHT = 36;
const VISIBLE_ITEMS = 8;

function SearchableVirtualSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  ariaLabel,
  disabled = false,
  loading = false,
  className = "",
}: SearchableVirtualSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.sublabel?.toLowerCase().includes(q) ?? false) ||
        (o.group?.toLowerCase().includes(q) ?? false)
    );
  }, [options, query]);

  const openPopover = () => {
    if (disabled) return;
    const r = triggerRef.current?.getBoundingClientRect() ?? null;
    setRect(r);
    setQuery("");
    setScrollTop(0);
    const curIdx = Math.max(
      0,
      options.findIndex((o) => o.value === value)
    );
    setActiveIdx(curIdx);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onResize = () => {
      setRect(triggerRef.current?.getBoundingClientRect() ?? null);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[activeIdx];
      if (item) {
        onChange(item.value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
  };

  const totalHeight = filtered.length * ITEM_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - 2);
  const endIdx = Math.min(
    filtered.length,
    startIdx + VISIBLE_ITEMS + 5
  );
  const visibleSlice = filtered.slice(startIdx, endIdx);

  const popoverStyle: React.CSSProperties = useMemo(() => {
    if (!rect || typeof window === "undefined") return { top: 0, left: 0 };
    const width = Math.min(Math.max(rect.width, 240), 340);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estHeight = 310;
    const top =
      spaceBelow >= estHeight || spaceBelow >= rect.top
        ? rect.bottom + 6
        : Math.max(8, rect.top - estHeight - 6);
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - width - 8
    );
    return { position: "fixed", top, left, width, zIndex: 120 };
  }, [rect]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => (open ? setOpen(false) : openPopover())}
        className={`flex h-[34px] w-full items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-left text-[12.5px] transition-colors ${
          disabled
            ? "cursor-not-allowed opacity-55"
            : "cursor-pointer hover:border-[#1E6B43]/50 focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/30"
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-ink">
          {selected ? (
            <span className="font-medium">{selected.label}</span>
          ) : (
            <span className="text-muted">{placeholder}</span>
          )}
        </span>
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted" />
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              style={popoverStyle}
              onKeyDown={handleKeyDown}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[0_16px_40px_rgba(15,23,20,0.18)] overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIdx(0);
                    setScrollTop(0);
                    if (listRef.current) listRef.current.scrollTop = 0;
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full bg-transparent text-[12px] text-ink placeholder:text-muted focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian"
                    className="text-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div
                ref={listRef}
                role="listbox"
                aria-label={ariaLabel}
                onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
                style={{ maxHeight: VISIBLE_ITEMS * ITEM_HEIGHT }}
                className="overflow-y-auto admin-thin-scroll"
              >
                {filtered.length === 0 ? (
                  <div className="px-3 py-6 text-center text-[12px] text-muted">
                    Tidak ada wilayah yang cocok.
                  </div>
                ) : (
                  <div style={{ height: totalHeight, position: "relative" }}>
                    {visibleSlice.map((opt, idx) => {
                      const realIdx = startIdx + idx;
                      const isSel = opt.value === value;
                      const isAct = realIdx === activeIdx;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSel}
                          onMouseEnter={() => setActiveIdx(realIdx)}
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                            triggerRef.current?.focus();
                          }}
                          style={{
                            position: "absolute",
                            top: realIdx * ITEM_HEIGHT,
                            left: 0,
                            right: 0,
                            height: ITEM_HEIGHT,
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 text-left text-[12px] cursor-pointer transition-colors ${
                            isSel
                              ? "bg-[var(--mint-100)] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
                              : isAct
                              ? "bg-[var(--bg-soft)] text-ink"
                              : "text-ink hover:bg-[var(--bg-soft)]"
                          }`}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {opt.label}
                            {opt.sublabel ? (
                              <span className="ml-1.5 text-[10.5px] text-muted">
                                {opt.sublabel}
                              </span>
                            ) : null}
                          </span>
                          {isSel ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6B43] dark:text-[#9BF5A8]" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export interface WilayahPickerSingleProps {
  mode?: "single";
  value: WilayahSelection;
  onChange: (next: WilayahSelection) => void;
  showRegion?: boolean;
  showRegency?: boolean;
  showDistrict?: boolean;
  compact?: boolean;
  className?: string;
}

export interface WilayahPickerMultiProps {
  mode: "multi";
  selectedProvinceCodes: string[];
  onChangeProvinces: (codes: string[]) => void;
  placeholder?: string;
  hideChips?: boolean;
  className?: string;
}

export type WilayahPickerProps =
  | WilayahPickerSingleProps
  | WilayahPickerMultiProps;

export function WilayahPicker(props: WilayahPickerProps) {
  if (props.mode === "multi") {
    return <WilayahMultiFilter {...props} />;
  }
  return <WilayahSinglePicker {...props} />;
}

function WilayahSinglePicker({
  value,
  onChange,
  showRegion = false,
  showRegency = true,
  showDistrict = false,
  compact = false,
  className = "",
}: WilayahPickerSingleProps) {
  const [districtState, setDistrictState] = useState<{
    regencyCode: string;
    items: WilayahDistrict[];
  }>({ regencyCode: "", items: [] });

  const activeRegion =
    value.region ||
    (value.provinceCode
      ? getProvinceByCode(value.provinceCode)?.region ?? ""
      : "");

  const loadingDistricts = Boolean(
    showDistrict &&
      value.regencyCode &&
      districtState.regencyCode !== value.regencyCode
  );
  const districts =
    showDistrict &&
    value.regencyCode &&
    districtState.regencyCode === value.regencyCode
      ? districtState.items
      : [];

  useEffect(() => {
    if (!showDistrict || !value.regencyCode) return;
    let active = true;
    const code = value.regencyCode;
    loadDistrictsByRegency(code).then((list) => {
      if (!active) return;
      setDistrictState({ regencyCode: code, items: list });
    });
    return () => {
      active = false;
    };
  }, [showDistrict, value.regencyCode]);

  const regionOptions: PickerOption[] = useMemo(
    () => [
      { value: "", label: "Semua Region (7)" },
      ...WILAYAH_REGIONS.map((r) => ({ value: r, label: r })),
    ],
    []
  );

  const provinceOptions: PickerOption[] = useMemo(() => {
    const list = getProvincesByRegion(activeRegion as WilayahRegion | "");
    return list.map((p) => ({
      value: p.code,
      label: p.name,
      sublabel: `${p.code} • ${p.region}`,
      group: p.region,
    }));
  }, [activeRegion]);

  const regencyOptions: PickerOption[] = useMemo(() => {
    if (!value.provinceCode) return [];
    return getRegenciesByProvince(value.provinceCode).map((r) => ({
      value: r.code,
      label: r.name,
      sublabel: r.code,
    }));
  }, [value.provinceCode]);

  const districtOptions: PickerOption[] = useMemo(
    () =>
      districts.map((d) => ({
        value: d.code,
        label: d.name,
        sublabel: d.code,
      })),
    [districts]
  );

  const hasAny = Boolean(
    value.region || value.provinceCode || value.regencyCode || value.districtCode
  );

  const gridCols = compact
    ? "grid-cols-1 sm:grid-cols-2"
    : showRegion && showRegency && showDistrict
    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
    : showRegency && showDistrict
    ? "grid-cols-1 sm:grid-cols-3"
    : showRegency
    ? "grid-cols-1 sm:grid-cols-2"
    : "grid-cols-1";

  return (
    <div className={`space-y-2 ${className}`}>
      <div className={`grid gap-2 ${gridCols}`}>
        {showRegion ? (
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">
              Region
            </label>
            <SearchableVirtualSelect
              value={activeRegion}
              onChange={(reg) =>
                onChange({
                  region: reg as WilayahRegion | "",
                  provinceCode: "",
                  regencyCode: "",
                  districtCode: "",
                })
              }
              options={regionOptions}
              placeholder="Pilih region..."
              searchPlaceholder="Cari region..."
              ariaLabel="Pilih region Indonesia"
            />
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-[11.5px] font-medium text-muted">
            Provinsi (38)
          </label>
          <SearchableVirtualSelect
            value={value.provinceCode}
            onChange={(provCode) => {
              const prov = getProvinceByCode(provCode);
              onChange({
                region: prov?.region ?? activeRegion,
                provinceCode: provCode,
                regencyCode: "",
                districtCode: "",
              });
            }}
            options={provinceOptions}
            placeholder="Pilih provinsi..."
            searchPlaceholder="Cari 38 provinsi atau kode..."
            ariaLabel="Pilih provinsi Indonesia"
          />
        </div>

        {showRegency ? (
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">
              Kabupaten / Kota
            </label>
            <SearchableVirtualSelect
              value={value.regencyCode}
              onChange={(regCode) =>
                onChange({
                  ...value,
                  regencyCode: regCode,
                  districtCode: "",
                })
              }
              options={regencyOptions}
              disabled={!value.provinceCode}
              placeholder={
                value.provinceCode
                  ? "Pilih kabupaten/kota..."
                  : "Pilih provinsi dulu"
              }
              searchPlaceholder="Cari kabupaten/kota..."
              ariaLabel="Pilih kabupaten atau kota"
            />
          </div>
        ) : null}

        {showDistrict ? (
          <div>
            <label className="mb-1 block text-[11.5px] font-medium text-muted">
              Kecamatan
            </label>
            <SearchableVirtualSelect
              value={value.districtCode ?? ""}
              onChange={(distCode) =>
                onChange({
                  ...value,
                  districtCode: distCode,
                })
              }
              options={districtOptions}
              disabled={!value.regencyCode}
              loading={loadingDistricts}
              placeholder={
                value.regencyCode
                  ? loadingDistricts
                    ? "Memuat kecamatan..."
                    : "Pilih kecamatan..."
                  : "Pilih kab/kota dulu"
              }
              searchPlaceholder="Cari kecamatan..."
              ariaLabel="Pilih kecamatan"
            />
          </div>
        ) : null}
      </div>

      {hasAny ? (
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-[#1E6B43]" />
            {value.regencyCode
              ? `${getRegencyByCode(value.regencyCode)?.name ?? ""}, `
              : ""}
            {value.provinceCode
              ? `${getProvinceByCode(value.provinceCode)?.name ?? ""} (${value.provinceCode})`
              : activeRegion}
          </span>
          <button
            type="button"
            onClick={() =>
              onChange({
                region: "",
                provinceCode: "",
                regencyCode: "",
                districtCode: "",
              })
            }
            className="shrink-0 font-semibold text-[#1E6B43] hover:underline cursor-pointer"
          >
            Hapus pilihan
          </button>
        </div>
      ) : null}
    </div>
  );
}

function WilayahMultiFilter({
  selectedProvinceCodes,
  onChangeProvinces,
  placeholder = "Semua wilayah",
  hideChips = false,
  className = "",
}: WilayahPickerMultiProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [regionTab, setRegionTab] = useState<WilayahRegion | "ALL">("ALL");
  const [rect, setRect] = useState<DOMRect | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredProvinces = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WILAYAH_PROVINCES.filter((p) => {
      if (regionTab !== "ALL" && p.region !== regionTab) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.includes(q) ||
        p.capital.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q)
      );
    });
  }, [query, regionTab]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggleCode = (code: string) => {
    if (selectedProvinceCodes.includes(code)) {
      onChangeProvinces(selectedProvinceCodes.filter((c) => c !== code));
    } else {
      onChangeProvinces([...selectedProvinceCodes, code]);
    }
  };

  const popoverStyle: React.CSSProperties = useMemo(() => {
    if (!rect || typeof window === "undefined") return { top: 0, left: 0 };
    const width = 320;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const top = Math.min(rect.bottom + 6, window.innerHeight - 360);
    return { position: "fixed", top: Math.max(8, top), left, width, zIndex: 120 };
  }, [rect]);

  return (
    <div className={hideChips ? className : `space-y-1.5 ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setRect(triggerRef.current?.getBoundingClientRect() ?? null);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label="Filter wilayah Indonesia"
        className="flex h-[36px] w-full items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink cursor-pointer hover:border-[#1E6B43]/50"
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" />
          <span className="truncate">
            {selectedProvinceCodes.length === 0
              ? placeholder
              : selectedProvinceCodes.length === 1
              ? getProvinceByCode(selectedProvinceCodes[0])?.name ?? placeholder
              : `${selectedProvinceCodes.length} provinsi`}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
      </button>

      {!hideChips && selectedProvinceCodes.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedProvinceCodes.map((code) => {
            const p = getProvinceByCode(code);
            return (
              <span
                key={code}
                className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
              >
                <span>{p?.name ?? code}</span>
                <button
                  type="button"
                  onClick={() => toggleCode(code)}
                  aria-label={`Hapus ${p?.name ?? code}`}
                  className="hover:opacity-75 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
          <button
            type="button"
            onClick={() => onChangeProvinces([])}
            className="text-[11px] font-semibold text-muted hover:text-[#1E6B43] cursor-pointer"
          >
            Hapus pilihan
          </button>
        </div>
      ) : null}

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              style={popoverStyle}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[0_16px_40px_rgba(15,23,20,0.18)] overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari 38 provinsi atau ibu kota..."
                  className="w-full bg-transparent text-[12px] text-ink placeholder:text-muted focus:outline-none"
                />
                {selectedProvinceCodes.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => onChangeProvinces([])}
                    className="shrink-0 text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                ) : null}
              </div>

              <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)] px-2 py-1.5 admin-thin-scroll">
                <button
                  type="button"
                  onClick={() => setRegionTab("ALL")}
                  className={`h-[24px] shrink-0 rounded-full px-2 text-[11px] font-semibold cursor-pointer ${
                    regionTab === "ALL"
                      ? "bg-[#1E6B43] text-white"
                      : "bg-[var(--bg-soft)] text-muted hover:text-ink"
                  }`}
                >
                  Semua (38)
                </button>
                {WILAYAH_REGIONS.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionTab(reg)}
                    className={`h-[24px] shrink-0 rounded-full px-2 text-[11px] font-semibold cursor-pointer ${
                      regionTab === reg
                        ? "bg-[#1E6B43] text-white"
                        : "bg-[var(--bg-soft)] text-muted hover:text-ink"
                    }`}
                  >
                    {reg}
                  </button>
                ))}
              </div>

              <div className="max-h-[240px] overflow-y-auto p-1 admin-thin-scroll">
                {filteredProvinces.length === 0 ? (
                  <p className="py-5 text-center text-[12px] text-muted">
                    Provinsi tidak ditemukan.
                  </p>
                ) : (
                  filteredProvinces.map((p) => {
                    const checked = selectedProvinceCodes.includes(p.code);
                    return (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => toggleCode(p.code)}
                        className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] cursor-pointer ${
                          checked
                            ? "bg-[var(--mint-100)] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
                            : "text-ink hover:bg-[var(--bg-soft)]"
                        }`}
                      >
                        <span className="truncate">
                          {p.name}{" "}
                          <span className="text-[10.5px] text-muted">
                            ({p.code})
                          </span>
                        </span>
                        {checked ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
