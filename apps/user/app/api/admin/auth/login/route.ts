import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeAdminNext } from "@/lib/auth-client";
import {
  checkPersistentLoginRateLimit,
  recordPersistentLoginAttempt,
} from "@/server/services/login-rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AdminLoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(254),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(256),
  next: z.string().optional(),
});

const MIN_FAIL_DELAY_MS = 400;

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
        {
          ok: false,
          error: "Format permintaan tidak valid.",
          kode: "json_tidak_valid",
        },
        { status: 400 }
      );
    }

    const parsed = AdminLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Email dan kata sandi wajib diisi dengan benar.",
          kode: "validasi",
        },
        { status: 400 }
      );
    }

    const { email, password, next } = parsed.data;
    const supabase = await createClient();

    // Rate limit persisten berbasis database: maks 5 gagal per email-hash atau IP-hash per 15 menit
    const rate = await checkPersistentLoginRateLimit(
      supabase,
      "admin",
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

    // Pesan generik yang sama untuk email tidak terdaftar, sandi salah, maupun belum konfirmasi
    if (signInError || !authData.user) {
      await recordPersistentLoginAttempt(
        supabase,
        "admin",
        rate.emailHash,
        rate.ipHash,
        false
      );
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Email atau kata sandi salah.",
          kode: "invalid_credentials",
        },
        { status: 401 }
      );
    }

    // Verifikasi role & status akun HANYA dari tabel public.profiles di server
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", authData.user.id)
      .single();

    if (profileError || !profile || profile.role !== "admin") {
      await supabase.auth.signOut();
      await recordPersistentLoginAttempt(
        supabase,
        "admin",
        rate.emailHash,
        rate.ipHash,
        false
      );
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Akun ini tidak memiliki akses admin.",
          kode: "forbidden",
        },
        { status: 403 }
      );
    }

    if (profile.status && profile.status !== "aktif") {
      await supabase.auth.signOut();
      await recordPersistentLoginAttempt(
        supabase,
        "admin",
        rate.emailHash,
        rate.ipHash,
        false
      );
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Akun admin ini tidak aktif atau sedang ditangguhkan.",
          kode: "inactive",
        },
        { status: 403 }
      );
    }

    await recordPersistentLoginAttempt(
      supabase,
      "admin",
      rate.emailHash,
      rate.ipHash,
      true
    );
    const redirectTo = sanitizeAdminNext(next);

    return NextResponse.json(
      {
        ok: true,
        redirectTo,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API /api/admin/auth/login POST unexpected]", err);
    await ensureMinimumElapsed(startedAt);
    return NextResponse.json(
      {
        ok: false,
        error: "Terjadi kesalahan pada server. Coba lagi.",
        kode: "server_error",
      },
      { status: 500 }
    );
  }
}
