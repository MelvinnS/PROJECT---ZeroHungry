import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_INGREDIENT_CATEGORIES,
  formatDecimalId,
  formatShelfLifeId,
  parseShelfLife,
  validateNewCategoryName,
} from "../lib/data/ingredient-categories";
import { INGREDIENT_TABLE_COLUMNS } from "../components/features/ingredients/IngredientsPage";

test("Database Bahan: 23 kategori bawaan lengkap dan deteksi duplikat case/spasi-insensitive", () => {
  assert.equal(DEFAULT_INGREDIENT_CATEGORIES.length, 23);
  assert.ok(validateNewCategoryName("ab", DEFAULT_INGREDIENT_CATEGORIES) !== null);
  assert.ok(
    validateNewCategoryName("  buah   segar ", DEFAULT_INGREDIENT_CATEGORIES) !== null
  );
  assert.equal(
    validateNewCategoryName("Fermentasi Tradisional", DEFAULT_INGREDIENT_CATEGORIES),
    null
  );
});

test("Database Bahan: format id-ID dan umur simpan angka + satuan", () => {
  assert.equal(formatDecimalId(5.4, 1), "5,4");
  assert.equal(formatDecimalId(2.84, 2), "2,84");
  assert.equal(formatShelfLifeId(5.4, "hari"), "5,4 Hari");
  assert.deepEqual(parseShelfLife("2 Minggu"), { amount: "2", unit: "minggu" });
});

test("Database Bahan: definisi kolom tabel sejajar (8 kolom: Pilih..Aksi)", () => {
  assert.equal(INGREDIENT_TABLE_COLUMNS.length, 8);
  assert.equal(INGREDIENT_TABLE_COLUMNS[0].key, "select");
  assert.equal(INGREDIENT_TABLE_COLUMNS[7].key, "actions");
});
