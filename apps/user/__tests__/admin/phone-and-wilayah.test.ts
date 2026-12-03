import test from "node:test";
import assert from "node:assert/strict";
import {
  formatInternationalDisplay,
  formatPhoneTyping,
  getAllCountries,
  getOrderedCountries,
  parseAndValidatePhone,
  searchCountries,
} from "../../lib/admin/phone-utils";
import {
  WILAYAH_PROVINCES,
  WILAYAH_REGENCIES,
  WILAYAH_REGIONS,
  getProvinceByCode,
  getRegenciesByProvince,
} from "../../lib/admin/data/wilayah";

test("PhoneInput: daftar negara lengkap (>230) dan Negara Populer di atas", () => {
  const all = getAllCountries();
  assert.ok(all.length >= 230, `Jumlah negara seharusnya >= 230, dapat ${all.length}`);
  const { popular } = getOrderedCountries();
  assert.equal(popular[0]?.iso2, "ID");
  assert.ok(popular.some((c) => c.iso2 === "MY"));
  assert.ok(popular.some((c) => c.iso2 === "SG"));
  assert.ok(popular.some((c) => c.iso2 === "JP"));
});

test("PhoneInput: pencarian negara lewat nama Indonesia, Inggris, ISO, dan kode panggil", () => {
  assert.ok(searchCountries("Jepang").some((c) => c.iso2 === "JP"));
  assert.ok(searchCountries("Japan").some((c) => c.iso2 === "JP"));
  assert.ok(searchCountries("ID").some((c) => c.iso2 === "ID"));
  assert.ok(searchCountries("+62").some((c) => c.iso2 === "ID"));
  assert.ok(searchCountries("65").some((c) => c.iso2 === "SG"));
});

test("PhoneInput: membuang 0 di depan dan menghasilkan E.164 valid", () => {
  const typed = formatPhoneTyping("081234567890", "ID");
  assert.equal(typed.e164, "+6281234567890");
  assert.equal(typed.detectedCountry, "ID");

  const parsed = parseAndValidatePhone("081234567890", "ID");
  assert.equal(parsed.valid, true);
  assert.equal(parsed.e164, "+6281234567890");
  assert.ok(formatInternationalDisplay(parsed.e164).startsWith("+62"));
});

test("PhoneInput: deteksi tempel nomor internasional dan validasi berbagai negara", () => {
  const sg = formatPhoneTyping("+65 9123 4567", "ID");
  assert.equal(sg.detectedCountry, "SG");
  assert.equal(sg.e164, "+6591234567");
  assert.equal(parseAndValidatePhone(sg.e164, "SG").valid, true);

  const us = parseAndValidatePhone("+14155552671", "US");
  assert.equal(us.valid, true);
  assert.equal(us.country, "US");

  const jp = parseAndValidatePhone("+819012345678", "JP");
  assert.equal(jp.valid, true);

  const invalidId = parseAndValidatePhone("+62812", "ID");
  assert.equal(invalidId.valid, false);
  assert.ok(invalidId.errorMessage?.toLowerCase().includes("pendek"));
});

test("Wilayah Indonesia: 7 region, 38 provinsi (termasuk 4 Papua baru), 514 kab/kota", () => {
  assert.equal(WILAYAH_REGIONS.length, 7);
  assert.equal(WILAYAH_PROVINCES.length, 38);
  assert.equal(WILAYAH_REGENCIES.length, 514);
  assert.equal(getProvinceByCode("93")?.name, "Papua Selatan");
  assert.equal(getProvinceByCode("94")?.name, "Papua Tengah");
  assert.equal(getProvinceByCode("95")?.name, "Papua Pegunungan");
  assert.equal(getProvinceByCode("96")?.name, "Papua Barat Daya");
  assert.ok(getRegenciesByProvince("35").length >= 38);
});
