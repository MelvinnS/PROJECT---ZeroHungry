import { NextResponse } from "next/server";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ROLE_PERMISSION_MATRIX } from "@/lib/admin/rbac";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Layanan autentikasi belum dikonfigurasi.",
          kode: "config",
        },
        { status: 503 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          ok: false,
          error: "Silakan masuk terlebih dahulu.",
          kode: "auth",
        },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, nama, role, is_super_admin, status")
      .eq("id", user.id)
      .single();

    if (
      profileError ||
      !profile ||
      profile.role !== "admin" ||
      (profile.status && profile.status !== "aktif")
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Halaman ini khusus Admin.",
          kode: "forbidden",
        },
        { status: 403 }
      );
    }

    const isSuperAdmin = Boolean(profile.is_super_admin);
    const rbacRole = isSuperAdmin ? ("Super Admin" as const) : ("Kurator Resep" as const);

    return NextResponse.json(
      {
        ok: true,
        data: {
          id: profile.id,
          nama: profile.nama || "Administrator",
          role: profile.role,
          is_super_admin: isSuperAdmin,
          rbacRole,
          permissions: [...ROLE_PERMISSION_MATRIX[rbacRole]],
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API /api/admin/me GET unexpected]", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Terjadi kesalahan pada server.",
        kode: "server_error",
      },
      { status: 500 }
    );
  }
}
