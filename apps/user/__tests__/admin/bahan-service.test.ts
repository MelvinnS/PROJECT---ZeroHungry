import test from "node:test";
import assert from "node:assert/strict";
import {
  IngredientCategoryInputSchema,
  IngredientInputSchema,
  isMissingTableError,
  isValidIngredientPhotoUrl,
  mapDbCategory,
  mapDbIngredient,
  slugifyCategoryId,
} from "../../lib/admin/bahan-schema";

test("IngredientInputSchema: menerima payload bahan yang valid", () => {
  const parsed = IngredientInputSchema.safeParse({
    name: "Pisang Kepok Matang",
    category_id: "cat-buah",
    shelf_life_value: 5,
    shelf_life_unit: "hari",
    temperature: "room",
    portion_factor: 6.5,
    carbon_factor: 0.8,
    notes: "Simpan di tempat sejuk dan kering",
    photo_url: null,
  });

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.name, "Pisang Kepok Matang");
    assert.equal(parsed.data.shelf_life_value, 5);
    assert.equal(parsed.data.portion_factor, 6.5);
  }
});

test("IngredientInputSchema: menolak nama terlalu pendek, suhu salah, dan faktor <= 0", () => {
  const parsed = IngredientInputSchema.safeParse({
    name: "A",
    category_id: "",
    shelf_life_value: 0,
    shelf_life_unit: "tahun",
    temperature: "oven",
    portion_factor: -2,
    carbon_factor: -1,
  });

  assert.equal(parsed.success, false);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    assert.ok(flat.name);
    assert.ok(flat.category_id);
    assert.ok(flat.shelf_life_value);
    assert.ok(flat.shelf_life_unit);
    assert.ok(flat.temperature);
    assert.ok(flat.portion_factor);
    assert.ok(flat.carbon_factor);
  }
});

test("IngredientCategoryInputSchema: validasi nama dan warna hex", () => {
  const ok = IngredientCategoryInputSchema.safeParse({
    name: "Produk Fermentasi",
    icon: "leaf",
    color: "#1B6B3A",
  });
  assert.equal(ok.success, true);

  const badColor = IngredientCategoryInputSchema.safeParse({
    name: "Produk Fermentasi",
    color: "hijau",
  });
  assert.equal(badColor.success, false);
});

test("isValidIngredientPhotoUrl: hanya mengizinkan bucket ingredient-photos dari Supabase proyek", () => {
  const base = "https://contoh.supabase.co";
  assert.equal(isValidIngredientPhotoUrl(null, base), true);
  assert.equal(
    isValidIngredientPhotoUrl(
      "https://contoh.supabase.co/storage/v1/object/public/ingredient-photos/uid/foto.jpg",
      base
    ),
    true
  );
  assert.equal(
    isValidIngredientPhotoUrl(
      "https://contoh.supabase.co/storage/v1/object/public/resep-foto/uid/foto.jpg",
      base
    ),
    false
  );
  assert.equal(
    isValidIngredientPhotoUrl("https://evil.example.com/x.jpg", base),
    false
  );
});

test("mapDbIngredient dan mapDbCategory memetakan baris mentah dengan aman", () => {
  const cat = mapDbCategory({
    id: "cat-buah",
    name: "Buah Segar",
    icon: "apple",
    color: "#16A34A",
    parent_id: null,
    is_default: true,
    created_at: "2026-12-03T00:00:00Z",
  });
  assert.equal(cat.id, "cat-buah");
  assert.equal(cat.is_default, true);
  assert.equal(cat.parent_id, null);

  const ing = mapDbIngredient({
    id: "11111111-1111-1111-1111-111111111111",
    sku: "BHN-001",
    name: "Tempe Sisa Kemarin",
    category_id: "cat-kedelai",
    shelf_life_value: "3",
    shelf_life_unit: "hari",
    temperature: "fridge",
    portion_factor: "8.5",
    carbon_factor: "1.2",
    notes: "Bungkus rapat",
    photo_url: null,
    created_by: null,
    created_at: "2026-12-03T00:00:00Z",
    updated_at: "2026-12-03T00:00:00Z",
  });
  assert.equal(ing.sku, "BHN-001");
  assert.equal(ing.shelf_life_value, 3);
  assert.equal(ing.portion_factor, 8.5);
  assert.equal(ing.carbon_factor, 1.2);
  assert.equal(ing.temperature, "fridge");
});

test("isMissingTableError mengenali kode 42P01 dan PGRST205 serta slugifyCategoryId valid", () => {
  assert.equal(isMissingTableError({ code: "42P01" }), true);
  assert.equal(isMissingTableError({ code: "PGRST205" }), true);
  assert.equal(
    isMissingTableError({ message: 'relation "public.ingredients" does not exist' }),
    true
  );
  assert.equal(isMissingTableError({ code: "23505", message: "duplicate key" }), false);

  const slug = slugifyCategoryId("Olahan Singkong & Ubi");
  assert.match(slug, /^cat-olahan-singkong-ubi-[a-z0-9]+$/);
});
