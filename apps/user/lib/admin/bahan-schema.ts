import { z } from "zod";

export const BAHAN_UNITS = ["hari", "minggu", "bulan"] as const;
export type BahanShelfLifeUnit = (typeof BAHAN_UNITS)[number];

export const BAHAN_TEMPERATURES = ["room", "fridge", "freezer"] as const;
export type BahanTemperature = (typeof BAHAN_TEMPERATURES)[number];

export const MAX_INGREDIENT_PHOTO_BYTES = 1_048_576; // 1 MB (sesuai bucket ingredient-photos)
export const ALLOWED_INGREDIENT_PHOTO_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const IngredientInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama bahan minimal 2 karakter.")
    .max(120, "Nama bahan maksimal 120 karakter."),
  category_id: z
    .string()
    .trim()
    .min(1, "Kategori wajib dipilih.")
    .max(80, "ID kategori tidak valid."),
  shelf_life_value: z.coerce
    .number()
    .int("Umur simpan harus bilangan bulat.")
    .min(1, "Umur simpan minimal 1.")
    .max(3650, "Umur simpan maksimal 3650."),
  shelf_life_unit: z.enum(BAHAN_UNITS, {
    message: "Satuan umur simpan harus hari, minggu, atau bulan.",
  }),
  temperature: z.enum(BAHAN_TEMPERATURES, {
    message: "Suhu penyimpanan tidak valid.",
  }),
  portion_factor: z.coerce
    .number()
    .positive("Estimasi porsi/kg harus lebih dari 0.")
    .max(1000, "Estimasi porsi/kg terlalu besar."),
  carbon_factor: z.coerce
    .number()
    .min(0, "Jejak karbon tidak boleh negatif.")
    .max(500, "Jejak karbon terlalu besar."),
  notes: z
    .string()
    .trim()
    .max(500, "Catatan SOP maksimal 500 karakter.")
    .optional()
    .default(""),
  photo_url: z
    .string()
    .trim()
    .max(600, "URL foto terlalu panjang.")
    .nullable()
    .optional()
    .default(null),
});

export type IngredientInput = z.infer<typeof IngredientInputSchema>;

export const IngredientCategoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter.")
    .max(60, "Nama kategori maksimal 60 karakter."),
  icon: z.string().trim().min(1).max(30).optional().default("tag"),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Format warna harus hex #RRGGBB.")
    .optional()
    .default("#133E2B"),
});

export type IngredientCategoryInput = z.infer<
  typeof IngredientCategoryInputSchema
>;

export interface DbIngredientCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  parent_id: string | null;
  is_default: boolean;
  created_at: string;
}

export interface DbIngredient {
  id: string;
  sku: string;
  name: string;
  category_id: string;
  shelf_life_value: number;
  shelf_life_unit: BahanShelfLifeUnit;
  temperature: BahanTemperature;
  portion_factor: number;
  carbon_factor: number;
  notes: string;
  photo_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export function isValidIngredientPhotoUrl(
  photoUrl: string | null | undefined,
  supabaseBaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
): boolean {
  if (!photoUrl) return true;
  const cleanBase = supabaseBaseUrl?.replace(/\/+$/, "");
  if (!cleanBase) return false;
  return photoUrl.startsWith(`${cleanBase}/storage/v1/object/public/ingredient-photos/`);
}

export function slugifyCategoryId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `cat-${base || "kustom"}-${Date.now().toString(36).slice(-4)}`;
}

export function mapDbCategory(row: Record<string, unknown>): DbIngredientCategory {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    icon: String(row.icon ?? "tag"),
    color: String(row.color ?? "#133E2B"),
    parent_id: row.parent_id ? String(row.parent_id) : null,
    is_default: Boolean(row.is_default),
    created_at: String(row.created_at ?? ""),
  };
}

export function mapDbIngredient(row: Record<string, unknown>): DbIngredient {
  const unitRaw = String(row.shelf_life_unit ?? "hari");
  const unit: BahanShelfLifeUnit = (BAHAN_UNITS as readonly string[]).includes(unitRaw)
    ? (unitRaw as BahanShelfLifeUnit)
    : "hari";

  const tempRaw = String(row.temperature ?? "room");
  const temperature: BahanTemperature = (BAHAN_TEMPERATURES as readonly string[]).includes(tempRaw)
    ? (tempRaw as BahanTemperature)
    : "room";

  return {
    id: String(row.id ?? ""),
    sku: String(row.sku ?? ""),
    name: String(row.name ?? ""),
    category_id: String(row.category_id ?? ""),
    shelf_life_value: Number(row.shelf_life_value) || 1,
    shelf_life_unit: unit,
    temperature,
    portion_factor: Number(row.portion_factor) || 1,
    carbon_factor: Number(row.carbon_factor) || 0,
    notes: String(row.notes ?? ""),
    photo_url: row.photo_url ? String(row.photo_url) : null,
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

export function isMissingTableError(err: {
  code?: string | null;
  message?: string | null;
} | null | undefined): boolean {
  if (!err) return false;
  const code = (err.code ?? "").toUpperCase();
  const msg = (err.message ?? "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}
