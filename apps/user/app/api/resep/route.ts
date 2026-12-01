import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { OLAHAN } from "@/lib/katalog-data";
import { ResepInputSchema, slugify } from "@/lib/resep-schema";

export const runtime = "nodejs";

const UuidSchema = z.string().uuid("ID resep tidak valid.");
const BAWAAN_SLUGS = new Set(OLAHAN.map((item) => item.slug));

function getExpectedFotoPrefix(userId: string): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/resep-foto/${userId}/`;
}

function isValidFotoUrl(fotoUrl: string | null | undefined, userId: string): boolean {
  if (!fotoUrl) return true;
  const prefix = getExpectedFotoPrefix(userId);
  if (!prefix) return false;
  return fotoUrl.startsWith(prefix);
}

function buildUniqueSlugCandidate(nama: string): string {
  for (let i = 0; i < 5; i++) {
    const candidate = slugify(nama);
    if (!BAWAAN_SLUGS.has(candidate)) {
      return candidate;
    }
  }
  return slugify(`resep-${nama}`);
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu.", kode: "auth" },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Format data tidak valid.", kode: "json_tidak_valid" },
        { status: 400 }
      );
    }

    const parsed = ResepInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data resep tidak valid.",
          kode: "validasi",
          detail: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!isValidFotoUrl(data.foto_url, user.id)) {
      return NextResponse.json(
        { error: "URL foto tidak sesuai dengan akun pengguna.", kode: "foto_tidak_valid" },
        { status: 400 }
      );
    }

    // Cek batas maksimal 5 resep berstatus menunggu
    const { count, error: countError } = await supabase
      .from("resep_pengguna")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "menunggu");

    if (countError) {
      console.error("[API /api/resep POST count]", countError);
      return NextResponse.json(
        { error: "Gagal memeriksa jumlah resep menunggu.", kode: "db_error" },
        { status: 500 }
      );
    }

    if ((count ?? 0) >= 5) {
      return NextResponse.json(
        {
          error: "Kamu masih punya 5 resep yang menunggu peninjauan.",
          kode: "batas_menunggu",
        },
        { status: 429 }
      );
    }

    // Insert dengan retry slug jika terjadi bentrok unik (maks 3 kali)
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = buildUniqueSlugCandidate(data.nama);
      const { data: inserted, error: insertError } = await supabase
        .from("resep_pengguna")
        .insert({
          user_id: user.id,
          slug,
          nama: data.nama,
          bahan_sumber: data.bahan_sumber,
          kategori: data.kategori,
          deskripsi: data.deskripsi,
          durasi_menit: data.durasi_menit,
          kesulitan: data.kesulitan,
          porsi: data.porsi,
          bahan: data.bahan,
          langkah: data.langkah,
          foto_url: data.foto_url ?? null,
          status: "menunggu",
        })
        .select("id, slug")
        .single();

      if (!insertError && inserted) {
        return NextResponse.json(
          { id: inserted.id, slug: inserted.slug },
          { status: 201 }
        );
      }

      lastError = insertError;
      const code = (insertError as { code?: string } | null)?.code;
      if (code !== "23505") {
        break;
      }
    }

    console.error("[API /api/resep POST insert]", lastError);
    return NextResponse.json(
      { error: "Gagal menyimpan resep.", kode: "db_error" },
      { status: 500 }
    );
  } catch (err) {
    console.error("[API /api/resep POST unexpected]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const idParam = req.nextUrl.searchParams.get("id");
    const parsedId = UuidSchema.safeParse(idParam);
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "ID resep tidak valid.", kode: "id_tidak_valid" },
        { status: 400 }
      );
    }
    const id = parsedId.data;

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu.", kode: "auth" },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Format data tidak valid.", kode: "json_tidak_valid" },
        { status: 400 }
      );
    }

    const parsed = ResepInputSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data resep tidak valid.",
          kode: "validasi",
          detail: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!isValidFotoUrl(data.foto_url, user.id)) {
      return NextResponse.json(
        { error: "URL foto tidak sesuai dengan akun pengguna.", kode: "foto_tidak_valid" },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("resep_pengguna")
      .select("id, status")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Resep tidak ditemukan atau tidak bisa diubah.", kode: "tidak_bisa_ubah" },
        { status: 409 }
      );
    }

    if (existing.status !== "menunggu" && existing.status !== "ditolak") {
      return NextResponse.json(
        { error: "Resep yang sudah disetujui tidak bisa diubah.", kode: "tidak_bisa_ubah" },
        { status: 409 }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("resep_pengguna")
      .update({
        nama: data.nama,
        bahan_sumber: data.bahan_sumber,
        kategori: data.kategori,
        deskripsi: data.deskripsi,
        durasi_menit: data.durasi_menit,
        kesulitan: data.kesulitan,
        porsi: data.porsi,
        bahan: data.bahan,
        langkah: data.langkah,
        foto_url: data.foto_url ?? null,
        status: "menunggu",
        catatan_admin: null,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .in("status", ["menunggu", "ditolak"])
      .select("id, slug")
      .single();

    if (updateError) {
      console.error("[API /api/resep PUT update]", updateError);
      return NextResponse.json(
        { error: "Gagal memperbarui resep.", kode: "db_error" },
        { status: 500 }
      );
    }

    if (!updated) {
      return NextResponse.json(
        { error: "Resep tidak bisa diubah.", kode: "tidak_bisa_ubah" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { id: updated.id, slug: updated.slug },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API /api/resep PUT unexpected]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const idParam = req.nextUrl.searchParams.get("id");
    const parsedId = UuidSchema.safeParse(idParam);
    if (!parsedId.success) {
      return NextResponse.json(
        { error: "ID resep tidak valid.", kode: "id_tidak_valid" },
        { status: 400 }
      );
    }
    const id = parsedId.data;

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu.", kode: "auth" },
        { status: 401 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("resep_pengguna")
      .select("id, foto_url")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Resep tidak ditemukan.", kode: "tidak_ditemukan" },
        { status: 404 }
      );
    }

    const { error: deleteError } = await supabase
      .from("resep_pengguna")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      console.error("[API /api/resep DELETE]", deleteError);
      return NextResponse.json(
        { error: "Gagal menghapus resep.", kode: "db_error" },
        { status: 500 }
      );
    }

    // Hapus foto dari bucket jika milik pengguna (abaikan kegagalan)
    if (existing.foto_url && isValidFotoUrl(existing.foto_url, user.id)) {
      try {
        const expectedPrefix = getExpectedFotoPrefix(user.id);
        if (expectedPrefix) {
          const fileName = existing.foto_url.slice(expectedPrefix.length);
          if (fileName) {
            await supabase.storage
              .from("resep-foto")
              .remove([`${user.id}/${fileName}`]);
          }
        }
      } catch {
        // Abaikan gagal hapus file storage
      }
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("[API /api/resep DELETE unexpected]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}
