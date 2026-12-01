import { z } from "zod";

export const RESEP_KATEGORI = [
  "pisang",
  "nasi",
  "tempe",
  "singkong",
  "lainnya",
] as const;

export const RESEP_KESULITAN = ["Sangat Mudah", "Mudah", "Sedang"] as const;

export const RESEP_STATUS = ["menunggu", "disetujui", "ditolak"] as const;

export type ResepKategori = (typeof RESEP_KATEGORI)[number];
export type ResepKesulitan = (typeof RESEP_KESULITAN)[number];
export type ResepStatus = (typeof RESEP_STATUS)[number];

export const KATEGORI_LABEL: Record<ResepKategori, string> = {
  pisang: "Pisang",
  nasi: "Nasi",
  tempe: "Tempe",
  singkong: "Singkong",
  lainnya: "Lainnya",
};

const cleanStringArray = (val: unknown): string[] => {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
};

export const ResepInputSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(3, "Nama olahan minimal 3 karakter.")
    .max(80, "Nama olahan maksimal 80 karakter."),
  bahan_sumber: z
    .string()
    .trim()
    .min(2, "Bahan sisa minimal 2 karakter.")
    .max(80, "Bahan sisa maksimal 80 karakter."),
  kategori: z.enum(RESEP_KATEGORI, {
    message: "Pilih kategori bahan yang valid.",
  }),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Deskripsi singkat minimal 10 karakter.")
    .max(300, "Deskripsi singkat maksimal 300 karakter."),
  durasi_menit: z
    .number({ message: "Durasi harus berupa angka." })
    .int("Durasi harus berupa bilangan bulat.")
    .min(1, "Durasi minimal 1 menit.")
    .max(4320, "Durasi maksimal 4320 menit (3 hari)."),
  kesulitan: z.enum(RESEP_KESULITAN, {
    message: "Pilih tingkat kesulitan yang valid.",
  }),
  porsi: z
    .number({ message: "Porsi harus berupa angka." })
    .int("Porsi harus berupa bilangan bulat.")
    .min(1, "Minimal 1 porsi.")
    .max(100, "Maksimal 100 porsi."),
  bahan: z.preprocess(
    cleanStringArray,
    z
      .array(
        z
          .string()
          .trim()
          .min(2, "Setiap bahan minimal 2 karakter.")
          .max(120, "Setiap bahan maksimal 120 karakter.")
      )
      .min(1, "Masukkan minimal 1 bahan.")
      .max(15, "Maksimal 15 bahan.")
  ),
  langkah: z.preprocess(
    cleanStringArray,
    z
      .array(
        z
          .string()
          .trim()
          .min(5, "Setiap langkah minimal 5 karakter.")
          .max(400, "Setiap langkah maksimal 400 karakter.")
      )
      .min(2, "Masukkan minimal 2 langkah.")
      .max(10, "Maksimal 10 langkah.")
  ),
  foto_url: z
    .string()
    .trim()
    .max(500, "URL foto maksimal 500 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type ResepInput = z.infer<typeof ResepInputSchema>;

export interface ResepPenggunaRecord {
  id: string;
  user_id: string;
  slug: string;
  nama: string;
  bahan_sumber: string;
  kategori: ResepKategori;
  deskripsi: string;
  durasi_menit: number;
  kesulitan: ResepKesulitan;
  porsi: number;
  bahan: string[];
  langkah: string[];
  foto_url: string | null;
  status: ResepStatus;
  catatan_admin: string | null;
  created_at: string;
  disetujui_at: string | null;
}

export function slugify(nama: string): string {
  const base = nama
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  const safeBase = base || "resep";
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${safeBase}-${suffix}`;
}
