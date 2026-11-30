import { createLocalStorageAdapter } from "@/lib/data/local-adapter";
import { assertPermission, type RbacRole } from "@/lib/rbac";
import {
  WILAYAH_PROVINCES,
  getRegenciesByProvince,
  formatWilayahLabel,
} from "@/lib/data/wilayah";

export type UserRoleLabel =
  | "Relawan"
  | "Mitra Usaha"
  | "Kurator"
  | "Editor"
  | "Admin";

export type UserAccountStatus =
  | "Aktif"
  | "Nonaktif"
  | "Ditangguhkan"
  | "Menunggu Verifikasi";

export interface UserChangeHistory {
  waktu: string;
  oleh: string;
  keterangan: string;
}

export interface ManagedUserRecord {
  id: string;
  nama: string;
  email: string;
  telepon: string;
  peran: UserRoleLabel;
  organisasi: string;
  wilayah: string;
  provinceCode?: string;
  regencyCode?: string;
  districtCode?: string;
  namaTampilan?: string;
  tanggalLahir?: string;
  jenisKelamin?: "Laki-laki" | "Perempuan" | "Tidak disebutkan";
  bio?: string;
  emailTerverifikasi?: boolean;
  twoFaAktif?: boolean;
  penyelamatanKg?: number;
  lencana?: string[];
  catatanAdmin?: { id: string; waktu: string; oleh: string; isi: string }[];
  avatarUrl?: string;
  resepDikirim: number;
  resepDisetujui: number;
  status: UserAccountStatus;
  terakhirAktif: string;
  tanggalDaftar: string; // YYYY-MM-DD
  nib?: string;
  sertifikat?: string;
  dokumenCatatan?: string;
  wajibGantiSandi?: boolean;
  pdpStatus?: "none" | "requested" | "anonymized";
  riwayatPerubahan: UserChangeHistory[];
}

export interface ImmutableUserAuditEntry {
  id: string;
  siapa: string;
  aksi: string;
  target: string;
  sebelum: string;
  sesudah: string;
  waktu: string;
}

const SEED_PROVINCE_CODES = [
  "31", "32", "35", "33", "34", "12", "13", "51", "73", "61", "16", "36",
  "11", "14", "18", "52", "53", "63", "64", "71", "81", "91", "93", "96",
];

const FIRST_NAMES = [
  "Siti", "Budi", "Dewi", "Ahmad", "Rina", "Hendra", "Putri", "Agus",
  "Nadia", "Rizky", "Fitri", "Fajar", "Lestari", "Dimas", "Ayu", "Wahyu",
  "Intan", "Yoga", "Maya", "Reza", "Sari",
];

const LAST_NAMES = [
  "Rahmawati", "Santoso", "Lestari", "Fauzi", "Kusuma", "Wijaya", "Pratama",
  "Hidayat", "Saputra", "Permata", "Nugroho", "Wulandari", "Kurniawan", "Utami",
];

const ROLES_CYCLE: UserRoleLabel[] = [
  "Mitra Usaha",
  "Relawan",
  "Kurator",
  "Editor",
  "Relawan",
  "Mitra Usaha",
  "Admin",
];

const STATUS_CYCLE: UserAccountStatus[] = [
  "Aktif",
  "Aktif",
  "Aktif",
  "Menunggu Verifikasi",
  "Aktif",
  "Nonaktif",
  "Ditangguhkan",
  "Aktif",
];

const ORGS = [
  "Dapur Berkah Nusantara",
  "Komunitas Pangan Lestari",
  "Bakery Sinar Pagi",
  "Pasar Hijau Sejahtera",
  "Katering Amanah UMKM",
  "Relawan ZeroWaste",
  "Tim Kurasi Pangan",
];

export const INITIAL_MANAGED_USERS: ManagedUserRecord[] = Array.from(
  { length: 42 },
  (_, idx) => {
    const num = idx + 1;
    const first = FIRST_NAMES[idx % FIRST_NAMES.length];
    const last = LAST_NAMES[(idx * 3 + 2) % LAST_NAMES.length];
    const nama = `${first} ${last}`;
    const slug = `${first}.${last}.${num}`.toLowerCase();
    const peran = idx === 0 ? "Admin" : ROLES_CYCLE[idx % ROLES_CYCLE.length];
    const status =
      idx === 0
        ? "Aktif"
        : idx < 5
        ? "Menunggu Verifikasi"
        : STATUS_CYCLE[idx % STATUS_CYCLE.length];
    const provCode = SEED_PROVINCE_CODES[idx % SEED_PROVINCE_CODES.length];
    const provObj =
      WILAYAH_PROVINCES.find((p) => p.code === provCode) ?? WILAYAH_PROVINCES[0];
    const provRegs = getRegenciesByProvince(provObj.code);
    const regObj = provRegs[idx % Math.max(1, provRegs.length)];
    const wilayah = formatWilayahLabel({
      provinceCode: provObj.code,
      regencyCode: regObj?.code,
    });
    const org = ORGS[idx % ORGS.length];
    const resepDikirim = peran === "Mitra Usaha" || peran === "Relawan" ? (idx * 5 + 3) % 28 : (idx * 2) % 9;
    const resepDisetujui = Math.max(0, Math.floor(resepDikirim * 0.8));
    const day = String(((idx * 2) % 27) + 1).padStart(2, "0");
    const month = idx % 2 === 0 ? "11" : "10";

    return {
      id: `USR-${String(num).padStart(3, "0")}`,
      nama,
      namaTampilan: first,
      email: `${slug}@zerohungry.id`,
      emailTerverifikasi: status !== "Menunggu Verifikasi",
      twoFaAktif: idx % 3 === 0 || peran === "Admin",
      telepon: `+62812${String(34560000 + idx * 137).slice(0, 8)}`,
      peran,
      organisasi: org,
      wilayah,
      provinceCode: provObj.code,
      regencyCode: regObj?.code ?? "",
      penyelamatanKg: Number(((idx * 7.5 + 12) % 180).toFixed(1)),
      lencana:
        resepDisetujui >= 10
          ? ["Pelopor ZeroWaste", "Kontributor Aktif"]
          : ["Sahabat Pangan"],
      bio: `Penggerak penyelamatan pangan di ${regObj?.name ?? provObj.name}.`,
      catatanAdmin: [],
      resepDikirim,
      resepDisetujui,
      status,
      terakhirAktif:
        idx === 0
          ? "Baru saja"
          : status === "Nonaktif"
          ? "14 hari lalu"
          : `${(idx % 12) + 1} jam lalu`,
      tanggalDaftar: `2026-${month}-${day}`,
      nib:
        peran === "Mitra Usaha"
          ? `1224000${String(1089 + idx)}`
          : undefined,
      sertifikat:
        peran === "Mitra Usaha"
          ? `Sertifikat Laik Higiene Jasa Boga #${200 + idx}`
          : undefined,
      dokumenCatatan:
        status === "Menunggu Verifikasi"
          ? "Menunggu pemeriksaan berkas NIB & sertifikat laik higiene."
          : "Dokumen legalitas telah diverifikasi.",
      pdpStatus: "none",
      riwayatPerubahan: [
        {
          waktu: `2026-${month}-${day} 09:00 WIB`,
          oleh: "Sistem",
          keterangan: `Akun terdaftar sebagai ${peran}`,
        },
      ],
    };
  }
);

