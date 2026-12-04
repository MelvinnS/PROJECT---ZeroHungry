import { NextResponse } from "next/server";
import { createClient } from "@/server/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      await supabase.auth.signOut();
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("[API /api/admin/auth/logout POST unexpected]", err);
    return NextResponse.json(
      { ok: false, error: "Gagal mengakhiri sesi." },
      { status: 500 }
    );
  }
}
