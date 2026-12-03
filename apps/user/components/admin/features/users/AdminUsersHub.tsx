"use client";

import React from "react";
import { UsersManagementView } from "@/components/admin/features/users/UsersManagementView";
import {
  AdminPenggunaClient,
  type AdminPenggunaItem,
} from "@/components/features/admin/AdminPenggunaClient";

interface AdminUsersHubProps {
  liveItems: AdminPenggunaItem[];
  liveError?: string | null;
  hasLiveDatabase: boolean;
}

export function AdminUsersHub({
  liveItems,
  liveError = null,
  hasLiveDatabase,
}: AdminUsersHubProps) {
  if (hasLiveDatabase || process.env.NODE_ENV === "production") {
    return <AdminPenggunaClient items={liveItems} loadError={liveError} />;
  }

  return <UsersManagementView />;
}
