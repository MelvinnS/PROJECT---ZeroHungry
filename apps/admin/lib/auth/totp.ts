/**
 * Implementasi RFC 6238 TOTP di klien menggunakan Web Crypto API (HMAC-SHA1, 30 dtk, 6 digit).
 * CATATAN KEAMANAN: Dalam mode demo, secret disimpan di peramban. Di produksi, secret TOTP
 * wajib dibuat, dienkripsi, dan diverifikasi di server (lihat docs/kontrak/panduan-auth.md).
 */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/=+$/g, "").replace(/\s+/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) {
      throw new Error("Karakter Base32 tidak valid.");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return base32Encode(bytes);
}

export function buildOtpAuthUri(params: {
  issuer: string;
  accountName: string;
  secret: string;
}): string {
  const label = `${encodeURIComponent(params.issuer)}:${encodeURIComponent(
    params.accountName
  )}`;
  const query = new URLSearchParams({
    secret: params.secret,
    issuer: params.issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

async function computeHotp(
  secretBytes: Uint8Array,
  counter: number,
  digits = 6
): Promise<string> {
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const rawKey = new Uint8Array(secretBytes).buffer;
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const hmac = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, counterBuf)
  );
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binary % 10 ** digits;
  return String(otp).padStart(digits, "0");
}

export async function generateTotpCode(
  secret: string,
  timestampMs = Date.now(),
  periodSec = 30,
  digits = 6
): Promise<string> {
  const secretBytes = base32Decode(secret);
  const counter = Math.floor(timestampMs / 1000 / periodSec);
  return computeHotp(secretBytes, counter, digits);
}

export async function verifyTotpCode(
  secret: string,
  code: string,
  windowSteps = 1,
  timestampMs = Date.now(),
  periodSec = 30
): Promise<boolean> {
  const cleanCode = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const secretBytes = base32Decode(secret);
  const baseCounter = Math.floor(timestampMs / 1000 / periodSec);
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const candidate = await computeHotp(secretBytes, baseCounter + delta, 6);
    if (candidate === cleanCode) return true;
  }
  return false;
}

export function generateRecoveryCodes(count = 10): string[] {
  const charset = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const buf = new Uint8Array(8);
    globalThis.crypto.getRandomValues(buf);
    let raw = "";
    for (let j = 0; j < 8; j += 1) {
      raw += charset[buf[j] % charset.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}
