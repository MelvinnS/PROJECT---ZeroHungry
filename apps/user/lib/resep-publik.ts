import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  OLAHAN,
  type KategoriOlahan,
  type Olahan,
  type TingkatKesulitan,
} from "./katalog-data";

export interface ProfilStatistik {
  jumlah_like: number;
  jumlah_pengikut: number;
  jumlah_mengikuti: number;
  aku_mengikuti: boolean;
}

export interface ProfilPublik {
  id: string;
  nama: string;
  role: string;
  tipe_usaha: string | null;
  nama_usaha: string | null;
  created_at: string;
  jumlah_resep: number;
}

interface ResepPublikRow {
  id: string;
  slug: string;
  nama: string;
  bahan_sumber: string;
  kategori: string;
  deskripsi: string;
  durasi_menit: number;
  kesulitan: string;
  porsi: number;
  bahan: string[] | null;
  langkah: string[] | null;
  foto_url: string | null;
  created_at: string;
  pembuat_id: string;
  pembuat_nama: string | null;
  pembuat_usaha: string | null;
  pembuat_tipe: string | null;
  jumlah_like?: number | null;
}

export type FeedMode = "untuk_kamu" | "mengikuti" | "tersimpan";

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !url ||
    !anonKey ||
    url.includes("placeholder") ||
    anonKey.includes("placeholder")
  ) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function formatDurasiLabel(menit: number): string {
  const safeMenit = Math.max(1, Math.round(menit || 1));
  if (safeMenit >= 1440 && safeMenit % 1440 === 0) {
    return `${safeMenit / 1440} hari`;
  }
  if (safeMenit >= 60 && safeMenit % 60 === 0) {
    return `${safeMenit / 60} jam`;
  }
  return `${safeMenit} menit`;
}

function normalizeKategori(kat: string): KategoriOlahan {
  if (
    kat === "pisang" ||
    kat === "nasi" ||
    kat === "tempe" ||
    kat === "singkong" ||
    kat === "lainnya"
  ) {
    return kat;
  }
  return "lainnya";
}

function normalizeKesulitan(kes: string): TingkatKesulitan {
  if (kes === "Sangat Mudah" || kes === "Mudah" || kes === "Sedang") {
    return kes;
  }
  return "Mudah";
}

function mapRowToOlahan(row: ResepPublikRow): Olahan {
  return {
    id: row.id,
    slug: row.slug,
    nama: row.nama,
    bahanSumber: row.bahan_sumber,
    kategori: normalizeKategori(row.kategori),
    deskripsi: row.deskripsi,
    durasiLabel: formatDurasiLabel(row.durasi_menit),
    kesulitan: normalizeKesulitan(row.kesulitan),
    porsi: Number(row.porsi) || 1,
    bahan: Array.isArray(row.bahan) ? row.bahan : [],
    langkah: Array.isArray(row.langkah) ? row.langkah : [],
    gambar: row.foto_url ?? "",
    sumber: "komunitas",
    pembuat: {
      id: row.pembuat_id,
      nama: row.pembuat_nama?.trim() || "Pengguna",
      usaha: row.pembuat_usaha?.trim() || null,
      tipe: row.pembuat_tipe?.trim() || null,
    },
    ...(typeof row.jumlah_like === "number" ? { suka: row.jumlah_like } : {}),
  };
}

export async function getResepKomunitas(opts?: {
  slug?: string;
  userId?: string;
}): Promise<Olahan[]> {
  try {
    const supabase = getAnonClient();
    if (!supabase) return [];

    const { data, error } = await supabase.rpc("resep_publik", {
      p_slug: opts?.slug ?? null,
      p_user: opts?.userId ?? null,
    });

    if (error) {
      console.error("[resep-publik getResepKomunitas]", error.message);
      return [];
    }

    if (!Array.isArray(data)) return [];
    return (data as ResepPublikRow[]).map(mapRowToOlahan);
  } catch (err) {
    console.error("[resep-publik getResepKomunitas]", err);
    return [];
  }
}

export async function getProfilPublik(
  uid: string
): Promise<ProfilPublik | null> {
  try {
    const supabase = getAnonClient();
    if (!supabase) return null;

    const { data, error } = await supabase.rpc("profil_publik", { uid });

    if (error) {
      console.error("[resep-publik getProfilPublik]", error.message);
      return null;
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || !row.id) return null;

    return {
      id: row.id,
      nama: row.nama || "Pengguna",
      role: row.role || "rumah_tangga",
      tipe_usaha: row.tipe_usaha || null,
      nama_usaha: row.nama_usaha || null,
      created_at: row.created_at,
      jumlah_resep: Number(row.jumlah_resep) || 0,
    };
  } catch (err) {
    console.error("[resep-publik getProfilPublik]", err);
    return null;
  }
}

export async function getKatalogGabungan(): Promise<Olahan[]> {
  const bawaan: Olahan[] = OLAHAN.map((item) => ({
    ...item,
    sumber: "bawaan",
  }));
  const komunitas = await getResepKomunitas();
  return [...bawaan, ...komunitas];
}

const ZERO_PROFIL_STAT: ProfilStatistik = {
  jumlah_like: 0,
  jumlah_pengikut: 0,
  jumlah_mengikuti: 0,
  aku_mengikuti: false,
};

export async function getProfilStatistikServer(
  uid: string
): Promise<ProfilStatistik> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (
      !url ||
      !anonKey ||
      url.includes("placeholder") ||
      anonKey.includes("placeholder")
    ) {
      return ZERO_PROFIL_STAT;
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Read-only in Server Component
        },
      },
    });

    const { data, error } = await supabase.rpc("profil_statistik", { uid });
    if (error || !data) {
      return ZERO_PROFIL_STAT;
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object") {
      return ZERO_PROFIL_STAT;
    }

    return {
      jumlah_like: Number((row as Partial<ProfilStatistik>).jumlah_like) || 0,
      jumlah_pengikut:
        Number((row as Partial<ProfilStatistik>).jumlah_pengikut) || 0,
      jumlah_mengikuti:
        Number((row as Partial<ProfilStatistik>).jumlah_mengikuti) || 0,
      aku_mengikuti: Boolean(
        (row as Partial<ProfilStatistik>).aku_mengikuti
      ),
    };
  } catch {
    return ZERO_PROFIL_STAT;
  }
}

export async function getFeed(
  mode: FeedMode,
  limit = 50,
  offset = 0
): Promise<Olahan[]> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (
      !url ||
      !anonKey ||
      url.includes("placeholder") ||
      anonKey.includes("placeholder")
    ) {
      return [];
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Read-only in Server Component
        },
      },
    });

    const { data, error } = await supabase.rpc("resep_feed", {
      p_mode: mode,
      p_limit: limit,
      p_offset: offset,
    });

    if (error) {
      console.error("[resep-publik getFeed]", error.message);
      return [];
    }

    if (!Array.isArray(data)) return [];
    return (data as ResepPublikRow[]).map(mapRowToOlahan);
  } catch (err) {
    console.error("[resep-publik getFeed]", err);
    return [];
  }
}
