import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IdSchema = z.string().uuid("ID undangan tidak valid.");

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "Layanan autentikasi belum dikonfigurasi.", kode: "config" },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const parsedId = IdSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(
        { ok: false, error: "ID undangan tidak valid.", kode: "validasi" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu.", kode: "auth" },
        { status: 401 }
      );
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
      return NextResponse.json(
        { ok: false, error: "Hanya Super Admin yang dapat mencabut undangan.", kode: "forbidden" },
        { status: 403 }
      );
    }

    const { data, error: rpcError } = await supabase.rpc("revoke_admin_invite", {
      p_invite_id: parsedId.data,
    });

    if (rpcError) {
      if (rpcError.message?.includes("forbidden")) {
        return NextResponse.json(
          { ok: false, error: "Hanya Super Admin yang dapat mencabut undangan.", kode: "forbidden" },
          { status: 403 }
        );
      }
      console.error("[API /api/admin/invites/[id]/revoke POST]", rpcError.code, rpcError.message);
      return NextResponse.json(
        { ok: false, error: "Gagal mencabut kode undangan.", kode: "db_error" },
        { status: 500 }
      );
    }

    const result = data as { ok?: boolean; error?: string } | null;
    if (!result?.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result?.error || "Undangan tidak ditemukan atau sudah tidak aktif.",
          kode: "not_active",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true, id: parsedId.data }, { status: 200 });
  } catch (err) {
    console.error("[API /api/admin/invites/[id]/revoke POST unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server.", kode: "server_error" },
      { status: 500 }
    );
  }
}
