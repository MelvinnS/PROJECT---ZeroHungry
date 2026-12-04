import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeAdminNext } from "@/lib/auth-client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AdminLoginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(254),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(256),
  next: z.string().optional(),
});

// Pembatasan percobaan gagal in-memory sederhana per IP (tanpa dependency tambahan)
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 menit
const MIN_FAIL_DELAY_MS = 400;

interface AttemptEntry {
  count: number;
  windowStart: number;
}

const failedAttempts = new Map<string, AttemptEntry>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  for (const [key, entry] of failedAttempts.entries()) {
    if (now - entry.windowStart > WINDOW_MS) {
      failedAttempts.delete(key);
    }
  }
  const current = failedAttempts.get(ip);
  if (!current) return false;
  return current.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const current = failedAttempts.get(ip);
  if (!current || now - current.windowStart > WINDOW_MS) {
    failedAttempts.set(ip, { count: 1, windowStart: now });
  } else {
    current.count += 1;
  }
}

function clearFailures(ip: string): void {
  failedAttempts.delete(ip);
}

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

    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: "Terlalu banyak percobaan masuk. Coba lagi beberapa saat.",
          kode: "rate_limit",
        },
        { status: 429 }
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

    const { data: authData, error: signInError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    // Pesan generik yang sama untuk email tidak terdaftar, sandi salah, maupun belum konfirmasi
    if (signInError || !authData.user) {
      recordFailure(ip);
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
      // Hapus sesi segera di server agar cookie autentikasi dibersihkan
      await supabase.auth.signOut();
      recordFailure(ip);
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
      recordFailure(ip);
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

    clearFailures(ip);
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
