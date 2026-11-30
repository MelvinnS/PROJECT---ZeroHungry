import {
  WILAYAH_PROVINCES,
  WILAYAH_REGIONS,
  type WilayahProvince,
  type WilayahRegion,
} from "./provinces";
import { WILAYAH_REGENCIES, type WilayahRegency } from "./regencies";

export {
  WILAYAH_PROVINCES,
  WILAYAH_REGIONS,
  WILAYAH_REGENCIES,
  type WilayahProvince,
  type WilayahRegion,
  type WilayahRegency,
};

export interface WilayahDistrict {
  code: string;
  name: string;
}

export interface WilayahSelection {
  region?: WilayahRegion | "";
  provinceCode: string;
  regencyCode: string;
  districtCode?: string;
}

const PROVINCE_BY_CODE = new Map<string, WilayahProvince>(
  WILAYAH_PROVINCES.map((p) => [p.code, p])
);

const PROVINCE_BY_SLUG = new Map<string, WilayahProvince>(
  WILAYAH_PROVINCES.map((p) => [p.slug, p])
);

const REGENCY_BY_CODE = new Map<string, WilayahRegency>(
  WILAYAH_REGENCIES.map((r) => [r.code, r])
);

const REGENCIES_BY_PROVINCE = new Map<string, WilayahRegency[]>();
for (const reg of WILAYAH_REGENCIES) {
  const arr = REGENCIES_BY_PROVINCE.get(reg.provinceCode) ?? [];
  arr.push(reg);
  REGENCIES_BY_PROVINCE.set(reg.provinceCode, arr);
}

const DISTRICT_CACHE = new Map<string, WilayahDistrict[]>();

export function getProvinceByCode(code: string): WilayahProvince | undefined {
  return PROVINCE_BY_CODE.get(code.trim());
}

export function getProvinceBySlug(slug: string): WilayahProvince | undefined {
  return PROVINCE_BY_SLUG.get(slug.trim());
}

export function getRegencyByCode(code: string): WilayahRegency | undefined {
  return REGENCY_BY_CODE.get(code.trim());
}

export function getProvincesByRegion(region?: WilayahRegion | ""): WilayahProvince[] {
  if (!region) return WILAYAH_PROVINCES;
  return WILAYAH_PROVINCES.filter((p) => p.region === region);
}

export function getRegenciesByProvince(provinceCode: string): WilayahRegency[] {
  return REGENCIES_BY_PROVINCE.get(provinceCode.trim()) ?? [];
}

/**
 * Lazy-load daftar kecamatan per kabupaten/kota dari file JSON statis terpisah
 * di /data/wilayah/kecamatan/<regencyCode>.json.
 */
export async function loadDistrictsByRegency(
  regencyCode: string
): Promise<WilayahDistrict[]> {
  const code = regencyCode.trim();
  if (!code) return [];
  const cached = DISTRICT_CACHE.get(code);
  if (cached) return cached;
  if (typeof window === "undefined") return [];
  try {
    const res = await fetch(`/data/wilayah/kecamatan/${encodeURIComponent(code)}.json`);
    if (!res.ok) return [];
    const data = (await res.json()) as WilayahDistrict[];
    if (Array.isArray(data)) {
      DISTRICT_CACHE.set(code, data);
      return data;
    }
    return [];
  } catch {
    return [];
  }
}

export function formatWilayahLabel(sel: {
  provinceCode?: string;
  regencyCode?: string;
  districtName?: string;
}): string {
  const parts: string[] = [];
  if (sel.districtName) parts.push(sel.districtName);
  const reg = sel.regencyCode ? getRegencyByCode(sel.regencyCode) : undefined;
  if (reg) parts.push(reg.name);
  const prov = sel.provinceCode ? getProvinceByCode(sel.provinceCode) : undefined;
  if (prov) parts.push(prov.name);
  return parts.join(", ") || "Belum dipilih";
}

/**
 * Resolusi nama kota/provinsi lama (teks bebas) ke kode Kemendagri.
 */
export function resolveLegacyWilayahText(text: string): WilayahSelection {
  const clean = text.trim().toLowerCase();
  if (!clean) {
    return { provinceCode: "", regencyCode: "", districtCode: "" };
  }
  const exactReg = WILAYAH_REGENCIES.find(
    (r) =>
      r.name.toLowerCase() === clean ||
      r.name.toLowerCase().replace(/^(kota|kab\.)\s+/i, "") === clean
  );
  if (exactReg) {
    const prov = getProvinceByCode(exactReg.provinceCode);
    return {
      region: prov?.region ?? "",
      provinceCode: exactReg.provinceCode,
      regencyCode: exactReg.code,
      districtCode: "",
    };
  }
  const partialReg = WILAYAH_REGENCIES.find((r) =>
    r.name.toLowerCase().includes(clean) ||
    clean.includes(r.name.toLowerCase().replace(/^(kota|kab\.)\s+/i, ""))
  );
  if (partialReg) {
    const prov = getProvinceByCode(partialReg.provinceCode);
    return {
      region: prov?.region ?? "",
      provinceCode: partialReg.provinceCode,
      regencyCode: partialReg.code,
      districtCode: "",
    };
  }
  const prov = WILAYAH_PROVINCES.find(
    (p) =>
      p.name.toLowerCase().includes(clean) ||
      p.capital.toLowerCase().includes(clean)
  );
  if (prov) {
    const firstReg = getRegenciesByProvince(prov.code)[0];
    return {
      region: prov.region,
      provinceCode: prov.code,
      regencyCode: firstReg?.code ?? "",
      districtCode: "",
    };
  }
  return { provinceCode: "", regencyCode: "", districtCode: "" };
}
