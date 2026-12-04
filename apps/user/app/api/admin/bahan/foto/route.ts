import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/server/supabase/server";
import {
  ALLOWED_INGREDIENT_PHOTO_MIMES,
  MAX_INGREDIENT_PHOTO_BYTES,
} from "@/lib/admin/bahan-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { ok: false, error: "Halaman ini khusus Admin." },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Berkas gambar wajib dilampirkan." },
        { status: 400 }
      );
    }

    if (
      !(ALLOWED_INGREDIENT_PHOTO_MIMES as readonly string[]).includes(file.type)
    ) {
      return NextResponse.json(
        { ok: false, error: "Format foto harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_INGREDIENT_PHOTO_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Ukuran foto maksimal 1 MB." },
        { status: 400 }
      );
    }

    const ext = EXT_BY_MIME[file.type] ?? "jpg";
    const filePath = `${user.id}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("ingredient-photos")
      .upload(filePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[API /api/admin/bahan/foto upload]", uploadError);
      return NextResponse.json(
        {
          ok: false,
          error: "Gagal mengunggah foto ke penyimpanan. Pastikan migrasi 005 sudah dijalankan.",
        },
        { status: 500 }
      );
    }

    const { data: pub } = supabase.storage
      .from("ingredient-photos")
      .getPublicUrl(filePath);

    return NextResponse.json(
      { ok: true, photoUrl: pub.publicUrl },
      { status: 201 }
    );
  } catch (err) {
    console.error("[API /api/admin/bahan/foto unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat mengunggah foto." },
      { status: 500 }
    );
  }
}
