export type RecipeUnit =
  | "Gram"
  | "Kg"
  | "Ml"
  | "Liter"
  | "Sendok Makan"
  | "Sendok Teh"
  | "Buah";

export const RECIPE_UNITS: RecipeUnit[] = [
  "Gram",
  "Kg",
  "Ml",
  "Liter",
  "Sendok Makan",
  "Sendok Teh",
  "Buah",
];

export const COOKING_TOOLS = [
  "Wajan Penggorengan",
  "Oven/Pemanggang",
  "Kukusan/Dandang",
  "Blender/Chopper",
  "Panci Rebus",
] as const;

export const INDONESIAN_PROVINCES_LIST = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Bangka Belitung",
  "Bengkulu",
  "Lampung",
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
];

export interface RecipeIngredientRow {
  id: string;
  name: string;
  amount: string;
  unit: RecipeUnit;
  isSurplus: boolean;
}

export interface RecipeStepRow {
  id: string;
  title: string;
  instruction: string;
  durationMinutes: string;
  safetyNote: string;
  photoUrl?: string;
}

export interface RecipeCreatePayload {
  title: string;
  description: string;
  originProvince: string;
  tools: string[];
  difficulty: "Mudah" | "Sedang" | "Mahir";
  durationMinutes: string;
  estimatedCost: string;
  shelfLife: string;
  photoUrl: string;
  ingredients: RecipeIngredientRow[];
  steps: RecipeStepRow[];
}

export type RecipeCreateErrors = {
  photoUrl?: string;
  title?: string;
  ingredients?: string;
  steps?: string;
};

export function reorderArray<T>(
  list: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function computeTotalCarbonSavedKg(
  ingredients: RecipeIngredientRow[]
): number {
  let totalKg = 0;
  for (const row of ingredients) {
    if (!row.isSurplus) continue;
    const amt = Number(row.amount);
    if (Number.isNaN(amt) || amt <= 0) continue;
    const weightKg =
      row.unit === "Kg" || row.unit === "Liter"
        ? amt
        : row.unit === "Gram" || row.unit === "Ml"
        ? amt / 1000
        : row.unit === "Buah"
        ? amt * 0.15
        : amt * 0.015;
    totalKg += weightKg * 2.5;
  }
  return Math.max(0.4, Number(totalKg.toFixed(2)));
}

export function validateRecipeCreateForm(
  payload: RecipeCreatePayload,
  mode: "draft" | "publish"
): RecipeCreateErrors {
  const errors: RecipeCreateErrors = {};

  if (payload.title.trim().length < 5) {
    errors.title = "Judul resep minimal 5 karakter.";
  }

  if (mode === "publish" && !payload.photoUrl.trim()) {
    errors.photoUrl = "Foto hasil olahan wajib diunggah untuk menerbitkan.";
  }

  const validIngredients = payload.ingredients.filter(
    (i) => i.name.trim().length > 0 && Number(i.amount) > 0
  );
  if (validIngredients.length === 0) {
    errors.ingredients =
      "Minimal 1 bahan dengan nama dan jumlah angka positif.";
  }

  const validSteps = payload.steps.filter(
    (s) => s.title.trim().length > 0 || s.instruction.trim().length > 0
  );
  if (validSteps.length === 0) {
    errors.steps = "Minimal 1 langkah memasak wajib diisi.";
  }

  return errors;
}
