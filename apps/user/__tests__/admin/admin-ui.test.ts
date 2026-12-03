import test from "node:test";
import assert from "node:assert/strict";
import { computeRippleGeometry } from "../../hooks/useGlassRipple";
import {
  MAX_PHOTO_BYTES,
  MAX_SOP_NOTES_LENGTH,
  validateImageFileMetadata,
  validateIngredientForm,
  type IngredientFormValues,
} from "../../lib/admin/ingredient-validation";
import {
  USER_GROWTH_SERIES,
  buildRecapCsv,
  formatNumberID,
} from "../../lib/admin/dashboard-data";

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
} from "../../lib/admin/recipes-moderation-data";
import {
  computeTotalCarbonSavedKg,
  reorderArray,
  validateRecipeCreateForm,
  type RecipeCreatePayload,
} from "../../lib/admin/recipe-create-utils";
import {
  INITIAL_EDUCATION_CONTENTS,
  estimateReadingTimeMinutes,
  filterEducationItems,
  sanitizeEditorHtml,
} from "../../lib/admin/education-content-data";
import {
  INITIAL_CULINARY_DISHES,
  INITIAL_PROVINCES,
  buildDishesGeoJson,
  buildProvincesGeoJson,
  getRegionBounds,
  searchProvincesAndIslands,
} from "../../lib/admin/culinary-map-data";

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

import { computePopoverPosition } from "../../lib/admin/popover-position";
import {
  evaluatePasswordStrength,
  validatePasswordChange,
  validateProfileForm,
} from "../../lib/admin/profile-validation";
import {
  clampDomain,
  computeTooltipPlacement,
  getYAxisTicks,
  interpolateSeriesPoints,
  zoomDomainAround,
} from "../../lib/admin/chart-utils";

test("computePopoverPosition flips vertically and shifts horizontally within viewport", () => {
  const pos = computePopoverPosition(
    { top: 750, bottom: 785, left: 1300, right: 1435, width: 135, height: 35 },
    { width: 280, height: 200 },
    { width: 1440, height: 800 },
    "right",
    8
  );
  assert.equal(pos.placement, "top");
  assert.ok(pos.top >= 8 && pos.top + 200 <= 800 - 8);
  assert.ok(pos.left >= 8 && pos.left + 280 <= 1440 - 8);
});

test("validateProfileForm, evaluatePasswordStrength, and validatePasswordChange enforce rules", () => {
  const errs = validateProfileForm({
    fullName: "SR",
    displayName: "",
    email: "invalid-email",
    phone: "12345",
    unit: "Unit",
    location: "Jakarta",
    timezone: "Asia/Jakarta (WIB)",
    language: "id",
    bio: "x".repeat(161),
    avatarUrl: "",
  });
  assert.ok(errs.fullName);
  assert.ok(errs.displayName);
  assert.ok(errs.email);
  assert.ok(errs.phone);
  assert.ok(errs.bio);

  const weak = evaluatePasswordStrength("abc");
  assert.equal(weak.hasMinLength, false);

  const strong = evaluatePasswordStrength("FoodRescue2026!");
  assert.equal(strong.score, 4);

  const pwErrs = validatePasswordChange({
    currentPassword: "",
    newPassword: "short",
    confirmPassword: "other",
  });
  assert.ok(pwErrs.currentPassword);
  assert.ok(pwErrs.newPassword);
  assert.ok(pwErrs.confirmPassword);
});

test("chart-utils handles domain clamping, cursor-centered zoom, tooltip flip, and morphing", () => {
  const zoomed = zoomDomainAround({ start: 0, end: 5 }, 0.5, 0.5, 6);
  assert.ok(zoomed.end - zoomed.start < 5);

  const clamped = clampDomain({ start: -2, end: 10 }, 6);
  assert.equal(clamped.start, 0);
  assert.equal(clamped.end, 5);

  const tip = computeTooltipPlacement(580, 100, 640, 172);
  assert.equal(tip.flipLeft, true);

  assert.deepEqual(getYAxisTicks(15000), [0, 5000, 10000, 15000]);

  const morphed = interpolateSeriesPoints(
    [{ label: "A", shortValue: "0", actual: 0, projected: 0 }],
    [{ label: "A", shortValue: "100", actual: 100, projected: 200 }],
    0.5
  );
  assert.equal(morphed[0].actual, 50);
  assert.equal(morphed[0].projected, 100);
});

import {
  formatCurrencyID,
  formatDateID,
  formatNumberID as formatI18nNumberID,
  formatRelativeTimeID,
  getDictionary,
} from "../../lib/admin/i18n";

