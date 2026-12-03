import type { KitchenIconId } from "@/components/admin/icons/kitchen";
import { createLocalStorageAdapter } from "@/lib/admin/data/local-adapter";

export type EquipmentCategory = "Memasak" | "Persiapan" | "Penyimpanan";

export interface KitchenEquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  iconId: KitchenIconId;
  isCustom?: boolean;
}

export const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
  "Memasak",
  "Persiapan",
  "Penyimpanan",
];

export const DEFAULT_KITCHEN_EQUIPMENT: KitchenEquipmentItem[] = [
  { id: "eq-wajan", name: "Wajan", category: "Memasak", iconId: "wajan" },
  { id: "eq-deep-fryer", name: "Deep Fryer", category: "Memasak", iconId: "wajan" },
  { id: "eq-oven", name: "Oven", category: "Memasak", iconId: "oven" },
  { id: "eq-panggangan", name: "Panggangan", category: "Memasak", iconId: "kompor" },
  { id: "eq-kukusan", name: "Kukusan / Dandang", category: "Memasak", iconId: "kukusan" },
  { id: "eq-panci-rebus", name: "Panci Rebus", category: "Memasak", iconId: "panci-rebus" },
  { id: "eq-panci-presto", name: "Panci Presto", category: "Memasak", iconId: "panci-presto" },
  { id: "eq-rice-cooker", name: "Rice Cooker", category: "Memasak", iconId: "rice-cooker" },
  { id: "eq-air-fryer", name: "Air Fryer", category: "Memasak", iconId: "air-fryer" },
  { id: "eq-microwave", name: "Microwave", category: "Memasak", iconId: "oven" },
  { id: "eq-kompor", name: "Kompor", category: "Memasak", iconId: "kompor" },
  { id: "eq-loyang", name: "Loyang", category: "Memasak", iconId: "loyang" },
  { id: "eq-cetakan", name: "Cetakan", category: "Memasak", iconId: "cetakan" },

  { id: "eq-spatula", name: "Spatula", category: "Persiapan", iconId: "spatula" },
  { id: "eq-sutil", name: "Sutil", category: "Persiapan", iconId: "sutil" },
  { id: "eq-pisau", name: "Pisau", category: "Persiapan", iconId: "pisau" },
  { id: "eq-talenan", name: "Talenan", category: "Persiapan", iconId: "talenan" },
  { id: "eq-parutan", name: "Parutan", category: "Persiapan", iconId: "parutan" },
  { id: "eq-saringan", name: "Saringan", category: "Persiapan", iconId: "saringan" },
  { id: "eq-cobek", name: "Cobek & Ulekan", category: "Persiapan", iconId: "cobek" },
  { id: "eq-timbangan", name: "Timbangan Dapur", category: "Persiapan", iconId: "timbangan" },
  { id: "eq-gelas-ukur", name: "Gelas Ukur", category: "Persiapan", iconId: "gelas-ukur" },
  { id: "eq-blender", name: "Blender", category: "Persiapan", iconId: "blender" },
  { id: "eq-chopper", name: "Chopper", category: "Persiapan", iconId: "blender" },
  { id: "eq-mixer", name: "Mixer", category: "Persiapan", iconId: "blender" },
  { id: "eq-pengocok", name: "Pengocok (Whisk)", category: "Persiapan", iconId: "pengocok" },

  { id: "eq-lemari-es", name: "Lemari Es", category: "Penyimpanan", iconId: "lemari-es" },
  { id: "eq-freezer", name: "Freezer", category: "Penyimpanan", iconId: "freezer" },
];

export const equipmentAdapter = createLocalStorageAdapter<KitchenEquipmentItem>(
  "food-rescue-kitchen-equipment-v1",
  DEFAULT_KITCHEN_EQUIPMENT
);

export function validateNewEquipment(
  rawName: string,
  existing: KitchenEquipmentItem[]
): { ok: true; cleanName: string } | { ok: false; error: string } {
  const cleanName = rawName.trim().replace(/\s+/g, " ");
  if (cleanName.length < 2 || cleanName.length > 40) {
    return {
      ok: false,
      error: "Nama peralatan harus 2 hingga 40 karakter.",
    };
  }
  const dup = existing.some(
    (item) => item.name.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (dup) {
    return {
      ok: false,
      error: `Peralatan "${cleanName}" sudah ada di daftar.`,
    };
  }
  return { ok: true, cleanName };
}
