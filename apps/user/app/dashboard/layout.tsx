import React, { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUserProfile } from "@/server/services/auth";
import { DashboardLayoutClient } from "@/components/features/dashboard/DashboardLayoutClient";

export const metadata: Metadata = {
  title: "Dashboard | Dari Sisa Jadi Nilai",
  description: "Dashboard pemantauan penyelamatan pangan dan dampak dapurmu.",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUserProfile();

  if (!user) {
    redirect("/masuk?next=/dashboard");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAF9]" />}>
      <DashboardLayoutClient role={user.role} profil={user}>
        {children}
      </DashboardLayoutClient>
    </Suspense>
  );
}

