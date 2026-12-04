import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { generateAdminInviteCode } from "@/server/services/admin-invites";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateInviteSchema = z.object({
  role_target: z
    .literal("admin", {
      message: "Undangan hanya mendukung peran Admin.",
    })
    .optional()
    .default("admin"),
  expires_hours: z
    .number()
    .int()
    .min(1, "Masa berlaku minimal 1 jam.")
    .max(168, "Masa berlaku maksimal 168 jam (7 hari).")
    .optional()
    .default(24),
  catatan: z
    .string()
    .trim()
    .max(120, "Catatan maksimal 120 karakter.")
    .optional()
    .nullable(),
});

async function requireSuperAdmin() {
  if (!isSupabaseConfigured()) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Layanan autentikasi belum dikonfigurasi.", kode: "config" },
        { status: 503 }
      ),
      supabase: null,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu.", kode: "auth" },
        { status: 401 }
      ),
      supabase: null,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_super_admin, status")
    .eq("id", user.id)
    .single();

  if (
    profileError ||
    !profile ||
    profile.role !== "admin" ||
    profile.is_super_admin !== true ||
    (profile.status && profile.status !== "aktif")
  ) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Hanya Super Admin yang dapat mengelola undangan admin.", kode: "forbidden" },
        { status: 403 }
      ),
      supabase: null,
    };
  }

  return { error: null, supabase };
}

export async function GET() {
  try {
    const { error, supabase } = await requireSuperAdmin();
    if (error || !supabase) return error!;

    const { data, error: rpcError } = await supabase.rpc("list_admin_invites");
    if (rpcError) {
      if (rpcError.message?.includes("forbidden")) {
        return NextResponse.json(
          { ok: false, error: "Hanya Super Admin yang dapat melihat undangan admin.", kode: "forbidden" },
          { status: 403 }
        );
      }
      console.error("[API /api/admin/invites GET]", rpcError.code, rpcError.message);
      return NextResponse.json(
        { ok: false, error: "Daftar undangan admin gagal dimuat.", kode: "db_error" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: true, data: Array.isArray(data) ? data : [] },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API /api/admin/invites GET unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { error, supabase } = await requireSuperAdmin();
    if (error || !supabase) return error!;

    let rawBody: unknown = {};
    try {
      const text = await req.text();
      rawBody = text ? JSON.parse(text) : {};
    } catch {
      return NextResponse.json(
        { ok: false, error: "Format permintaan tidak valid.", kode: "json_tidak_valid" },
        { status: 400 }
      );
    }

    const parsed = CreateInviteSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ||
            "Parameter pembuatan kode undangan tidak valid.",
          kode: "validasi",
        },
        { status: 400 }
      );
    }

    const { expires_hours, catatan } = parsed.data;
    const { formattedCode, codeHash } = generateAdminInviteCode();

    const { data, error: rpcError } = await supabase.rpc("create_admin_invite", {
      p_code_hash: codeHash,
      p_role_target: "admin",
      p_expires_hours: expires_hours,
      p_catatan: catatan ?? null,
    });

    if (rpcError) {
      if (rpcError.message?.includes("forbidden")) {
        return NextResponse.json(
          { ok: false, error: "Hanya Super Admin yang dapat membuat undangan admin.", kode: "forbidden" },
          { status: 403 }
        );
      }
      console.error("[API /api/admin/invites POST]", rpcError.code, rpcError.message);
      return NextResponse.json(
        { ok: false, error: "Gagal membuat kode undangan baru.", kode: "db_error" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        data: {
          invite: data,
          // Kode asli hanya ditampilkan sekali saat dibuat dan tidak disimpan di database
          code: formattedCode,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[API /api/admin/invites POST unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}
