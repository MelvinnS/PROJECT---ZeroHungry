import type { AlatMasak, KategoriBahan, RolePengguna, TingkatKesulitan } from "@/lib/admin/types";

export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nominal);
}

export function formatNumberID(
  value: number,
  maximumFractionDigits = 0
): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(value);
}

export function formatDecimalID(
  value: number,
  maximumFractionDigits = 2
): string {
  return formatNumberID(value, maximumFractionDigits);
}

export function formatPercentID(value: number, withSign = true): string {
  const formatted = formatNumberID(Math.abs(value), 1);
  if (!withSign) return `${formatted}%`;
  return value >= 0 ? `+${formatted}%` : `-${formatted}%`;
}

export function formatDateID(date: Date | string | number): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatAngka(angka: number): string {
  return formatNumberID(angka, 0);
}

export const LABEL_ROLE: Record<RolePengguna, string> = {
  umkm: "UMKM",
  petani: "Petani",
  rumah_tangga: "Rumah Tangga",
};

export const LABEL_KATEGORI_BAHAN: Record<KategoriBahan, string> = {
  sayur: "Sayur",
  buah: "Buah",
  protein_hewani: "Protein Hewani",
  protein_nabati: "Protein Nabati",
  karbohidrat: "Karbohidrat",
  bumbu: "Bumbu & Rempah",
  lainnya: "Lainnya",
};

export const LABEL_ALAT: Record<AlatMasak, string> = {
  kompor: "Kompor",
  oven: "Oven",
  air_fryer: "Air Fryer",
  blender: "Blender",
  kukusan: "Kukusan",
  freezer: "Freezer",
  tanpa_alat: "Tanpa Alat",
};

export const LABEL_KESULITAN: Record<TingkatKesulitan, string> = {
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
};