test("i18n dictionary provides matching id/en keys and id-ID Intl formatters", () => {
  const id = getDictionary("id");
  const en = getDictionary("en");
  assert.deepEqual(Object.keys(id), Object.keys(en));
  assert.equal(id.nav.dashboard, "Dasbor");
  assert.equal(formatI18nNumberID(12480), "12.480");
  assert.ok(formatCurrencyID(12500).includes("12.500"));
  assert.ok(formatDateID("2026-11-29T00:00:00Z").includes("2026"));
  assert.equal(formatRelativeTimeID(120), "2 jam lalu");
});

import { matchKitchenIconId } from "../../components/admin/icons/kitchen";
import {
  DEFAULT_KITCHEN_EQUIPMENT,
  validateNewEquipment,
} from "../../lib/admin/kitchen-equipment";

test("kitchen icon mapper and custom equipment validation work as expected", () => {
  assert.equal(matchKitchenIconId("Spatula Silikon"), "spatula");
  assert.equal(matchKitchenIconId("Wajan Anti Lengket"), "wajan");
  assert.equal(matchKitchenIconId("Alat Misterius"), "umum");

  const dup = validateNewEquipment("  spatula  ", DEFAULT_KITCHEN_EQUIPMENT);
  assert.equal(dup.ok, false);

  const short = validateNewEquipment("A", DEFAULT_KITCHEN_EQUIPMENT);
  assert.equal(short.ok, false);

  const valid = validateNewEquipment("Sendok Kayu Jati", DEFAULT_KITCHEN_EQUIPMENT);
  assert.equal(valid.ok, true);
});

import {
  MAX_VIDEO_SIZE_BYTES,
  detectRealVideoMime,
  parseVideoEmbedUrl,
  validateVideoFile,
} from "../../lib/admin/data/media";

