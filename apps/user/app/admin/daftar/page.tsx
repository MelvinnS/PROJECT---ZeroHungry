import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getCallbackErrorMessage,
  getCurrentUserProfile,
} from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AdminRegisterCard } from "@/components/features/admin/AdminRegisterCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Daftar Admin dengan Undangan · Sirkula",
  description:
    "Halaman pendaftaran khusus calon administrator Sirkula menggunakan kode undangan resmi.",
};

interface AdminDaftarPageProps {
  searchParams: Promise<{
    step?: string;
    auth_error?: string;
  }>;
}

export default async function AdminDaftarPage({
  searchParams,
}: AdminDaftarPageProps) {
  const resolvedSearchParams = await searchParams;
  const isConfigured = isSupabaseConfigured();
  const initialError = getCallbackErrorMessage(resolvedSearchParams?.auth_error);

  let currentUser: { id: string; nama: string } | null = null;
  if (isConfigured) {
    const profile = await getCurrentUserProfile();
    if (profile?.role === "admin") {
      redirect("/dashboard/admin");
    }
    if (profile) {
      currentUser = { id: profile.id, nama: profile.nama };
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-10 px-4 sm:px-6 bg-white">
      <AdminRegisterCard
        isConfigured={isConfigured}
        currentUser={currentUser}
        initialStep={resolvedSearchParams?.step === "redeem" ? "redeem" : "daftar"}
        initialError={initialError}
      />
    </div>
  );
}
