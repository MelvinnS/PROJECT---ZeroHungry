import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { terjemahAuthError } from "@/lib/auth-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const RECOVERY_COOKIE_NAME = "sirkula_recovery_session";

const ResetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(256, "Kata sandi terlalu panjang."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "Layanan autentikasi belum dikonfigurasi.", kode: "config" },
        { status: 503 }
      );
    }

    const cookieStore = await cookies();
    const hasRecoveryCookie =
      cookieStore.get(RECOVERY_COOKIE_NAME)?.value === "1";

    if (!hasRecoveryCookie) {
      return NextResponse.json(
        {
          ok: false,
          error: "Sesi pemulihan tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
          kode: "recovery_invalid",
        },
        { status: 403 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "Format permintaan tidak valid.", kode: "json_tidak_valid" },
        { status: 400 }
      );
    }

    const parsed = ResetPasswordSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "Kata sandi tidak valid.",
          kode: "validasi",
        },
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
        {
          ok: false,
          error: "Sesi pemulihan sudah berakhir. Silakan minta tautan reset baru.",
          kode: "auth",
        },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (updateError) {
      return NextResponse.json(
        { ok: false, error: terjemahAuthError(updateError), kode: "update_failed" },
        { status: 400 }
      );
    }

    // Akhiri sesi recovery agar pengguna masuk ulang dengan kata sandi baru
    await supabase.auth.signOut();

    const redirectTo = profile?.role === "admin" ? "/admin/masuk" : "/masuk";
    const response = NextResponse.json(
      { ok: true, redirectTo },
      { status: 200 }
    );
    response.cookies.set(RECOVERY_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (err) {
    console.error("[API /api/auth/reset-password POST unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server. Coba lagi.", kode: "server_error" },
      { status: 500 }
    );
  }
}
