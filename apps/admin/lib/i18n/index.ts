"use client";

import { useMemo } from "react";
import { idDict, type I18nDict } from "./id";
import { enDict } from "./en";

export type SupportedLocale = "id" | "en";

const DICTIONARIES = {
  id: idDict,
  en: enDict,
} as const;

export function getDictionary(locale: SupportedLocale = "id") {
  return DICTIONARIES[locale] ?? idDict;
}

export function useT(locale: SupportedLocale = "id") {
  return useMemo(() => {
    const dict = getDictionary(locale);
    return {
      locale,
      dict,
      t: <S extends keyof I18nDict, K extends keyof I18nDict[S]>(
        section: S,
        key: K
      ): string => {
        const sec = dict[section] as Record<string, string>;
        return sec[key as string] ?? String(key);
      },
    };
  }, [locale]);
}

export function formatNumberID(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits,
  }).format(value);
}

export function formatCurrencyID(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateID(date: Date | string | number): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatRelativeTimeID(minutesAgo: number): string {
  if (minutesAgo < 1) return "Baru saja";
  if (minutesAgo < 60) return `${Math.round(minutesAgo)} menit lalu`;
  const hours = Math.round(minutesAgo / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.round(hours / 24);
  return `${days} hari lalu`;
}
