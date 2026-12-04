import type { Metadata } from "next";
import { getCallbackErrorMessage } from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LupaSandiCard } from "@/components/features/auth/LupaSandiCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi | Sirkula",
  description: "Minta tautan pengaturan ulang kata sandi akun Sirkula Anda.",
};

interface PageProps {
  searchParams: Promise<{
    from?: string;
    auth_error?: string;
  }>;
}

export default async function LupaSandiPage({ searchParams }: PageProps) {
  const resolved = await searchParams;
  const isConfigured = isSupabaseConfigured();
  const initialError = getCallbackErrorMessage(resolved?.auth_error);
  const backHref = resolved?.from === "admin" ? "/admin/masuk" : "/masuk";

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-10 px-4 sm:px-6">
      <LupaSandiCard
        isConfigured={isConfigured}
        backHref={backHref}
        initialError={initialError}
      />
    </div>
  );
}
