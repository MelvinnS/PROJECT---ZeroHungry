export const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const INVITE_CODE_MIN_LENGTH = 16;
export const INVITE_CODE_DEFAULT_LENGTH = 20;
export const GENERIC_INVITE_ERROR = "Kode tidak valid atau kedaluwarsa";

export type AdminInviteStatus =
  | "aktif"
  | "terpakai"
  | "kedaluwarsa"
  | "dicabut";

export interface AdminInviteRecord {
  id: string;
  role_target: "admin";
  dibuat_oleh: string;
  dibuat_oleh_nama: string;
  dibuat_pada: string;
  kedaluwarsa: string;
  dipakai_oleh: string | null;
  dipakai_oleh_nama: string | null;
  dipakai_pada: string | null;
  dicabut: boolean;
  dicabut_pada: string | null;
  catatan: string | null;
  status: AdminInviteStatus;
}

/**
 * Menormalisasi kode undangan: buang spasi/tanda hubung/karakter non-alfanumerik
 * dan ubah menjadi huruf kapital agar mudah diketik tanpa sensitif huruf/strip.
 */
export function normalizeInviteCode(raw: string): string {
  return raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

/**
 * Memformat kode bersih ke kelompok 4 karakter dipisah tanda hubung (XXXX-XXXX-...).
 */
export function formatInviteCode(cleanCode: string): string {
  const normalized = normalizeInviteCode(cleanCode);
  return normalized.match(/.{1,4}/g)?.join("-") ?? normalized;
}

/**
 * Memvalidasi panjang minimal kode setelah dinormalisasi (>= 16 karakter).
 */
export function isValidInviteCodeFormat(raw: string): boolean {
  const normalized = normalizeInviteCode(raw);
  return normalized.length >= INVITE_CODE_MIN_LENGTH && normalized.length <= 64;
}

/**
 * Menghitung status undangan berdasarkan flag dicabut, pemakaian, dan kedaluwarsa.
 */
export function computeInviteStatus(
  invite: {
    dicabut: boolean;
    dipakai_oleh: string | null;
    kedaluwarsa: string | Date;
  },
  now: Date = new Date()
): AdminInviteStatus {
  if (invite.dicabut) return "dicabut";
  if (invite.dipakai_oleh) return "terpakai";
  const exp =
    invite.kedaluwarsa instanceof Date
      ? invite.kedaluwarsa
      : new Date(invite.kedaluwarsa);
  if (Number.isNaN(exp.getTime()) || exp.getTime() <= now.getTime()) {
    return "kedaluwarsa";
  }
  return "aktif";
}
