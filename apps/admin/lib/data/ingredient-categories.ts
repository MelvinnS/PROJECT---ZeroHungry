import { createLocalStorageAdapter } from "@/lib/data/local-adapter";

export type CategoryIconKey =
  | "apple"
  | "leaf"
  | "carrot"
  | "bean"
  | "wheat"
  | "beef"
  | "drumstick"
  | "fish"
  | "egg"
  | "milk"
  | "box"
  | "flame"
  | "droplet"
  | "candy"
  | "croissant"
  | "utensils"
  | "package"
  | "cup"
  | "snowflake"
  | "soup"
  | "tag";

export interface IngredientCategoryItem {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string; // hex
  parentId?: string;
  isDefault: boolean;
}

export const DEFAULT_INGREDIENT_CATEGORIES: IngredientCategoryItem[] = [
  { id: "cat-buah", name: "Buah Segar", icon: "apple", color: "#16A34A", isDefault: true },
  { id: "cat-sayur-hijau", name: "Sayuran Hijau", icon: "leaf", color: "#15803D", isDefault: true },
  { id: "cat-sayur-umbi", name: "Sayuran Umbi & Akar", icon: "carrot", color: "#EA580C", isDefault: true },
  { id: "cat-kacang", name: "Kacang-kacangan & Polong", icon: "bean", color: "#A16207", isDefault: true },
  { id: "cat-serealia", name: "Serealia & Beras", icon: "wheat", color: "#CA8A04", isDefault: true },
  { id: "cat-umbi", name: "Umbi-umbian", icon: "carrot", color: "#9A3412", isDefault: true },
  { id: "cat-daging", name: "Daging Sapi/Kambing", icon: "beef", color: "#B91C1C", isDefault: true },
  { id: "cat-unggas", name: "Unggas", icon: "drumstick", color: "#C2410C", isDefault: true },
  { id: "cat-ikan", name: "Ikan & Hasil Laut", icon: "fish", color: "#0284C7", isDefault: true },
  { id: "cat-telur", name: "Telur", icon: "egg", color: "#D97706", isDefault: true },
  { id: "cat-susu", name: "Susu & Produk Dairy", icon: "milk", color: "#2563EB", isDefault: true },
  { id: "cat-kedelai", name: "Tahu/Tempe/Olahan Kedelai", icon: "box", color: "#65A30D", isDefault: true },
  { id: "cat-jamur", name: "Jamur", icon: "leaf", color: "#78716C", isDefault: true },
  { id: "cat-bumbu", name: "Bumbu & Rempah", icon: "flame", color: "#DC2626", isDefault: true },
  { id: "cat-minyak", name: "Minyak & Lemak", icon: "droplet", color: "#EAB308", isDefault: true },
  { id: "cat-gula", name: "Gula & Pemanis", icon: "candy", color: "#DB2777", isDefault: true },
  { id: "cat-roti", name: "Roti & Bakery", icon: "croissant", color: "#B45309", isDefault: true },
  { id: "cat-mi", name: "Mi/Pasta", icon: "utensils", color: "#D97706", isDefault: true },
  { id: "cat-kaleng", name: "Makanan Kaleng/Kemasan", icon: "package", color: "#475569", isDefault: true },
  { id: "cat-minuman", name: "Minuman", icon: "cup", color: "#0D9488", isDefault: true },
  { id: "cat-beku", name: "Makanan Beku", icon: "snowflake", color: "#0369A1", isDefault: true },
  { id: "cat-siap-saji", name: "Olahan Siap Saji", icon: "soup", color: "#7C3AED", isDefault: true },
  { id: "cat-lainnya", name: "Lainnya", icon: "tag", color: "#6B7280", isDefault: true },
];

export const CATEGORY_COLOR_SWATCHES = [
  "#1E6B43",
  "#16A34A",
  "#0284C7",
  "#2563EB",
  "#7C3AED",
  "#DB2777",
  "#DC2626",
  "#EA580C",
  "#D97706",
  "#6B7280",
];

export const ingredientCategoriesAdapter =
  createLocalStorageAdapter<IngredientCategoryItem>(
    "food-rescue-admin-ingredient-categories-v1",
    DEFAULT_INGREDIENT_CATEGORIES
  );

export function normalizeCategoryKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function validateNewCategoryName(
  name: string,
  existing: IngredientCategoryItem[]
): string | null {
  const clean = name.trim();
  if (clean.length < 3 || clean.length > 40) {
    return "Nama kategori harus 3–40 karakter.";
  }
  const key = normalizeCategoryKey(clean);
  if (existing.some((c) => normalizeCategoryKey(c.name) === key)) {
    return `Kategori "${clean}" sudah ada.`;
  }
  return null;
}

export type ShelfLifeUnit = "hari" | "minggu" | "bulan";

export function parseShelfLife(raw: string): { amount: string; unit: ShelfLifeUnit } {
  const clean = raw.trim().toLowerCase();
  const numMatch = clean.match(/(\d+(?:[.,]\d+)?)/);
  const amount = numMatch ? numMatch[1].replace(",", ".") : "";
  if (clean.includes("bulan")) return { amount, unit: "bulan" };
  if (clean.includes("minggu")) return { amount, unit: "minggu" };
  return { amount, unit: "hari" };
}

export function formatShelfLifeId(amount: number | string, unit: ShelfLifeUnit): string {
  const num = typeof amount === "number" ? amount : Number(String(amount).replace(",", "."));
  const label = unit === "hari" ? "Hari" : unit === "minggu" ? "Minggu" : "Bulan";
  if (Number.isNaN(num) || num <= 0) return `${amount} ${label}`;
  return `${num.toLocaleString("id-ID", { maximumFractionDigits: 1 })} ${label}`;
}

export function formatDecimalId(val: number, maxFractionDigits = 2): string {
  return val.toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
}

export function normalizeLegacyCategory(cat: string): string {
  const map: Record<string, string> = {
    "Buah Segar & Olahan": "Buah Segar",
    "Sayur & Umbi": "Sayuran Hijau",
    "Protein Hewani": "Daging Sapi/Kambing",
    "Protein Nabati": "Tahu/Tempe/Olahan Kedelai",
    "Beras & Biji-bijian": "Serealia & Beras",
    "Produk Susu": "Susu & Produk Dairy",
    "Minyak & Bumbu": "Bumbu & Rempah",
  };
  return map[cat] ?? cat;
}
