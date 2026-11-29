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
