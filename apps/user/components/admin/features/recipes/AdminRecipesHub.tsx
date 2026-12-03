"use client";

import React from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { RecipeModerationPage } from "@/components/admin/features/recipes/RecipeModerationPage";
import {
  AdminResepClient,
  type AdminResepItem,
} from "@/components/resep/AdminResepClient";
import type { ResepStatus } from "@/lib/resep-schema";

interface AdminRecipesHubProps {
  liveItems: AdminResepItem[];
  liveStatus: ResepStatus;
  liveCounts: Record<ResepStatus, number>;
  liveError?: string | null;
  hasLiveDatabase: boolean;
}

export function AdminRecipesHub({
  liveItems,
  liveStatus,
  liveCounts,
  liveError = null,
  hasLiveDatabase,
}: AdminRecipesHubProps) {
  if (hasLiveDatabase || process.env.NODE_ENV === "production") {
    return (
      <AdminResepClient
        items={liveItems}
        activeStatus={liveStatus}
        counts={liveCounts}
        loadError={liveError}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Link
          href="/dashboard/admin/resep/baru"
          className="inline-flex items-center gap-2 rounded-full bg-[#133E2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B6B3A] transition-colors"
        >
          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah Resep Baru</span>
        </Link>
      </div>
      <RecipeModerationPage />
    </div>
  );
}
