import type {
  IngredientCategory,
  StorageTemperature,
} from "@/lib/admin/dashboard-data";

export interface IngredientFormValues {
  name: string;
  category: IngredientCategory;
  shelfLife: string;
  temperature: StorageTemperature;
  portionFactor: string;
  carbonFactor: string;
  notes: string;
  photoUrl: string;
}

export type IngredientFieldErrors = Partial<
  Record<keyof IngredientFormValues, string>
>;

export const MAX_SOP_NOTES_LENGTH = 500;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const MIN_PHOTO_DIMENSION = 400;

export function validateIngredientForm(
  values: IngredientFormValues
): IngredientFieldErrors {
  const errors: IngredientFieldErrors = {};

  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = "Nama bahan pangan wajib diisi.";
  } else if (trimmedName.length < 3) {
    errors.name = "Nama bahan minimal 3 karakter.";
  }

  if (!values.shelfLife.trim()) {
    errors.shelfLife = "Umur simpan higienis wajib diisi.";
  }

  const portion = Number(values.portionFactor);
  if (!values.portionFactor.trim() || Number.isNaN(portion) || portion <= 0) {
    errors.portionFactor = "Faktor konversi porsi harus angka positif.";
  }

  const carbon = Number(values.carbonFactor);
  if (!values.carbonFactor.trim() || Number.isNaN(carbon) || carbon <= 0) {
    errors.carbonFactor = "Faktor jejak karbon harus angka positif.";
  }

  if (values.notes.length > MAX_SOP_NOTES_LENGTH) {
    errors.notes = `Catatan maksimal ${MAX_SOP_NOTES_LENGTH} karakter.`;
  }

  return errors;
}

export function validateImageFileMetadata(file: {
  type: string;
  size: number;
}): string | null {
  const allowed = ["image/jpeg", "image/png"];
  if (!allowed.includes(file.type)) {
    return "Format foto harus JPG atau PNG.";
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return "Ukuran foto maksimal 2MB.";
  }
  return null;
}
