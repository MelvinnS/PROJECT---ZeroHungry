import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getPostAuthRedirect,
  sanitizeNext,
  terjemahAuthError,
  type RolePengguna,
} from "@/lib/auth-client";
import {
  checkPersistentLoginRateLimit,
  recordPersistentLoginAttempt,
} from "@/server/services/login-rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UserLoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(254),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(256),
  next: z.string().optional(),
});

const MIN_FAIL_DELAY_MS = 300;

async function ensureMinimumElapsed(startedAt: number): Promise<void> {
  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_FAIL_DELAY_MS) {
    await new Promise((resolve) =>
      setTimeout(resolve, MIN_FAIL_DELAY_MS - elapsed)
    );
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error: "Fitur masuk belum dikonfigurasi. Hubungi tim pengembang.",
          kode: "config",
        },
        { status: 503 }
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

    const parsed = UserLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Email dan kata sandi wajib diisi dengan benar.", kode: "validasi" },
        { status: 400 }
      );
    }

    const { email, password, next } = parsed.data;
    const supabase = await createClient();

    // Rate limit persisten berbasis DB untuk login user (maks 8 gagal per 15 menit)
    const rate = await checkPersistentLoginRateLimit(
      supabase,
      "user",
      email,
      req.headers
    );

    if (rate.blocked) {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.",
          kode: "rate_limit",
        },
        { status: 429 }
      );
    }

    const { data: authData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (signInError || !authData.user) {
      await recordPersistentLoginAttempt(
        supabase,
        "user",
        rate.emailHash,
        rate.ipHash,
        false
      );
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: terjemahAuthError(signInError),
          kode: "invalid_credentials",
        },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", authData.user.id)
      .single();

    if (profile?.status && profile.status !== "aktif") {
      await supabase.auth.signOut();
      await recordPersistentLoginAttempt(
        supabase,
        "user",
        rate.emailHash,
        rate.ipHash,
        false
      );
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Akun ini sedang tidak aktif atau ditangguhkan.",
          kode: "inactive",
        },
        { status: 403 }
      );
    }

    await recordPersistentLoginAttempt(
      supabase,
      "user",
      rate.emailHash,
      rate.ipHash,
      true
    );

    const role: RolePengguna =
      profile?.role === "admin" || profile?.role === "usaha"
        ? profile.role
        : "rumah_tangga";

    const redirectTo = getPostAuthRedirect(role, sanitizeNext(next));

    return NextResponse.json({ ok: true, redirectTo }, { status: 200 });
  } catch (err) {
    console.error("[API /api/auth/login POST unexpected]", err);
    await ensureMinimumElapsed(startedAt);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan pada server. Coba lagi.", kode: "server_error" },
      { status: 500 }
    );
  }
}
