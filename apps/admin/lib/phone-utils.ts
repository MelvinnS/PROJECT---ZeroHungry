import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
} from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";

export interface CountryItem {
  iso2: CountryCode;
  callingCode: string; // e.g. "62"
  dialCode: string; // e.g. "+62"
  nameId: string;
  nameEn: string;
  popular: boolean;
}

export const POPULAR_COUNTRY_CODES: CountryCode[] = [
  "ID",
  "MY",
  "SG",
  "BN",
  "TL",
  "PH",
  "TH",
  "AU",
  "SA",
  "JP",
  "KR",
  "US",
  "GB",
];

const POPULAR_SET = new Set<CountryCode>(POPULAR_COUNTRY_CODES);

let cachedCountries: CountryItem[] | null = null;

export function getAllCountries(): CountryItem[] {
  if (cachedCountries) return cachedCountries;

  const displayId =
    typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(["id"], { type: "region" })
      : null;
  const displayEn =
    typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
      ? new Intl.DisplayNames(["en"], { type: "region" })
      : null;

  const list: CountryItem[] = getCountries().map((iso2) => {
    const callingCode = getCountryCallingCode(iso2);
    const nameId = displayId?.of(iso2) ?? iso2;
    const nameEn = displayEn?.of(iso2) ?? iso2;
    return {
      iso2,
      callingCode,
      dialCode: `+${callingCode}`,
      nameId,
      nameEn,
      popular: POPULAR_SET.has(iso2),
    };
  });

  list.sort((a, b) => a.nameId.localeCompare(b.nameId, "id"));
  cachedCountries = list;
  return list;
}

export function getOrderedCountries(): {
  popular: CountryItem[];
  others: CountryItem[];
} {
  const all = getAllCountries();
  const byIso = new Map(all.map((c) => [c.iso2, c]));
  const popular = POPULAR_COUNTRY_CODES.map((code) => byIso.get(code)).filter(
    (c): c is CountryItem => Boolean(c)
  );
  const others = all.filter((c) => !POPULAR_SET.has(c.iso2));
  return { popular, others };
}

export function searchCountries(query: string): CountryItem[] {
  const q = query.trim().toLowerCase();
  const { popular, others } = getOrderedCountries();
  const combined = [...popular, ...others];
  if (!q) return combined;

  const strippedPlus = q.startsWith("+") ? q.slice(1) : q;
  return combined.filter(
    (c) =>
      c.nameId.toLowerCase().includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.iso2.toLowerCase() === q ||
      c.iso2.toLowerCase().includes(q) ||
      c.callingCode.startsWith(strippedPlus) ||
      c.dialCode.startsWith(q)
  );
}

export function getExamplePlaceholder(country: CountryCode): string {
  try {
    const ex = getExampleNumber(country, examples);
    if (ex) {
      const nat = ex.formatNational();
      return nat.replace(/^0+/, "");
    }
  } catch {
    // fallback below
  }
  return country === "ID" ? "812-3456-7890" : "812 345 6789";
}

export interface PhoneValidationResult {
  valid: boolean;
  e164: string;
  international: string;
  national: string;
  country: CountryCode;
  errorMessage: string | null;
}

export function normalizeLeadingZeroForDial(
  rawNational: string,
  country: CountryCode
): string {
  const cleaned = rawNational.trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("+")) return cleaned;
  // Buang 0 di depan pada nomor lokal (mis. 0812 -> 812 untuk +62)
  const callingCode = getCountryCallingCode(country);
  const digits = cleaned.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `+${callingCode}${digits.replace(/^0+/, "")}`;
  }
  return `+${callingCode}${digits}`;
}

export function parseAndValidatePhone(
  input: string,
  defaultCountry: CountryCode = "ID"
): PhoneValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      e164: "",
      international: "",
      national: "",
      country: defaultCountry,
      errorMessage: "Nomor telepon wajib diisi.",
    };
  }

  const candidate = trimmed.startsWith("+")
    ? trimmed
    : normalizeLeadingZeroForDial(trimmed, defaultCountry);

  const parsed = parsePhoneNumberFromString(candidate, defaultCountry);
  const resolvedCountry = (parsed?.country ?? defaultCountry) as CountryCode;
  const countryName =
    getAllCountries().find((c) => c.iso2 === resolvedCountry)?.nameId ??
    resolvedCountry;

  if (parsed && parsed.isValid()) {
    return {
      valid: true,
      e164: parsed.number,
      international: parsed.formatInternational(),
      national: parsed.formatNational(),
      country: resolvedCountry,
      errorMessage: null,
    };
  }

  const lenErr = validatePhoneNumberLength(candidate, resolvedCountry);
  let errorMessage = `Nomor telepon tidak valid untuk ${countryName}.`;
  if (lenErr === "TOO_SHORT") {
    errorMessage = `Nomor telepon terlalu pendek untuk ${countryName}.`;
  } else if (lenErr === "TOO_LONG") {
    errorMessage = `Nomor telepon terlalu panjang untuk ${countryName}.`;
  } else if (lenErr === "INVALID_COUNTRY") {
    errorMessage = "Kode negara telepon tidak dikenali.";
  }

  return {
    valid: false,
    e164: parsed?.number ?? candidate.replace(/[^\d+]/g, ""),
    international: parsed ? parsed.formatInternational() : candidate,
    national: parsed ? parsed.formatNational() : trimmed,
    country: resolvedCountry,
    errorMessage,
  };
}

export function formatPhoneTyping(
  rawInput: string,
  country: CountryCode
): { formattedNational: string; detectedCountry: CountryCode; e164: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { formattedNational: "", detectedCountry: country, e164: "" };
  }

  // Jika pengguna menempel nomor internasional lengkap (+...)
  if (trimmed.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(trimmed);
    if (parsed?.country) {
      const calling = getCountryCallingCode(parsed.country);
      const intl = new AsYouType(parsed.country).input(trimmed);
      const nat = intl.replace(new RegExp(`^\\+${calling}\\s*`), "");
      return {
        formattedNational: nat,
        detectedCountry: parsed.country,
        e164: parsed.number,
      };
    }
  }

  const digits = trimmed.replace(/[^\d]/g, "");
  const withoutZero = digits.replace(/^0+/, "");
  const calling = getCountryCallingCode(country);
  if (!withoutZero) {
    return { formattedNational: "", detectedCountry: country, e164: "" };
  }

  const fullE164Candidate = `+${calling}${withoutZero}`;
  const formattedIntl = new AsYouType(country).input(fullE164Candidate);
  const formattedNational = formattedIntl.replace(
    new RegExp(`^\\+${calling}\\s*`),
    ""
  );
  return {
    formattedNational,
    detectedCountry: country,
    e164: fullE164Candidate,
  };
}

export function formatInternationalDisplay(e164OrRaw: string): string {
  if (!e164OrRaw) return "-";
  const parsed = parsePhoneNumberFromString(e164OrRaw, "ID");
  if (parsed) return parsed.formatInternational();
  return e164OrRaw;
}

export function detectCountryFromE164(
  e164: string,
  fallback: CountryCode = "ID"
): CountryCode {
  if (!e164) return fallback;
  const parsed = parsePhoneNumberFromString(e164, fallback);
  return (parsed?.country ?? fallback) as CountryCode;
}
