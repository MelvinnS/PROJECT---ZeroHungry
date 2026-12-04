import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getCallbackErrorMessage,
  getCurrentUserProfile,
  sanitizeAdminNext,
} from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminAuthCard } from "@/components/features/admin/AdminAuthCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk Admin · Sirkula",
  description: "Halaman masuk khusus administrator panel Sirkula.",
};

interface AdminMasukPageProps {
  searchParams: Promise<{
    next?: string;
    auth_error?: string;
  }>;
}

export default async function AdminMasukPage({
  searchParams,
}: AdminMasukPageProps) {
  const resolvedSearchParams = await searchParams;
  const nextUrl = sanitizeAdminNext(resolvedSearchParams?.next);
  const initialError = getCallbackErrorMessage(resolvedSearchParams?.auth_error);
  const isConfigured = isSupabaseConfigured();

  if (isConfigured) {
    const user = await getCurrentUserProfile();
    if (user?.role === "admin") {
      redirect(nextUrl);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-10 px-4 sm:px-6 bg-white">
      <AdminAuthCard
        nextUrl={nextUrl}
        isConfigured={isConfigured}
        initialError={initialError}
      />
    </div>
  );
}
