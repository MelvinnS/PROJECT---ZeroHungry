/**
 * Lapisan RBAC Terpusat (Client Demo Mode).
 * CATATAN: Di mode demo penegakan hanya di klien. Di produksi wajib ditegakkan ulang
 * pada server / Supabase RLS & Edge Functions (lihat docs/kontrak/panduan-auth.md).
 */

export type RbacRole =
  | "Super Admin"
  | "Kurator Resep"
  | "Verifikator Mitra"
  | "Editor Konten"
  | "Analis"
  | "Hanya-Lihat";

export type RbacPermission =
  | "dasbor:lihat"
  | "pengguna:lihat"
  | "pengguna:tambah"
  | "pengguna:ubah"
  | "pengguna:ubah_peran"
  | "pengguna:reset_sandi"
  | "pengguna:nonaktifkan"
  | "pengguna:hapus_permanen"
  | "pengguna:lihat_kontak_penuh"
  | "pengguna:ekspor"
  | "pengguna:pdp_hapus"
  | "mitra:verifikasi"
  | "resep:moderasi"
  | "resep:buat"
  | "edukasi:kelola"
  | "peta:kelola"
  | "peran:kelola"
  | "audit:lihat"
  | "audit:ekspor";

export const RBAC_ROLES: RbacRole[] = [
  "Super Admin",
  "Kurator Resep",
  "Verifikator Mitra",
  "Editor Konten",
  "Analis",
  "Hanya-Lihat",
];

export const RBAC_PERMISSION_LABELS: Record<RbacPermission, string> = {
  "dasbor:lihat": "Lihat Dasbor & KPI",
  "pengguna:lihat": "Lihat Daftar Pengguna",
  "pengguna:tambah": "Tambah Akun Pengguna",
  "pengguna:ubah": "Ubah Profil & Status Pengguna",
  "pengguna:ubah_peran": "Ubah Peran Pengguna (Step-Up)",
  "pengguna:reset_sandi": "Reset Sandi Pengguna (Step-Up)",
  "pengguna:nonaktifkan": "Nonaktifkan Akun Pengguna",
  "pengguna:hapus_permanen": "Hapus Permanen Akun (Step-Up)",
  "pengguna:lihat_kontak_penuh": "Lihat Email & Telepon Tanpa Masking",
  "pengguna:ekspor": "Ekspor Data Pengguna CSV/JSON",
  "pengguna:pdp_hapus": "Proses Permintaan Hapus Data (UU PDP)",
  "mitra:verifikasi": "Verifikasi Dokumen Mitra Usaha",
  "resep:moderasi": "Moderasi & Kurasi Resep",
  "resep:buat": "Buat & Edit Resep",
  "edukasi:kelola": "Kelola Konten & Video Edukasi",
  "peta:kelola": "Kelola Peta Kuliner",
  "peran:kelola": "Kelola Peran & Matriks Izin",
  "audit:lihat": "Lihat Log Audit",
  "audit:ekspor": "Ekspor Log Audit CSV",
};

const ALL_PERMS = Object.keys(RBAC_PERMISSION_LABELS) as RbacPermission[];

export const ROLE_PERMISSION_MATRIX: Record<RbacRole, readonly RbacPermission[]> = {
  "Super Admin": ALL_PERMS,
  "Kurator Resep": [
    "dasbor:lihat",
    "pengguna:lihat",
    "resep:moderasi",
    "resep:buat",
    "peta:kelola",
    "audit:lihat",
  ],
  "Verifikator Mitra": [
    "dasbor:lihat",
    "pengguna:lihat",
    "pengguna:ubah",
    "pengguna:lihat_kontak_penuh",
    "mitra:verifikasi",
    "audit:lihat",
  ],
  "Editor Konten": [
    "dasbor:lihat",
    "resep:buat",
    "edukasi:kelola",
    "peta:kelola",
  ],
  Analis: [
    "dasbor:lihat",
    "pengguna:lihat",
    "pengguna:ekspor",
    "audit:lihat",
    "audit:ekspor",
  ],
  "Hanya-Lihat": ["dasbor:lihat", "pengguna:lihat"],
};

export function hasPermission(
  role: RbacRole,
  permission: RbacPermission
): boolean {
  return ROLE_PERMISSION_MATRIX[role].includes(permission);
}

export function assertPermission(
  role: RbacRole,
  permission: RbacPermission
): void {
  if (!hasPermission(role, permission)) {
    throw new Error(
      `Akses ditolak: peran "${role}" tidak memiliki izin "${permission}".`
    );
  }
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const head = local.slice(0, 2);
  return `${head}${"*".repeat(Math.max(3, local.length - 2))}@${domain}`;
}

export function maskPhone(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 6) return "***";
  return `${clean.slice(0, 5)}••••${clean.slice(-3)}`;
}

const RBAC_ROLE_KEY = "zerohungry_admin_rbac_role_v1";

export function getActiveRbacRole(): RbacRole {
  if (typeof window === "undefined") return "Super Admin";
  const saved = window.localStorage.getItem(RBAC_ROLE_KEY) as RbacRole | null;
  if (saved && RBAC_ROLES.includes(saved)) return saved;
  return "Super Admin";
}

export function setActiveRbacRole(role: RbacRole): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RBAC_ROLE_KEY, role);
  window.dispatchEvent(new Event("zerohungry:rbac-change"));
}
