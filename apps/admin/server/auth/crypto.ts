import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const STEP_UP_COOKIE_NAME = "sirkula_admin_step_up";
export const STEP_UP_TTL_MS = 5 * 60 * 1000; // 5 menit

const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeRecoveryCode(raw: string): string {
  return raw.replace(/[\s-]/g, "").toUpperCase();
}

export function generatePlainRecoveryCodes(count = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = randomBytes(8);
    let chars = "";
    for (let j = 0; j < 8; j++) {
      chars += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${chars.slice(0, 4)}-${chars.slice(4, 8)}`);
  }
  return codes;
}

export function hashRecoveryCode(
  plainCode: string,
  existingSalt?: string
): { salt: string; codeHash: string } {
  const salt = existingSalt ?? randomBytes(16).toString("hex");
  const normalized = normalizeRecoveryCode(plainCode);
  const codeHash = createHash("sha256")
    .update(`${salt}:${normalized}`, "utf8")
    .digest("hex");
  return { salt, codeHash };
}

export function verifyRecoveryCodeHash(
  plainCode: string,
  salt: string,
  expectedHash: string
): boolean {
  if (!plainCode || !expectedHash) return false;
  const { codeHash } = hashRecoveryCode(plainCode, salt);
  const a = Buffer.from(codeHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Membuat token cookie step-up bertanda tangan HMAC-SHA256 (`userId.expiresAt.sig`).
 */
export function createSignedStepUpToken(
  userId: string,
  expiresAtMs: number,
  signingSecret: string
): string {
  const payload = `${userId}.${expiresAtMs}`;
  const sig = createHmac("sha256", signingSecret)
    .update(payload, "utf8")
    .digest("base64url");
  return `${payload}.${sig}`;
}

/**
 * Memverifikasi keaslian dan masa berlaku token step-up.
 * Mengembalikan timestamp `expiresAtMs` bila valid, atau `null` bila tidak sah/kedaluwarsa.
 */
export function verifySignedStepUpToken(
  token: string | undefined | null,
  expectedUserId: string,
  signingSecret: string,
  nowMs = Date.now()
): number | null {
  if (!token || !expectedUserId || !signingSecret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [uid, expStr, sig] = parts;
  if (uid !== expectedUserId) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= nowMs) return null;

  const expectedSig = createHmac("sha256", signingSecret)
    .update(`${uid}.${expStr}`, "utf8")
    .digest("base64url");

  const bufA = Buffer.from(sig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !timingSafeEqual(bufA, bufB)) {
    return null;
  }
  return exp;
}
