import { createClient } from "@/lib/supabase/client";

export type InteraksiErrorKode =
  | "login"
  | "resep_sendiri"
  | "diri_sendiri"
  | "lainnya";

export interface ResepStatItem {
  resep_id: string;
  jumlah_like: number;
  aku_like: boolean;
  aku_simpan: boolean;
}

export interface ProfilStatistikClient {
  jumlah_like: number;
  jumlah_pengikut: number;
  jumlah_mengikuti: number;
  aku_mengikuti: boolean;
}

export type InteraksiResult<T> =
  | ({ ok: true } & T)
  | { ok: false; kode: InteraksiErrorKode };

function isEnvReady(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url && key && !url.includes("placeholder") && !key.includes("placeholder")
  );
}

function mapErrorKode(message?: string): InteraksiErrorKode {
  const msg = (message || "").toLowerCase();
  if (msg.includes("login")) return "login";
  if (msg.includes("resep_sendiri")) return "resep_sendiri";
  if (msg.includes("diri_sendiri")) return "diri_sendiri";
  return "lainnya";
}

export async function getStat(
  ids: string[]
): Promise<Record<string, ResepStatItem>> {
  try {
    if (!ids.length || !isEnvReady()) return {};
    const supabase = createClient();
    const { data, error } = await supabase.rpc("resep_stat", { p_ids: ids });
    if (error || !Array.isArray(data)) return {};

    const result: Record<string, ResepStatItem> = {};
    for (const row of data) {
      if (row && typeof row.resep_id === "string") {
        result[row.resep_id] = {
          resep_id: row.resep_id,
          jumlah_like: Number(row.jumlah_like) || 0,
          aku_like: Boolean(row.aku_like),
          aku_simpan: Boolean(row.aku_simpan),
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export async function toggleLike(
  id: string
): Promise<InteraksiResult<{ aktif: boolean; jumlah: number }>> {
  try {
    if (!isEnvReady()) return { ok: false, kode: "lainnya" };
    const supabase = createClient();
    const { data, error } = await supabase.rpc("toggle_like", { p_resep: id });
    if (error) {
      return { ok: false, kode: mapErrorKode(error.message) };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      aktif: Boolean(row?.aktif),
      jumlah: Number(row?.jumlah) || 0,
    };
  } catch {
    return { ok: false, kode: "lainnya" };
  }
}

export async function toggleSimpan(
  id: string
): Promise<InteraksiResult<{ aktif: boolean }>> {
  try {
    if (!isEnvReady()) return { ok: false, kode: "lainnya" };
    const supabase = createClient();
    const { data, error } = await supabase.rpc("toggle_simpan", {
      p_resep: id,
    });
    if (error) {
      return { ok: false, kode: mapErrorKode(error.message) };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      aktif: Boolean(row?.aktif),
    };
  } catch {
    return { ok: false, kode: "lainnya" };
  }
}

export async function toggleFollow(
  userId: string
): Promise<InteraksiResult<{ aktif: boolean; jumlah: number }>> {
  try {
    if (!isEnvReady()) return { ok: false, kode: "lainnya" };
    const supabase = createClient();
    const { data, error } = await supabase.rpc("toggle_follow", {
      p_user: userId,
    });
    if (error) {
      return { ok: false, kode: mapErrorKode(error.message) };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      ok: true,
      aktif: Boolean(row?.aktif),
      jumlah: Number(row?.jumlah) || 0,
    };
  } catch {
    return { ok: false, kode: "lainnya" };
  }
}

export async function getProfilStatistik(
  uid: string
): Promise<ProfilStatistikClient> {
  const zero: ProfilStatistikClient = {
    jumlah_like: 0,
    jumlah_pengikut: 0,
    jumlah_mengikuti: 0,
    aku_mengikuti: false,
  };
  try {
    if (!isEnvReady()) return zero;
    const supabase = createClient();
    const { data, error } = await supabase.rpc("profil_statistik", { uid });
    if (error || !data) return zero;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return zero;
    return {
      jumlah_like: Number(row.jumlah_like) || 0,
      jumlah_pengikut: Number(row.jumlah_pengikut) || 0,
      jumlah_mengikuti: Number(row.jumlah_mengikuti) || 0,
      aku_mengikuti: Boolean(row.aku_mengikuti),
    };
  } catch {
    return zero;
  }
}
