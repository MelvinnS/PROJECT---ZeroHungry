import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getCurrentUserProfile } from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AturUlangSandiCard } from "@/components/features/auth/AturUlangSandiCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi | Sirkula",
  description: "Tetapkan kata sandi baru untuk akun Sirkula Anda.",
};

const RECOVERY_COOKIE_NAME = "sirkula_recovery_session";

export default async function AturUlangSandiPage() {
  const isConfigured = isSupabaseConfigured();
  const cookieStore = await cookies();
  const hasRecoveryCookie =
    cookieStore.get(RECOVERY_COOKIE_NAME)?.value === "1";

  const user = isConfigured && hasRecoveryCookie
    ? await getCurrentUserProfile()
    : null;

  const hasValidRecoverySession = Boolean(hasRecoveryCookie && user);

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-10 px-4 sm:px-6">
      <AturUlangSandiCard hasValidRecoverySession={hasValidRecoverySession} />
    </div>
  );
}
