import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";

export const runtime = "nodejs";

const ModerasiSchema = z.object({
  id: z.string().uuid("ID resep tidak valid."),
  status: z.enum(["disetujui", "ditolak"], {
    message: "Status moderasi tidak valid.",
  }),
  catatan: z
    .string()
    .trim()
    .max(300, "Catatan maksimal 300 karakter.")
    .optional()
    .default(""),
});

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

    // Verifikasi role admin di sisi server sebelum memanggil RPC
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Halaman ini khusus Admin.", kode: "forbidden" },
        { status: 403 }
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

    const parsed = ModerasiSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data moderasi tidak valid.",
          kode: "validasi",
          detail: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { id, status, catatan } = parsed.data;
    if (status === "ditolak" && catatan.length < 5) {
      return NextResponse.json(
        {
          error: "Catatan penolakan wajib diisi minimal 5 karakter.",
          kode: "catatan_wajib",
        },
        { status: 400 }
      );
    }

    const { error: rpcError } = await supabase.rpc("admin_moderasi_resep", {
      p_id: id,
      p_status: status,
      p_catatan: catatan || null,
    });

    if (rpcError) {
      const msg = (rpcError.message || "").toLowerCase();
      if (msg.includes("forbidden")) {
        return NextResponse.json(
          { error: "Akses ditolak.", kode: "forbidden" },
          { status: 403 }
        );
      }
      if (msg.includes("catatan_wajib")) {
        return NextResponse.json(
          {
            error: "Catatan penolakan wajib diisi minimal 5 karakter.",
            kode: "catatan_wajib",
          },
          { status: 400 }
        );
      }
      console.error("[API /api/admin/resep POST rpc]", rpcError);
      return NextResponse.json(
        { error: "Gagal memproses moderasi resep.", kode: "db_error" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("[API /api/admin/resep POST unexpected]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}
