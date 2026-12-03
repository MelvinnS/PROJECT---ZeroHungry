import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sanitizeNext } from "@/lib/auth-client";

export const dynamic = "force-dynamic";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * Route callback autentikasi & konfirmasi email Supabase.
 * Selalu melakukan redirect relatif terhadap origin request aktual
 * (mis. https://sirkula.com atau https://admin.sirkula.com), bukan URL hardcode.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type") as EmailOtpType | null;
  const safeNext = sanitizeNext(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/masuk", request.nextUrl.origin));
  }

  try {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(
          new URL(safeNext, request.nextUrl.origin)
        );
      }
    } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
      const { error } = await supabase.auth.verifyOtp({
        type: rawType,
        token_hash: tokenHash,
      });
      if (!error) {
        return NextResponse.redirect(
          new URL(safeNext, request.nextUrl.origin)
        );
      }
    }
  } catch {
    // Jatuh ke halaman masuk pada origin yang sama jika penukaran sesi gagal
  }

  const fallbackLogin = new URL("/masuk", request.nextUrl.origin);
  fallbackLogin.searchParams.set("next", safeNext);
  return NextResponse.redirect(fallbackLogin);
}
