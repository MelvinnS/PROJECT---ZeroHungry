import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  buildAuthCallbackUrl,
  getCallbackErrorMessage,
  getPostAuthRedirect,
  isAdminRoutePath,
  sanitizeAdminNext,
  sanitizeNext,
  terjemahAuthError,
} from "@/lib/auth-client";
import { parsePublicEnv } from "@/lib/admin/env";
import { proxy } from "@/proxy";

test("terjemahAuthError memetakan seluruh error autentikasi umum ke Bahasa Indonesia", () => {
  assert.equal(
    terjemahAuthError({ message: "Invalid login credentials" }),
    "Email atau kata sandi salah."
  );
  assert.equal(
    terjemahAuthError({ message: "User already registered" }),
    "Email ini sudah terdaftar. Silakan masuk."
  );
  assert.equal(
    terjemahAuthError({
      code: "email_address_invalid",
      message: 'Email address "foo@invalid" is invalid',
    }),
    "Alamat email tidak valid atau tidak didukung. Gunakan alamat email aktif yang benar."
  );
  assert.equal(
    terjemahAuthError({ message: "Password should be at least 8 characters" }),
    "Kata sandi terlalu lemah. Gunakan minimal 8 karakter."
  );
  assert.equal(
    terjemahAuthError({ code: "over_email_send_rate_limit" }),
    "Batas pengiriman email konfirmasi tercapai. Tunggu beberapa saat lalu coba lagi."
  );
  assert.equal(
    terjemahAuthError({ message: "over_request_rate_limit" }),
    "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi."
  );
  assert.equal(
    terjemahAuthError({ message: "Email not confirmed" }),
    "Email belum dikonfirmasi. Periksa kotak masuk atau folder spam Anda."
  );
  assert.equal(
    terjemahAuthError({ code: "signup_disabled" }),
    "Pendaftaran akun baru sedang dinonaktifkan sementara."
  );
  assert.equal(
    terjemahAuthError({ code: "user_banned" }),
    "Akun ini sedang ditangguhkan. Hubungi administrator."
  );
  assert.equal(
    terjemahAuthError(new TypeError("Failed to fetch")),
    "Gangguan koneksi jaringan. Periksa internet Anda lalu coba lagi."
  );
});

test("getCallbackErrorMessage menerjemahkan error callback dengan ramah", () => {
  assert.equal(getCallbackErrorMessage(null), null);
  assert.equal(getCallbackErrorMessage(""), null);
  assert.match(getCallbackErrorMessage("link_expired") ?? "", /kedaluwarsa/i);
  assert.match(getCallbackErrorMessage("otp_expired") ?? "", /kedaluwarsa/i);
  assert.match(
    getCallbackErrorMessage("auth_callback_failed") ?? "",
    /gagal memverifikasi/i
  );
});

test("sanitizeNext, sanitizeAdminNext, dan getPostAuthRedirect mencegah open redirect dan loop", () => {
  assert.equal(sanitizeNext("/dashboard/resep"), "/dashboard/resep");
  assert.equal(sanitizeNext("https://evil.example"), "/dashboard");
  assert.equal(sanitizeNext("//evil.example"), "/dashboard");

  assert.equal(sanitizeAdminNext("/dashboard/admin/resep"), "/dashboard/admin/resep");
  assert.equal(sanitizeAdminNext("/dashboard/admin/403"), "/dashboard/admin");
  assert.equal(sanitizeAdminNext("/dashboard"), "/dashboard/admin");
  assert.equal(sanitizeAdminNext("https://evil.example"), "/dashboard/admin");

  assert.equal(isAdminRoutePath("/dashboard/admin"), true);
  assert.equal(isAdminRoutePath("/dashboard/admin/bahan"), true);
  assert.equal(isAdminRoutePath("/admin/masuk"), true);
  assert.equal(isAdminRoutePath("/dashboard"), false);

  assert.equal(getPostAuthRedirect("admin", "/dashboard/admin/resep"), "/dashboard/admin/resep");
  assert.equal(getPostAuthRedirect("admin", "/dashboard"), "/dashboard/admin");
  assert.equal(getPostAuthRedirect("rumah_tangga", "/dashboard/admin"), "/dashboard");
  assert.equal(getPostAuthRedirect("usaha", "/dashboard/kalkulator"), "/dashboard/kalkulator");
});

test("buildAuthCallbackUrl menghasilkan URL callback pada origin produksi", () => {
  assert.equal(
    buildAuthCallbackUrl("https://sirkula-gamma.vercel.app", "/dashboard"),
    "https://sirkula-gamma.vercel.app/auth/callback?next=%2Fdashboard"
  );
  assert.equal(
    buildAuthCallbackUrl("https://sirkula-gamma.vercel.app", "/atur-ulang-sandi"),
    "https://sirkula-gamma.vercel.app/auth/callback?next=%2Fatur-ulang-sandi"
  );
});

test("proxy mengizinkan akses ke /lupa-sandi dan /atur-ulang-sandi tanpa redirect login", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const forgotReq = new NextRequest("https://sirkula-gamma.vercel.app/lupa-sandi");
    const forgotRes = await proxy(forgotReq);
    assert.equal(forgotRes.headers.get("location"), null);

    const resetReq = new NextRequest("https://sirkula-gamma.vercel.app/atur-ulang-sandi");
    const resetRes = await proxy(resetReq);
    assert.equal(resetRes.headers.get("location"), null);
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});

test("parsePublicEnv tidak jatuh ke mode demo di produksi saat Supabase siap", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const res = parsePublicEnv({
      NEXT_PUBLIC_DATA_MODE: undefined,
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_12345678901234567890",
    });
    assert.equal(res.isSupabaseReady, true);
    assert.equal(res.effectiveMode, "supabase");
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});

test("proxy menjaga rute user & admin tanpa redirect loop di /admin/masuk", async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  try {
    const loginReq = new NextRequest("https://sirkula-gamma.vercel.app/admin/masuk");
    const loginRes = await proxy(loginReq);
    assert.equal(loginRes.headers.get("location"), null);

    const userDashReq = new NextRequest("https://sirkula-gamma.vercel.app/dashboard/resep");
    const userDashRes = await proxy(userDashReq);
    assert.equal(userDashRes.status, 307);
    assert.equal(
      userDashRes.headers.get("location"),
      "https://sirkula-gamma.vercel.app/masuk?next=%2Fdashboard%2Fresep"
    );
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
  }
});
