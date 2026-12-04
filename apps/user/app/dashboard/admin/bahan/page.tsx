import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { listBahanAndCategories } from "@/server/services/bahan";
import { DemoBahanPage } from "@/components/admin/features/demo/DemoBahanPage";
import { LiveIngredientsClient } from "@/components/admin/features/ingredients/LiveIngredientsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Database Bahan · Sirkula",
  description: "Manajemen komoditas bahan pangan, kategori, dan umur simpan.",
};

interface AdminBahanPageProps {
  searchParams?: Promise<{ tambah?: string }>;
}

export default async function AdminBahanRoute({
  searchParams,
}: AdminBahanPageProps) {
  const isDemoAllowed =
    process.env.NODE_ENV !== "production" && !isSupabaseConfigured();

  if (isDemoAllowed) {
    return <DemoBahanPage />;
  }

  if (!isSupabaseConfigured()) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fbahan");
  }

  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/admin/masuk?next=%2Fdashboard%2Fadmin%2Fbahan");
  }
  if (user.role !== "admin") {
    redirect("/dashboard/admin/403");
  }

  const resolved = searchParams ? await searchParams : {};
  const openAddInitially = resolved?.tambah === "1";

  const res = await listBahanAndCategories();

  return (
    <LiveIngredientsClient
      initialIngredients={res.ingredients}
      initialCategories={res.categories}
      tableMissing={res.tableMissing}
      loadError={res.error}
      openAddInitially={openAddInitially}
    />
  );
}
