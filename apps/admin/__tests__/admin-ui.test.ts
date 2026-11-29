import test from "node:test";
import assert from "node:assert/strict";
import { computeRippleGeometry } from "../hooks/useGlassRipple";
import {
  MAX_PHOTO_BYTES,
  MAX_SOP_NOTES_LENGTH,
  validateImageFileMetadata,
  validateIngredientForm,
  type IngredientFormValues,
} from "../lib/ingredient-validation";
import {
  USER_GROWTH_SERIES,
  buildRecapCsv,
  formatNumberID,
} from "../lib/dashboard-data";

test("computeRippleGeometry uses pointer coordinates when available", () => {
  const rect = { left: 100, top: 200, width: 160, height: 48 };
  const result = computeRippleGeometry(rect, 140, 220);
  assert.equal(result.x, 40);
  assert.equal(result.y, 20);
  assert.equal(result.size, 160);
});

test("computeRippleGeometry centers ripple for keyboard triggers", () => {
  const rect = { left: 50, top: 80, width: 32, height: 32 };
  const result = computeRippleGeometry(rect);
  assert.equal(result.x, 16);
  assert.equal(result.y, 16);
  assert.equal(result.size, 44);
});

test("validateIngredientForm catches empty, short, and non-positive fields", () => {
  const invalid: IngredientFormValues = {
    name: "ab",
    category: "Buah Segar & Olahan",
    shelfLife: "  ",
    temperature: "fridge",
    portionFactor: "0",
    carbonFactor: "-1.5",
    notes: "x".repeat(MAX_SOP_NOTES_LENGTH + 1),
    photoUrl: "",
  };

  const errors = validateIngredientForm(invalid);
  assert.ok(errors.name);
  assert.ok(errors.shelfLife);
  assert.ok(errors.portionFactor);
  assert.ok(errors.carbonFactor);
  assert.ok(errors.notes);
});

test("validateIngredientForm passes for valid payload", () => {
  const valid: IngredientFormValues = {
    name: "Pisang Cavendish",
    category: "Buah Segar & Olahan",
    shelfLife: "4 Hari",
    temperature: "room",
    portionFactor: "3.5",
    carbonFactor: "0.86",
    notes: "Layak olah selama daging buah padat.",
    photoUrl: "data:image/png;base64,abc",
  };

  const errors = validateIngredientForm(valid);
  assert.deepEqual(errors, {});
});

test("validateImageFileMetadata enforces JPG/PNG and 2MB max", () => {
  assert.equal(
    validateImageFileMetadata({ type: "image/webp", size: 1024 }),
    "Format foto harus JPG atau PNG."
  );
  assert.equal(
    validateImageFileMetadata({ type: "image/jpeg", size: MAX_PHOTO_BYTES + 1 }),
    "Ukuran foto maksimal 2MB."
  );
  assert.equal(
    validateImageFileMetadata({ type: "image/png", size: 512000 }),
    null
  );
});

test("USER_GROWTH_SERIES provides distinct datasets for Mingguan, Bulanan, Tahunan", () => {
  assert.equal(USER_GROWTH_SERIES.Mingguan.points.length, 6);
  assert.equal(USER_GROWTH_SERIES.Bulanan.points.length, 6);
  assert.equal(USER_GROWTH_SERIES.Tahunan.points.length, 6);
  assert.notEqual(
    USER_GROWTH_SERIES.Mingguan.targetLabel,
    USER_GROWTH_SERIES.Bulanan.targetLabel
  );
});

test("formatNumberID and buildRecapCsv format Indonesian numbers and CSV rows", () => {
  assert.equal(formatNumberID(12480), "12.480");
  assert.equal(formatNumberID(48230), "48.230");
  const csv = buildRecapCsv("30 hari terakhir");
  assert.match(csv, /^"Periode","Metrik","Nilai","Satuan"/);
  assert.match(csv, /"30 hari terakhir","Total Pengguna","12480","Akun"/);
});

import {
  INITIAL_MODERATION_RECIPES,
  filterAndSortRecipes,
} from "../lib/recipes-moderation-data";
import {
  computeTotalCarbonSavedKg,
  reorderArray,
  validateRecipeCreateForm,
  type RecipeCreatePayload,
} from "../lib/recipe-create-utils";
import {
  INITIAL_EDUCATION_CONTENTS,
  estimateReadingTimeMinutes,
  filterEducationItems,
  sanitizeEditorHtml,
} from "../lib/education-content-data";
import {
  INITIAL_CULINARY_DISHES,
  INITIAL_PROVINCES,
  buildDishesGeoJson,
  buildProvincesGeoJson,
  getRegionBounds,
  searchProvincesAndIslands,
} from "../lib/culinary-map-data";

test("filterAndSortRecipes filters by status, category, and search query", () => {
  const pending = filterAndSortRecipes(INITIAL_MODERATION_RECIPES, {
    statusFilter: "pending",
    searchQuery: "nangka",
    categoryFilter: "all",
    sortBy: "newest",
  });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, "mod-1");
});

test("reorderArray moves elements safely and computeTotalCarbonSavedKg sums surplus", () => {
  const reordered = reorderArray(["a", "b", "c"], 0, 2);
  assert.deepEqual(reordered, ["b", "c", "a"]);

  const co2 = computeTotalCarbonSavedKg([
    { id: "1", name: "Pisang", amount: "1000", unit: "Gram", isSurplus: true },
    { id: "2", name: "Garam", amount: "10", unit: "Gram", isSurplus: false },
  ]);
  assert.equal(co2, 2.5);
});

test("validateRecipeCreateForm enforces title, photo on publish, and positive amount", () => {
  const payload: RecipeCreatePayload = {
    title: "Abc",
    description: "",
    originProvince: "Jawa Timur",
    tools: [],
    difficulty: "Mudah",
    durationMinutes: "20",
    estimatedCost: "5000",
    shelfLife: "2 Hari",
    photoUrl: "",
    ingredients: [{ id: "1", name: "", amount: "0", unit: "Gram", isSurplus: true }],
    steps: [{ id: "1", title: "", instruction: "", durationMinutes: "", safetyNote: "" }],
  };
  const err = validateRecipeCreateForm(payload, "publish");
  assert.ok(err.title);
  assert.ok(err.photoUrl);
  assert.ok(err.ingredients);
  assert.ok(err.steps);
});

test("education helpers sanitize XSS, estimate reading time, and filter items", () => {
  const clean = sanitizeEditorHtml('<p>Aman</p><script>alert(1)</script>');
  assert.equal(clean, "<p>Aman</p>");
  assert.equal(estimateReadingTimeMinutes("kata ".repeat(360)), 2);

  const guides = filterEducationItems(INITIAL_EDUCATION_CONTENTS, {
    searchQuery: "",
    typeFilter: "Panduan",
    statusFilter: "published",
  });
  assert.equal(guides.length, 1);
});

test("culinary map helpers search provinces, compute region bounds, and build GeoJSON", () => {
  const matches = searchProvincesAndIslands("surabaya", INITIAL_PROVINCES);
  assert.equal(matches[0].slug, "jawa-timur");

  const bounds = getRegionBounds("Jawa & Madura", INITIAL_PROVINCES);
  assert.ok(bounds[0] < bounds[2]);
  assert.ok(bounds[1] < bounds[3]);

  const provGeo = buildProvincesGeoJson(INITIAL_PROVINCES);
  assert.equal(provGeo.features.length, 38);

  const dishGeo = buildDishesGeoJson(INITIAL_CULINARY_DISHES);
  assert.equal(dishGeo.features.length, 30);
});