test("parseVideoEmbedUrl parses YouTube/Vimeo into privacy embeds and rejects invalid URLs", () => {
  const yt = parseVideoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  assert.equal(yt.ok, true);
  if (yt.ok) {
    assert.equal(yt.provider, "youtube");
    assert.equal(yt.videoId, "dQw4w9WgXcQ");
    assert.equal(yt.embedUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  }

  const ytShort = parseVideoEmbedUrl("https://youtu.be/dQw4w9WgXcQ");
  assert.equal(ytShort.ok, true);

  const vimeo = parseVideoEmbedUrl("https://vimeo.com/76979871");
  assert.equal(vimeo.ok, true);
  if (vimeo.ok) {
    assert.equal(vimeo.provider, "vimeo");
    assert.equal(vimeo.embedUrl, "https://player.vimeo.com/video/76979871?dnt=1");
  }

  const bad = parseVideoEmbedUrl("https://example.com/video.mp4");
  assert.equal(bad.ok, false);
});

test("detectRealVideoMime and validateVideoFile verify magic bytes and 50 MB size limit", async () => {
  // MP4 ftyp header
  const mp4Bytes = new Uint8Array([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32,
  ]);
  const mp4File = new File([mp4Bytes], "demo.mp4", { type: "video/mp4" });
  assert.equal(await detectRealVideoMime(mp4File), "video/mp4");
  const mp4Res = await validateVideoFile(mp4File);
  assert.equal(mp4Res.ok, true);

  // WebM EBML header
  const webmBytes = new Uint8Array([
    0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01, 0x42, 0xf7, 0x81,
  ]);
  const webmFile = new File([webmBytes], "clip.webm", { type: "video/webm" });
  assert.equal(await detectRealVideoMime(webmFile), "video/webm");

  // Fake extension with invalid bytes
  const fakeFile = new File([new TextEncoder().encode("not a video!!")], "fake.mp4", {
    type: "video/mp4",
  });
  const fakeRes = await validateVideoFile(fakeFile);
  assert.equal(fakeRes.ok, false);

  // Size > 50 MB
  const oversized = {
    size: MAX_VIDEO_SIZE_BYTES + 1,
    slice: () => new Blob([mp4Bytes]),
  } as unknown as File;
  const overRes = await validateVideoFile(oversized);
  assert.equal(overRes.ok, false);
});

import {
  getDishCategory,
  mergeProvincesWithGeoJson,
} from "../../lib/admin/culinary-map-data";

test("culinary map covers 38 provinces, >=30 dishes in >=10 provinces, and merges GeoJSON", () => {
  assert.equal(INITIAL_PROVINCES.length, 38);
  assert.ok(INITIAL_CULINARY_DISHES.length >= 30);
  const provsWithDishes = new Set(INITIAL_CULINARY_DISHES.map((d) => d.provinceSlug));
  assert.ok(provsWithDishes.size >= 10);
  assert.equal(getDishCategory(INITIAL_CULINARY_DISHES[0]), "Sayur & Buah");

  const merged = mergeProvincesWithGeoJson(INITIAL_PROVINCES, null);
  assert.equal(merged.features.length, 38);
});

import {
  buildOtpAuthUri,
  generateBase32Secret,
  generateRecoveryCodes,
  generateTotpCode,
  verifyTotpCode,
} from "../../lib/admin/auth/totp";
import { renderQrSvgDataUrl } from "../../lib/admin/auth/qr-svg";

test("RFC 6238 Web Crypto TOTP matches test vector, verifies window, and builds QR SVG", async () => {
  // RFC 6238 SHA-1 test vector: secret = "12345678901234567890" -> Base32 GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ
  // At t = 59s (59000ms), 8-digit = 94287082 -> 6-digit = 287082
  const rfcSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  const codeAt59 = await generateTotpCode(rfcSecret, 59_000);
  assert.equal(codeAt59, "287082");
  assert.equal(await verifyTotpCode(rfcSecret, "287082", 1, 59_000), true);
  assert.equal(await verifyTotpCode(rfcSecret, "000000", 1, 59_000), false);

  const secret = generateBase32Secret(20);
  assert.ok(secret.length >= 32);
  const uri = buildOtpAuthUri({
    issuer: "Sirkula Admin",
    accountName: "admin@sirkula.id",
    secret,
  });
  assert.ok(uri.startsWith("otpauth://totp/"));

  const qr = renderQrSvgDataUrl(uri);
  assert.ok(qr.startsWith("data:image/svg+xml"));

  const recovery = generateRecoveryCodes(10);
  assert.equal(recovery.length, 10);
  assert.ok(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(recovery[0]));
});

test("NIST 800-63B password policy accepts passphrase without forced symbols and blocks common/identity passwords", () => {
  // Valid 12+ char lowercase passphrase (no uppercase/number/symbol)
  const ok = validatePasswordChange({
    currentPassword: "old-password-1",
    newPassword: "kopi tubruk pagi hari",
    confirmPassword: "kopi tubruk pagi hari",
    fullName: "Siti Rahmawati",
    email: "siti.rahmawati@sirkula.id",
  });
  assert.equal(ok.newPassword, undefined);

  // Common weak password blocked
  const common = validatePasswordChange({
    currentPassword: "old-password-1",
    newPassword: "password123",
    confirmPassword: "password123",
  });
  assert.ok(common.newPassword);

  // Identity substring blocked
  const identityErr = validatePasswordChange({
    currentPassword: "old-password-1",
    newPassword: "rahasia siti rahmawati",
    confirmPassword: "rahasia siti rahmawati",
    fullName: "Siti Rahmawati",
    email: "siti.rahmawati@sirkula.id",
  });
  assert.ok(identityErr.newPassword);
});

import {
  assertPermission,
  hasPermission,
  maskEmail,
  maskPhone,
} from "../../lib/admin/rbac";
import {
  INITIAL_MANAGED_USERS,
  generateTemporaryPassword,
} from "../../lib/admin/users-data";

test("RBAC matrix enforces permissions per role and masks PII properly", () => {
  assert.equal(hasPermission("Super Admin", "pengguna:hapus_permanen"), true);
  assert.equal(hasPermission("Hanya-Lihat", "pengguna:hapus_permanen"), false);
  assert.equal(hasPermission("Verifikator Mitra", "mitra:verifikasi"), true);
  assert.equal(hasPermission("Editor Konten", "edukasi:kelola"), true);
  assert.throws(() => assertPermission("Hanya-Lihat", "pengguna:ubah"));

  assert.equal(maskEmail("siti.rahmawati@sirkula.id").startsWith("si"), true);
  assert.ok(maskEmail("siti.rahmawati@sirkula.id").includes("***@sirkula.id"));
  assert.ok(maskPhone("+6281234567890").includes("••••"));
});

test("managed users dataset has >=40 records and temporary password uses CSPRNG", () => {
  assert.ok(INITIAL_MANAGED_USERS.length >= 40);
  const p1 = generateTemporaryPassword(14);
  const p2 = generateTemporaryPassword(14);
  assert.equal(p1.length, 14);
  assert.notEqual(p1, p2);
});
