import "server-only";
import { createHash, randomBytes } from "node:crypto";
import {
  INVITE_CODE_ALPHABET,
  INVITE_CODE_DEFAULT_LENGTH,
  formatInviteCode,
  normalizeInviteCode,
} from "@/lib/admin/invite-code";

export function hashInviteCode(rawCode: string): string {
  const clean = normalizeInviteCode(rawCode);
  return createHash("sha256").update(clean, "utf8").digest("hex");
}

export function generateAdminInviteCode(
  length: number = INVITE_CODE_DEFAULT_LENGTH
): {
  plainCode: string;
  formattedCode: string;
  codeHash: string;
} {
  const targetLen = Math.max(16, Math.min(32, Math.floor(length)));
  const bytes = randomBytes(targetLen);
  const alphabetLen = INVITE_CODE_ALPHABET.length; // 32 (power of 2 -> no modulo bias)
  let plainCode = "";
  for (let i = 0; i < targetLen; i += 1) {
    plainCode += INVITE_CODE_ALPHABET[bytes[i] % alphabetLen];
  }
  return {
    plainCode,
    formattedCode: formatInviteCode(plainCode),
    codeHash: hashInviteCode(plainCode),
  };
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashClientIp(ip: string): string {
  const clean = ip.trim();
  if (!clean || clean === "unknown") return "unknown";
  return createHash("sha256").update(`sirkula-invite-ip:${clean}`, "utf8").digest("hex");
}
