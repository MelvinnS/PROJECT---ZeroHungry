import { createClient } from "@/server/supabase/server";

export interface AdminMingguanItem {
  label: string;
  jumlah: number;
}

export interface AdminRingkasan {
  total_pengguna: number;
  rumah_tangga: number;
  usaha: number;
  admin: number;
  total_analisis: number;
  total_kg: number;
  total_rupiah: number;
  mingguan: AdminMingguanItem[];
}

export interface AdminPenggunaItem {
  id: string;
  nama: string;
  role: string;
  tipe_usaha: string | null;
  nama_usaha: string | null;
  created_at: string;
  jumlah_analisis: number;
}

export async function getAdminRingkasan(): Promise<{
  data: AdminRingkasan | null;
  error: string | null;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_ringkasan");

    if (error) {
      console.error("[admin getAdminRingkasan]", error.code, error.message);
      return {
        data: null,
        error: "Data ringkasan admin belum bisa dimuat. Coba muat ulang.",
      };
    }

    if (!data || typeof data !== "object") {
      return { data: null, error: "Data ringkasan admin kosong." };
    }

    const raw = data as Partial<AdminRingkasan>;
    return {
      data: {
        total_pengguna: Number(raw.total_pengguna) || 0,
        rumah_tangga: Number(raw.rumah_tangga) || 0,
        usaha: Number(raw.usaha) || 0,
        admin: Number(raw.admin) || 0,
        total_analisis: Number(raw.total_analisis) || 0,
        total_kg: Number(raw.total_kg) || 0,
        total_rupiah: Number(raw.total_rupiah) || 0,
        mingguan: Array.isArray(raw.mingguan)
          ? raw.mingguan.map((m) => ({
              label: String(m?.label ?? ""),
              jumlah: Number(m?.jumlah) || 0,
            }))
          : [],
      },
      error: null,
    };
  } catch (err) {
    console.error("[admin getAdminRingkasan]", err);
    return {
      data: null,
      error: "Data ringkasan admin belum bisa dimuat. Coba muat ulang.",
    };
  }
}

export async function getAdminPengguna(): Promise<{
  data: AdminPenggunaItem[];
  error: string | null;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("admin_daftar_pengguna");

    if (error) {
      console.error("[admin getAdminPengguna]", error.code, error.message);
      return {
        data: [],
        error: "Daftar pengguna belum bisa dimuat. Coba muat ulang.",
      };
    }

    if (!Array.isArray(data)) {
      return { data: [], error: null };
    }

    const rows: AdminPenggunaItem[] = data.map((row) => ({
      id: String(row.id),
      nama: String(row.nama || "Pengguna"),
      role: String(row.role || "rumah_tangga"),
      tipe_usaha: row.tipe_usaha ? String(row.tipe_usaha) : null,
      nama_usaha: row.nama_usaha ? String(row.nama_usaha) : null,
      created_at: String(row.created_at || ""),
      jumlah_analisis: Number(row.jumlah_analisis) || 0,
    }));

    return { data: rows, error: null };
  } catch (err) {
    console.error("[admin getAdminPengguna]", err);
    return {
      data: [],
      error: "Daftar pengguna belum bisa dimuat. Coba muat ulang.",
    };
  }
}
