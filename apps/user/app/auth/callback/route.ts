import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  isAdminRoutePath,
  sanitizeAdminNext,
  sanitizeNext,
} from "@/lib/auth-client";

export const dynamic = "force-dynamic";

const RECOVERY_COOKIE_NAME = "sirkula_recovery_session";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isRecoveryTarget(safeNext: string, rawType: EmailOtpType | null): boolean {
  return (
    rawType === "recovery" ||
    safeNext === "/atur-ulang-sandi" ||
    safeNext.startsWith("/atur-ulang-sandi?")
  );
}

function buildErrorFallbackUrl(
  origin: string,
  safeNext: string,
  errorCode: string,
  isRecovery: boolean
): URL {
  if (isRecovery) {
    const fallback = new URL("/lupa-sandi", origin);
    fallback.searchParams.set("auth_error", errorCode);
    return fallback;
  }
  if (safeNext.startsWith("/admin/daftar")) {
    const fallback = new URL("/admin/daftar", origin);
    fallback.searchParams.set("auth_error", errorCode);
    return fallback;
  }
  const isAdminTarget = isAdminRoutePath(safeNext);
  const targetPath = isAdminTarget ? "/admin/masuk" : "/masuk";
  const fallback = new URL(targetPath, origin);
  fallback.searchParams.set(
    "next",
    isAdminTarget ? sanitizeAdminNext(safeNext) : safeNext
  );
  fallback.searchParams.set("auth_error", errorCode);
  return fallback;
}

function classifyCallbackError(rawMessage?: string | null): string {
  const msg = (rawMessage || "").toLowerCase();
  if (
    msg.includes("expired") ||
    msg.includes("invalid") ||
    msg.includes("already") ||
    msg.includes("otp") ||
    msg.includes("access_denied")
  ) {
    return "link_expired";
  }
  return "auth_callback_failed";
}

function buildSuccessRedirect(
  origin: string,
  safeNext: string,
  isRecovery: boolean
): NextResponse {
  const destination = isRecovery ? "/atur-ulang-sandi" : safeNext;
  const response = NextResponse.redirect(new URL(destination, origin));
  if (isRecovery) {
    response.cookies.set(RECOVERY_COOKIE_NAME, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 15 * 60, // 15 menit
    });
  }
  return response;
}

/**
 * Route callback autentikasi, konfirmasi email, & pemulihan kata sandi Supabase.
 * Selalu melakukan redirect relatif terhadap origin request aktual
 * (mis. https://sirkula-gamma.vercel.app), bukan URL hardcode.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type") as EmailOtpType | null;
  const safeNext = sanitizeNext(searchParams.get("next"));
  const recoveryFlow = isRecoveryTarget(safeNext, rawType);
  const upstreamError =
    searchParams.get("error_code") ||
    searchParams.get("error") ||
    searchParams.get("error_description");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      new URL(
        recoveryFlow
          ? "/lupa-sandi"
          : isAdminRoutePath(safeNext)
          ? "/admin/masuk"
          : "/masuk",
        request.nextUrl.origin
      )
    );
  }

  if (upstreamError) {
    return NextResponse.redirect(
      buildErrorFallbackUrl(
        request.nextUrl.origin,
        safeNext,
        classifyCallbackError(upstreamError),
        recoveryFlow
      )
    );
  }

  let errorCode = "auth_callback_failed";

  try {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return buildSuccessRedirect(
          request.nextUrl.origin,
          safeNext,
          recoveryFlow
        );
      }
      errorCode = classifyCallbackError(error.message);
    } else if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType)) {
      const { error } = await supabase.auth.verifyOtp({
        type: rawType,
        token_hash: tokenHash,
      });
      if (!error) {
        return buildSuccessRedirect(
          request.nextUrl.origin,
          safeNext,
          recoveryFlow
        );
      }
      errorCode = classifyCallbackError(error.message);
    } else {
      errorCode = "link_expired";
    }
  } catch {
    errorCode = "auth_callback_failed";
  }

  return NextResponse.redirect(
    buildErrorFallbackUrl(
      request.nextUrl.origin,
      safeNext,
      errorCode,
      recoveryFlow
    )
  );
}
