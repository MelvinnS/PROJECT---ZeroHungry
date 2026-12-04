"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import {
  detectCountryFromE164,
  formatPhoneTyping,
  getAllCountries,
  getExamplePlaceholder,
  getOrderedCountries,
  parseAndValidatePhone,
  searchCountries,
  type CountryItem,
} from "@/lib/admin/phone-utils";

const LAST_COUNTRY_STORAGE_KEY = "food-rescue-last-phone-country-v1";

function loadRememberedCountry(): CountryCode {
  if (typeof window === "undefined") return "ID";
  try {
    const saved = window.localStorage.getItem(LAST_COUNTRY_STORAGE_KEY);
    if (saved && saved.length === 2) return saved as CountryCode;
  } catch {
    // ignore storage error
  }
  return "ID";
}

function saveRememberedCountry(iso2: CountryCode) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_COUNTRY_STORAGE_KEY, iso2);
  } catch {
    // ignore storage error
  }
}

export interface PhoneInputProps {
  value: string; // E.164 format e.g. "+6281234567890"
  onChange: (e164: string, valid: boolean) => void;
  id?: string;
  ariaLabel?: string;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function PhoneInput({
  value,
  onChange,
  id,
  ariaLabel = "Nomor telepon internasional",
  error,
  required = false,
  disabled = false,
  className = "",
}: PhoneInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errId = `${inputId}-err`;

  const [country, setCountry] = useState<CountryCode>(() =>
    value ? detectCountryFromE164(value, "ID") : loadRememberedCountry()
  );
  const [nationalText, setNationalText] = useState<string>(() => {
    if (!value) return "";
    const detected = detectCountryFromE164(value, "ID");
    return formatPhoneTyping(value, detected).formattedNational;
  });
  const [touched, setTouched] = useState(false);

  // Sync external value changes (e.g. switching user in Edit modal)
  const lastPropRef = useRef(value);
  useEffect(() => {
    if (value === lastPropRef.current) return;
    lastPropRef.current = value;
    const detected = value
      ? detectCountryFromE164(value, "ID")
      : loadRememberedCountry();
    const formatted = value
      ? formatPhoneTyping(value, detected).formattedNational
      : "";
    const raf = window.requestAnimationFrame(() => {
      setCountry(detected);
      setNationalText(formatted);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [value]);

  // Country popover state
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const allCountries = useMemo(() => getAllCountries(), []);
  const ordered = useMemo(() => getOrderedCountries(), []);
  const filteredList = useMemo(() => searchCountries(query), [query]);

  const currentCountryItem = useMemo(
    () => allCountries.find((c) => c.iso2 === country) ?? allCountries[0],
    [allCountries, country]
  );

  const validation = useMemo(
    () => parseAndValidatePhone(value || nationalText, country),
    [value, nationalText, country]
  );

  const visibleError =
    error || (touched && nationalText.trim() !== "" && !validation.valid ? validation.errorMessage : null);

  const placeholder = useMemo(() => getExamplePlaceholder(country), [country]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => searchRef.current?.focus());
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
    const onReposition = () => {
      setRect(triggerRef.current?.getBoundingClientRect() ?? null);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  const selectCountry = (item: CountryItem) => {
    setCountry(item.iso2);
    saveRememberedCountry(item.iso2);
    setOpen(false);
    const digits = nationalText.replace(/[^\d]/g, "").replace(/^0+/, "");
    const nextE164 = digits ? `+${item.callingCode}${digits}` : "";
    const nextRes = formatPhoneTyping(nextE164 || "", item.iso2);
    setNationalText(nextRes.formattedNational);
    lastPropRef.current = nextRes.e164;
    const valCheck = parseAndValidatePhone(nextRes.e164, item.iso2);
    onChange(nextRes.e164, valCheck.valid);
    triggerRef.current?.focus();
  };

  const handleInputChange = (raw: string) => {
    const typed = formatPhoneTyping(raw, country);
    if (typed.detectedCountry !== country) {
      setCountry(typed.detectedCountry);
      saveRememberedCountry(typed.detectedCountry);
    }
    setNationalText(typed.formattedNational);
    lastPropRef.current = typed.e164;
    const valCheck = parseAndValidatePhone(typed.e164, typed.detectedCountry);
    onChange(typed.e164, valCheck.valid);
  };

  const handlePopoverKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filteredList.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredList[activeIdx];
      if (target) selectCountry(target);
    }
  };

  const popoverStyle: React.CSSProperties = useMemo(() => {
    if (!rect || typeof window === "undefined") return { top: 0, left: 0 };
    const width = Math.min(320, window.innerWidth - 16);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estH = 340;
    const top =
      spaceBelow >= estH || spaceBelow >= rect.top
        ? rect.bottom + 6
        : Math.max(8, rect.top - estH - 6);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    return { position: "fixed", top, left, width, zIndex: 130 };
  }, [rect]);

  const renderCountryRow = (item: CountryItem, idx: number) => {
    const isSel = item.iso2 === country;
    const isAct = idx === activeIdx;
    return (
      <button
        key={item.iso2}
        type="button"
        role="option"
        aria-selected={isSel}
        onMouseEnter={() => setActiveIdx(idx)}
        onClick={() => selectCountry(item)}
        className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] cursor-pointer transition-colors ${
          isSel
            ? "bg-[var(--mint-100)] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
            : isAct
            ? "bg-[var(--bg-soft)] text-ink"
            : "text-ink hover:bg-[var(--bg-soft)]"
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/flags/${item.iso2.toLowerCase()}.svg`}
            alt=""
            loading="lazy"
            className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover border border-black/10"
          />
          <span className="truncate">{item.nameId}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-muted tabular-nums">
          <span>{item.dialCode}</span>
          {isSel ? (
            <Check className="h-3.5 w-3.5 text-[#1E6B43] dark:text-[#9BF5A8]" />
          ) : null}
        </span>
      </button>
    );
  };

  return (
    <div className={className}>
      <div
        className={`flex h-[36px] w-full items-center rounded-[10px] border bg-[var(--bg-soft)] transition-colors ${
          visibleError
            ? "border-[#D92D20] ring-1 ring-[#D92D20]/30"
            : "border-[var(--border)] focus-within:border-[#1E6B43] focus-within:ring-2 focus-within:ring-[#1E6B43]/20"
        }`}
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          role="combobox"
          aria-controls={`${inputId}-listbox`}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={`Pilih negara telepon, saat ini ${currentCountryItem?.nameId ?? "Indonesia"} (${currentCountryItem?.dialCode ?? "+62"})`}
          onClick={() => {
            if (disabled) return;
            setRect(triggerRef.current?.getBoundingClientRect() ?? null);
            setQuery("");
            setActiveIdx(0);
            setOpen((v) => !v);
          }}
          className="flex h-full shrink-0 items-center gap-1.5 border-r border-[var(--border)] px-2.5 text-[12px] font-semibold text-ink cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 rounded-l-[10px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/flags/${country.toLowerCase()}.svg`}
            alt={currentCountryItem?.nameId ?? country}
            loading="lazy"
            className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover border border-black/10"
          />
          <span className="tabular-nums">+{getCountryCallingCode(country)}</span>
          <ChevronDown className="h-3 w-3 text-muted" />
        </button>

        <input
          id={inputId}
          type="tel"
          inputMode="tel"
          required={required}
          disabled={disabled}
          value={nationalText}
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-invalid={Boolean(visibleError)}
          aria-describedby={visibleError ? errId : undefined}
          className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-[12.5px] text-ink placeholder:text-muted focus:outline-none tabular-nums"
        />
      </div>

      {visibleError ? (
        <p id={errId} className="mt-1 text-[11px] text-[#D92D20]">
          {visibleError}
        </p>
      ) : null}

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              style={popoverStyle}
              onKeyDown={handlePopoverKeyDown}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[0_18px_44px_rgba(15,23,20,0.22)] overflow-hidden"
            >
              <div className="flex items-center gap-2 border-b border-[var(--border)] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIdx(0);
                  }}
                  placeholder="Cari negara, kode ISO, atau +62..."
                  aria-label="Cari negara telepon"
                  className="w-full bg-transparent text-[12px] text-ink placeholder:text-muted focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Hapus pencarian negara"
                    className="text-muted hover:text-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div
                id={`${inputId}-listbox`}
                role="listbox"
                aria-label="Daftar negara telepon"
                className="max-h-[280px] overflow-y-auto p-1 admin-thin-scroll"
              >
                {filteredList.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-muted">
                    Negara tidak ditemukan.
                  </p>
                ) : query.trim() ? (
                  filteredList.map((item, idx) => renderCountryRow(item, idx))
                ) : (
                  <>
                    <p className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                      Negara Populer
                    </p>
                    {ordered.popular.map((item, idx) =>
                      renderCountryRow(item, idx)
                    )}
                    <div className="my-1 border-t border-[var(--border)]" />
                    <p className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                      Semua Negara (A–Z)
                    </p>
                    {ordered.others.map((item, idx) =>
                      renderCountryRow(item, ordered.popular.length + idx)
                    )}
                  </>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
