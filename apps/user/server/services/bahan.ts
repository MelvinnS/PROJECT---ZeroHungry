import { createClient } from "@/server/supabase/server";
import {
  isMissingTableError,
  isValidIngredientPhotoUrl,
  mapDbCategory,
  mapDbIngredient,
  slugifyCategoryId,
  type DbIngredient,
  type DbIngredientCategory,
  type IngredientCategoryInput,
  type IngredientInput,
} from "@/lib/admin/bahan-schema";

export interface BahanServiceError {
  status: number;
  kode: string;
  error: string;
  tableMissing?: boolean;
}

async function getAdminSupabase() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      supabase: null,
      userId: null,
      err: {
        status: 401,
        kode: "auth",
        error: "Silakan masuk terlebih dahulu.",
      } satisfies BahanServiceError,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    return {
      supabase: null,
      userId: null,
      err: {
        status: 403,
        kode: "forbidden",
        error: "Halaman ini khusus Admin.",
      } satisfies BahanServiceError,
    };
  }

  return { supabase, userId: user.id, err: null };
}

export async function listBahanAndCategories(): Promise<{
  ingredients: DbIngredient[];
  categories: DbIngredientCategory[];
  tableMissing: boolean;
  error: string | null;
}> {
  try {
    const { supabase, err } = await getAdminSupabase();
    if (!supabase || err) {
      return {
        ingredients: [],
        categories: [],
        tableMissing: false,
        error: err?.error ?? "Akses ditolak.",
      };
    }

    const [catRes, ingRes] = await Promise.all([
      supabase
        .from("ingredient_categories")
        .select("*")
        .order("is_default", { ascending: false })
        .order("name", { ascending: true }),
      supabase
        .from("ingredients")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);

    if (isMissingTableError(catRes.error) || isMissingTableError(ingRes.error)) {
      return {
        ingredients: [],
        categories: [],
        tableMissing: true,
        error: "Tabel belum tersedia. Jalankan migrasi 004 dan 005 terlebih dahulu.",
      };
    }

    if (catRes.error || ingRes.error) {
      console.error("[admin listBahanAndCategories]", catRes.error, ingRes.error);
      return {
        ingredients: [],
        categories: [],
        tableMissing: false,
        error: "Data bahan belum bisa dimuat. Coba muat ulang.",
      };
    }

    return {
      categories: Array.isArray(catRes.data)
        ? catRes.data.map((r) => mapDbCategory(r as Record<string, unknown>))
        : [],
      ingredients: Array.isArray(ingRes.data)
        ? ingRes.data.map((r) => mapDbIngredient(r as Record<string, unknown>))
        : [],
      tableMissing: false,
      error: null,
    };
  } catch (e) {
    console.error("[admin listBahanAndCategories unexpected]", e);
    return {
      ingredients: [],
      categories: [],
      tableMissing: false,
      error: "Data bahan belum bisa dimuat.",
    };
  }
}

export async function countBahan(): Promise<{
  count: number;
  tableMissing: boolean;
  error: string | null;
}> {
  try {
    const { supabase, err } = await getAdminSupabase();
    if (!supabase || err) {
      return { count: 0, tableMissing: false, error: err?.error ?? null };
    }

    const { count, error } = await supabase
      .from("ingredients")
      .select("id", { count: "exact", head: true });

    if (isMissingTableError(error)) {
      return { count: 0, tableMissing: true, error: "Tabel belum tersedia" };
    }

    if (error) {
      console.error("[admin countBahan]", error);
      return { count: 0, tableMissing: false, error: "Gagal menghitung bahan." };
    }

    return { count: count ?? 0, tableMissing: false, error: null };
  } catch {
    return { count: 0, tableMissing: false, error: "Gagal menghitung bahan." };
  }
}

export async function createBahan(input: IngredientInput): Promise<{
  data: DbIngredient | null;
  err: BahanServiceError | null;
}> {
  const { supabase, userId, err } = await getAdminSupabase();
  if (!supabase || !userId || err) {
    return { data: null, err };
  }

  if (!isValidIngredientPhotoUrl(input.photo_url)) {
    return {
      data: null,
      err: {
        status: 400,
        kode: "foto_tidak_valid",
        error: "URL foto harus berasal dari bucket ingredient-photos.",
      },
    };
  }

  const { data, error } = await supabase
    .from("ingredients")
    .insert({
      name: input.name,
      category_id: input.category_id,
      shelf_life_value: input.shelf_life_value,
      shelf_life_unit: input.shelf_life_unit,
      temperature: input.temperature,
      portion_factor: input.portion_factor,
      carbon_factor: input.carbon_factor,
      notes: input.notes,
      photo_url: input.photo_url,
      created_by: userId,
    })
    .select("*")
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      return {
        data: null,
        err: {
          status: 503,
          kode: "table_missing",
          tableMissing: true,
          error: "Tabel belum tersedia.",
        },
      };
    }
    console.error("[admin createBahan]", error);
    return {
      data: null,
      err: {
        status: error.code === "23503" ? 400 : 500,
        kode: "db_error",
        error:
          error.code === "23503"
            ? "Kategori bahan tidak ditemukan."
            : "Gagal menyimpan bahan pangan.",
      },
    };
  }

  return { data: mapDbIngredient(data as Record<string, unknown>), err: null };
}

