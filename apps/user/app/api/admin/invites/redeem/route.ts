import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { GENERIC_INVITE_ERROR } from "@/lib/admin/invite-code";
import { extractClientIp, hashClientIp } from "@/server/services/admin-invites";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RedeemSchema = z.object({
  kode: z.string().trim().min(1).max(100),
});

const MIN_RESPONSE_DELAY_MS = 350;

async function ensureMinimumElapsed(startedAt: number): Promise<void> {
  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_RESPONSE_DELAY_MS) {
    await new Promise((resolve) =>
      setTimeout(resolve, MIN_RESPONSE_DELAY_MS - elapsed)
    );
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "Layanan autentikasi belum dikonfigurasi.", kode: "config" },
        { status: 503 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        { ok: false, error: "Silakan masuk terlebih dahulu sebelum menukar kode.", kode: "auth" },
        { status: 401 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        { ok: false, error: GENERIC_INVITE_ERROR, kode: "invalid_code" },
        { status: 400 }
      );
    }

    const parsed = RedeemSchema.safeParse(rawBody);
    if (!parsed.success) {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        { ok: false, error: GENERIC_INVITE_ERROR, kode: "invalid_code" },
        { status: 400 }
      );
    }

    const ipHash = hashClientIp(extractClientIp(req.headers));
    const { data, error: rpcError } = await supabase.rpc("redeem_admin_invite", {
      kode: parsed.data.kode,
      p_ip_hash: ipHash,
    });

    if (rpcError) {
      console.error("[API /api/admin/invites/redeem POST]", rpcError.code, rpcError.message);
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        { ok: false, error: GENERIC_INVITE_ERROR, kode: "invalid_code" },
        { status: 400 }
      );
    }

    const result = data as {
      ok?: boolean;
      rate_limited?: boolean;
      role?: string;
    } | null;

    if (!result?.ok) {
      await ensureMinimumElapsed(startedAt);
      return NextResponse.json(
        {
          ok: false,
          error: GENERIC_INVITE_ERROR,
          kode: result?.rate_limited ? "rate_limit" : "invalid_code",
        },
        { status: result?.rate_limited ? 429 : 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        role: result.role ?? "admin",
        redirectTo: "/dashboard/admin",
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API /api/admin/invites/redeem POST unexpected]", err);
    await ensureMinimumElapsed(startedAt);
    return NextResponse.json(
      { ok: false, error: GENERIC_INVITE_ERROR, kode: "server_error" },
      { status: 500 }
    );
  }
}