export const INITIAL_USER_AUDIT_LOGS: ImmutableUserAuditEntry[] = [
  {
    id: "AUD-U-001",
    siapa: "Siti Rahmawati",
    aksi: "Menyetujui verifikasi mitra",
    target: "Budi Santoso (USR-002)",
    sebelum: "Menunggu Verifikasi",
    sesudah: "Aktif",
    waktu: "29 Nov 2026, 14:20 WIB",
  },
  {
    id: "AUD-U-002",
    siapa: "Siti Rahmawati",
    aksi: "Mengubah peran pengguna",
    target: "Dewi Lestari (USR-003)",
    sebelum: "Relawan",
    sesudah: "Kurator",
    waktu: "28 Nov 2026, 11:05 WIB",
  },
];

export const managedUsersAdapter = createLocalStorageAdapter<ManagedUserRecord>(
  "zerohungry_admin_managed_users_v1",
  INITIAL_MANAGED_USERS
);

export const userAuditAdapter =
  createLocalStorageAdapter<ImmutableUserAuditEntry>(
    "zerohungry_admin_user_audit_v1",
    INITIAL_USER_AUDIT_LOGS
  );

export function formatWibTimeNow(): string {
  try {
    return (
      new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(new Date()) + " WIB"
    );
  } catch {
    return "Baru saja (WIB)";
  }
}

export function generateTemporaryPassword(length = 14): string {
  const charset =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const buf = new Uint8Array(length);
  globalThis.crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += charset[buf[i] % charset.length];
  }
  return out;
}

export function guardUserAction(
  actorRole: RbacRole,
  permission: Parameters<typeof assertPermission>[1]
): void {
  assertPermission(actorRole, permission);
}

export interface NotificationTemplatePreview {
  id: string;
  judul: string;
  subjek: string;
  isi: string;
}

export const USER_NOTIFICATION_TEMPLATES: NotificationTemplatePreview[] = [
  {
    id: "undangan",
    judul: "Undangan Akun Baru",
    subjek: "[ZeroHungry] Undangan Bergabung sebagai {{peran}}",
    isi: "Halo {{nama}}, akun Anda untuk {{organisasi}} telah dibuat. Gunakan tautan aktivasi berikut (berlaku 24 jam) untuk mengatur kata sandi Anda.",
  },
  {
    id: "reset_sandi",
    judul: "Tautan Reset Kata Sandi",
    subjek: "[ZeroHungry] Permintaan Reset Kata Sandi",
    isi: "Halo {{nama}}, admin telah mengirimkan tautan atur ulang kata sandi. Tautan berlaku 1 jam dan hanya dapat digunakan satu kali.",
  },
  {
    id: "mitra_disetujui",
    judul: "Verifikasi Mitra Disetujui",
    subjek: "[ZeroHungry] Akun Mitra Usaha Anda Terverifikasi",
    isi: "Selamat {{nama}}! Berkas NIB & sertifikat higiene untuk {{organisasi}} telah disetujui. Anda kini dapat menyalurkan surplus pangan.",
  },
  {
    id: "mitra_ditolak",
    judul: "Verifikasi Mitra Ditolak / Revisi",
    subjek: "[ZeroHungry] Perlu Perbaikan Berkas Verifikasi Mitra",
    isi: "Halo {{nama}}, pengajuan verifikasi mitra belum dapat disetujui dengan alasan: {{alasan}}. Silakan unggah ulang berkas yang valid.",
  },
  {
    id: "pdp_hapus",
    judul: "Konfirmasi Penghapusan Data (UU PDP)",
    subjek: "[ZeroHungry] Pemrosesan Hak Penghapusan Data Pribadi",
    isi: "Halo {{nama}}, permintaan penghapusan data pribadi Anda sesuai UU No. 27 Tahun 2022 (UU PDP) telah dicatat dan dianonimkan pada {{waktu}}.",
  },
];