export async function updateBahan(
  id: string,
  input: IngredientInput
): Promise<{ data: DbIngredient | null; err: BahanServiceError | null }> {
  const { supabase, err } = await getAdminSupabase();
  if (!supabase || err) {
    return { data: null, err };
  }

  if (!isValidIngredientPhotoUrl(input.photo_url)) {
    return {
      data: null,
      err: {
        status: 400,
        kode: "foto_tidak_valid",
        error: "URL foto harus berasal dari bucket ingredient-photos.",
      },
    };
  }

  const { data, error } = await supabase
    .from("ingredients")
    .update({
      name: input.name,
      category_id: input.category_id,
      shelf_life_value: input.shelf_life_value,
      shelf_life_unit: input.shelf_life_unit,
      temperature: input.temperature,
      portion_factor: input.portion_factor,
      carbon_factor: input.carbon_factor,
      notes: input.notes,
      photo_url: input.photo_url,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      return {
        data: null,
        err: {
          status: 503,
          kode: "table_missing",
          tableMissing: true,
          error: "Tabel belum tersedia.",
        },
      };
    }
    console.error("[admin updateBahan]", error);
    return {
      data: null,
      err: {
        status: error.code === "PGRST116" ? 404 : 500,
        kode: "db_error",
        error:
          error.code === "PGRST116"
            ? "Bahan tidak ditemukan."
            : "Gagal memperbarui bahan pangan.",
      },
    };
  }

  return { data: mapDbIngredient(data as Record<string, unknown>), err: null };
}

export async function deleteBahan(id: string): Promise<{
  ok: boolean;
  err: BahanServiceError | null;
}> {
  const { supabase, err } = await getAdminSupabase();
  if (!supabase || err) {
    return { ok: false, err };
  }

  const { error } = await supabase.from("ingredients").delete().eq("id", id);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        err: {
          status: 503,
          kode: "table_missing",
          tableMissing: true,
          error: "Tabel belum tersedia.",
        },
      };
    }
    console.error("[admin deleteBahan]", error);
    return {
      ok: false,
      err: {
        status: 500,
        kode: "db_error",
        error: "Gagal menghapus bahan pangan.",
      },
    };
  }

  return { ok: true, err: null };
}

export async function createIngredientCategory(
  input: IngredientCategoryInput
): Promise<{ data: DbIngredientCategory | null; err: BahanServiceError | null }> {
  const { supabase, err } = await getAdminSupabase();
  if (!supabase || err) {
    return { data: null, err };
  }

  const id = slugifyCategoryId(input.name);
  const { data, error } = await supabase
    .from("ingredient_categories")
    .insert({
      id,
      name: input.name,
      icon: input.icon,
      color: input.color,
      is_default: false,
    })
    .select("*")
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      return {
        data: null,
        err: {
          status: 503,
          kode: "table_missing",
          tableMissing: true,
          error: "Tabel belum tersedia.",
        },
      };
    }
    console.error("[admin createIngredientCategory]", error);
    return {
      data: null,
      err: {
        status: error.code === "23505" ? 409 : 500,
        kode: "db_error",
        error:
          error.code === "23505"
            ? "Nama kategori sudah ada."
            : "Gagal menambahkan kategori.",
      },
    };
  }

  return { data: mapDbCategory(data as Record<string, unknown>), err: null };
}

export async function deleteIngredientCategory(id: string): Promise<{
  ok: boolean;
  err: BahanServiceError | null;
}> {
  const { supabase, err } = await getAdminSupabase();
  if (!supabase || err) {
    return { ok: false, err };
  }

  const { error } = await supabase
    .from("ingredient_categories")
    .delete()
    .eq("id", id);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        err: {
          status: 503,
          kode: "table_missing",
          tableMissing: true,
          error: "Tabel belum tersedia.",
        },
      };
    }
    const msg = (error.message || "").toLowerCase();
    if (error.code === "23503") {
      return {
        ok: false,
        err: {
          status: 409,
          kode: "in_use",
          error: "Kategori masih dipakai oleh data bahan.",
        },
      };
    }
    if (msg.includes("kategori bawaan")) {
      return {
        ok: false,
        err: {
          status: 403,
          kode: "default_protected",
          error: "Kategori bawaan tidak dapat dihapus.",
        },
      };
    }
    console.error("[admin deleteIngredientCategory]", error);
    return {
      ok: false,
      err: {
        status: 500,
        kode: "db_error",
        error: "Gagal menghapus kategori.",
      },
    };
  }

  return { ok: true, err: null };
}
