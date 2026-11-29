import type { ResepOlahan } from "@/lib/types";
import { INITIAL_RECIPES } from "@/lib/mock-core";

const RECIPES_STORAGE_KEY = "sirkula-admin-recipes-v1";

export function loadStoredRecipes(): ResepOlahan[] {
  if (typeof window === "undefined") return INITIAL_RECIPES;
  try {
    const raw = window.localStorage.getItem(RECIPES_STORAGE_KEY);
    if (!raw) return INITIAL_RECIPES;
    const parsed = JSON.parse(raw) as ResepOlahan[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_RECIPES;
  } catch {
    return INITIAL_RECIPES;
  }
}

export function saveStoredRecipes(recipes: ResepOlahan[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // Abaikan jika localStorage penuh
  }
}
