import { createLocalStorageAdapter } from "@/lib/admin/data/local-adapter";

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
    "Protein Hewani": "Unggas",
    "Protein Nabati": "Tahu/Tempe/Olahan Kedelai",
    "Beras & Biji-bijian": "Serealia & Beras",
    "Beras & Karbohidrat": "Serealia & Beras",
    "Produk Susu": "Susu & Produk Dairy",
    "Produk Dairy": "Susu & Produk Dairy",
    "Minyak & Bumbu": "Bumbu & Rempah",
  };
  return map[cat] ?? cat;
}

export interface CategoryMetaInfo {
  description: string;
  storageTip: string;
}

const CATEGORY_METADATA_MAP: Record<string, CategoryMetaInfo> = {
  "Buah Segar": {
    description: "Buah potong maupun utuh berisiko susut mutu cepat karena etilen dan memar fisik.",
    storageTip: "Pisahkan buah penghasil etilen tinggi (pisang, apel) dari sayuran daun; simpan matang di suhu 4°C.",
  },
  "Sayuran Hijau": {
    description: "Sayuran daun tinggi kadar air yang mudah layu jika terpapar udara kering atau panas.",
    storageTip: "Gunakan wadah berlubang berlapis tisu kering pada rak crisper kulkas (2–4°C); jangan dicuci sebelum disimpan.",
  },
  "Sayuran Umbi & Akar": {
    description: "Umbi dan akar segar seperti wortel, kentang, dan lobak dengan umur simpan menengah.",
    storageTip: "Simpan di ruang sejuk, gelap, dan berventilasi baik; jauhkan kentang dari bawang agar tidak bertunas.",
  },
  "Serealia & Beras": {
    description: "Bahan pokok kering berupa beras, gandum, dan biji-bijian dengan daya simpan panjang.",
    storageTip: "Gunakan wadah kedap udara bebas lembap (RH < 60%) dengan metode FIFO dan pantau hama kutu berkala.",
  },
  "Unggas": {
    description: "Daging ayam, bebek, dan potongan unggas yang rentan kontaminasi bakteri patogen.",
    storageTip: "Wajib rantai dingin konstan (≤ 4°C untuk 1–2 hari atau -18°C untuk beku); cairkan di rak kulkas, bukan suhu ruang.",
  },
  "Daging Sapi/Kambing": {
    description: "Daging merah bernilai jejak karbon tinggi yang menjadi prioritas penyelamatan pangan.",
    storageTip: "Bungkus vakum atau wadah tertutup rapat di bagian terdingin kulkas/freezer; pisahkan dari bahan siap santap.",
  },
  "Ikan & Hasil Laut": {
    description: "Hasil laut segar dan olahan beku yang sangat sensitif terhadap kenaikan suhu.",
    storageTip: "Simpan di atas es hancur atau suhu 0–2°C; segera olah atau bekukan dalam 24 jam setelah diterima.",
  },
  "Telur": {
    description: "Telur unggas utuh dan olahan yang rentan retak dan kondensasi kulit.",
    storageTip: "Simpan di rak dalam kulkas (bukan pintu) dengan ujung runcing menghadap bawah; jangan dicuci sebelum dipakai.",
  },
  "Susu & Produk Dairy": {
    description: "Susu pasteurisasi, yogurt, dan keju yang memerlukan kestabilan suhu dingin.",
    storageTip: "Jaga suhu 2–4°C konstan; selalu lakukan uji organoleptik (aroma & tekstur) sebelum didistribusikan.",
  },
  "Tahu/Tempe/Olahan Kedelai": {
    description: "Sumber protein nabati terjangkau dengan jejak karbon rendah namun cepat terfermentasi lanjut.",
    storageTip: "Rendam tahu dalam air matang dingin yang diganti harian; simpan tempe terbungkus kertas/daun di kulkas.",
  },
  "Bumbu & Rempah": {
    description: "Rempah segar, kering, dan bumbu dasar untuk mengolah bahan surplus menjadi hidangan lezat.",
    storageTip: "Rempah kering simpan di botol gelap kedap udara; rimpang segar simpan di wadah kering bersirkulasi.",
  },
  "Roti & Bakery": {
    description: "Roti tawar, pastry, dan produk panggang surplus harian dari toko roti mitra.",
    storageTip: "Simpan kedap udara suhu ruang maks. 2 hari atau bekukan per potong hingga 30 hari untuk diolah kembali.",
  },
};

export function getCategoryMetadata(categoryName: string): CategoryMetaInfo {
  const normalized = normalizeLegacyCategory(categoryName);
  return (
    CATEGORY_METADATA_MAP[normalized] ?? {
      description: `Kelompok komoditas ${normalized} dalam standar pencatatan umur simpan dan jejak karbon Sirkula.`,
      storageTip: "Terapkan prinsip FEFO (First Expired, First Out), periksa aroma serta kemasan sebelum distribusi.",
    }
  );
}

export function shelfLifeToDays(raw: string): number {
  const { amount, unit } = parseShelfLife(raw);
  const num = Number(amount);
  if (Number.isNaN(num) || num <= 0) return 0;
  if (unit === "bulan") return num * 30;
  if (unit === "minggu") return num * 7;
  return num;
}

export interface CategoryStatSummary<T extends { category: string; shelfLife: string; temperature: "room" | "fridge" | "freezer"; carbonFactor: number }> {
  count: number;
  avgShelfLifeDays: number;
  recommendedTemp: "room" | "fridge" | "freezer";
  avgCarbonFactor: number;
  topItems: T[];
}

export function computeCategoryStats<
  T extends {
    category: string;
    shelfLife: string;
    temperature: "room" | "fridge" | "freezer";
    carbonFactor: number;
  },
>(categoryName: string, items: T[]): CategoryStatSummary<T> {
  const target = normalizeLegacyCategory(categoryName);
  const matched = items.filter(
    (item) => normalizeLegacyCategory(item.category) === target || item.category === categoryName
  );
  if (matched.length === 0) {
    return {
      count: 0,
      avgShelfLifeDays: 0,
      recommendedTemp: "fridge",
      avgCarbonFactor: 0,
      topItems: [],
    };
  }
  const totalDays = matched.reduce((acc, i) => acc + shelfLifeToDays(i.shelfLife), 0);
  const totalCarbon = matched.reduce((acc, i) => acc + i.carbonFactor, 0);
  const tempCounts: Record<"room" | "fridge" | "freezer", number> = {
    room: 0,
    fridge: 0,
    freezer: 0,
  };
  for (const i of matched) {
    tempCounts[i.temperature] += 1;
  }
  const recommendedTemp = (Object.entries(tempCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    "fridge") as "room" | "fridge" | "freezer";

  return {
    count: matched.length,
    avgShelfLifeDays: Number((totalDays / matched.length).toFixed(1)),
    recommendedTemp,
    avgCarbonFactor: Number((totalCarbon / matched.length).toFixed(2)),
    topItems: matched.slice(0, 5),
  };
}
