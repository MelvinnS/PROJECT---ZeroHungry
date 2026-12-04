import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_INGREDIENT_CATEGORIES,
  computeCategoryStats,
  formatDecimalId,
  formatShelfLifeId,
  getCategoryMetadata,
  normalizeLegacyCategory,
  parseShelfLife,
  shelfLifeToDays,
  validateNewCategoryName,
} from "../../lib/admin/data/ingredient-categories";
import { INITIAL_INGREDIENTS } from "../../lib/admin/dashboard-data";
import { INGREDIENT_TABLE_COLUMNS } from "../../components/admin/features/ingredients/IngredientsPage";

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


test("Panel Informasi Kategori: hitung statistik live dari daftar bahan", () => {
  assert.equal(shelfLifeToDays("2 Minggu"), 14);
  assert.equal(shelfLifeToDays("3 Bulan"), 90);
  assert.equal(normalizeLegacyCategory("Produk Dairy"), "Susu & Produk Dairy");

  const stats = computeCategoryStats("Buah Segar", INITIAL_INGREDIENTS);
  assert.ok(stats.count >= 1);
  assert.ok(stats.avgShelfLifeDays > 0);
  assert.ok(stats.avgCarbonFactor > 0);
  assert.ok(stats.topItems.length <= 5);

  const meta = getCategoryMetadata("Buah Segar");
  assert.ok(meta.description.length > 10);
  assert.ok(meta.storageTip.length > 10);
});
