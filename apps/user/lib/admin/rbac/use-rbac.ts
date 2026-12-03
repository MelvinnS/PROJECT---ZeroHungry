"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isSupabaseDataMode } from "@/lib/admin/data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getActiveRbacRole,
  hasPermission,
  ROLE_PERMISSION_MATRIX,
  setActiveRbacRole,
  type RbacPermission,
  type RbacRole,
} from "@/lib/admin/rbac";

export type RbacFetchStatus = "loading" | "ready" | "error";

interface ServerRbacSnapshot {
  status: RbacFetchStatus;
  role: RbacRole;
  permissions: Set<RbacPermission>;
}

function subscribeDemo(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("zerohungry:rbac-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("zerohungry:rbac-change", callback);
    window.removeEventListener("storage", callback);
  };
}

const READ_ONLY_SNAPSHOT: ServerRbacSnapshot = {
  status: "error",
  role: "Hanya-Lihat",
  permissions: new Set<RbacPermission>(ROLE_PERMISSION_MATRIX["Hanya-Lihat"]),
};

export function useRbac() {
  const isProd = process.env.NODE_ENV === "production";
  const supabaseMode = isProd || isSupabaseDataMode() || isSupabaseConfigured();
  const demoRole = useSyncExternalStore<RbacRole>(
    subscribeDemo,
    getActiveRbacRole,
    () => "Super Admin"
  );

  // State awal sebelum fetch /api/admin/me selesai adalah "loading"
  // sehingga seluruh tombol aksi terkunci (can() => false), bukan "Super Admin".
  const [serverRbac, setServerRbac] = useState<ServerRbacSnapshot>({
    status: "loading",
    role: "Hanya-Lihat",
    permissions: new Set<RbacPermission>(),
  });

  useEffect(() => {
    if (!supabaseMode) return;
    let active = true;

    const fetchServerRole = () => {
      setServerRbac((prev) => ({ ...prev, status: "loading" }));
      fetch("/api/admin/me", { credentials: "same-origin", cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) {
            if (active) setServerRbac(READ_ONLY_SNAPSHOT);
            return;
          }
          const body = await res.json().catch(() => null);
          if (!active) return;
          if (!body?.ok || !body?.data) {
            setServerRbac(READ_ONLY_SNAPSHOT);
            return;
          }
          const nextRole = body.data.rbacRole as RbacRole;
          const nextPerms = Array.isArray(body.data.permissions)
            ? (body.data.permissions as RbacPermission[])
            : [...(ROLE_PERMISSION_MATRIX[nextRole] ?? ROLE_PERMISSION_MATRIX["Hanya-Lihat"])];
          setServerRbac({
            status: "ready",
            role: nextRole,
            permissions: new Set(nextPerms),
          });
        })
        .catch(() => {
          if (active) setServerRbac(READ_ONLY_SNAPSHOT);
        });
    };

    fetchServerRole();
    window.addEventListener("zerohungry:rbac-change", fetchServerRole);
    return () => {
      active = false;
      window.removeEventListener("zerohungry:rbac-change", fetchServerRole);
    };
  }, [supabaseMode]);

  if (supabaseMode) {
    return {
      status: serverRbac.status,
      isLoading: serverRbac.status === "loading",
      role: serverRbac.role,
      setRole: () => {
        // Pada mode Supabase/production, peran ditentukan oleh server (/api/admin/me)
      },
      can: (perm: RbacPermission) => {
        if (serverRbac.status === "loading") return false;
        return serverRbac.permissions.has(perm);
      },
      isServerEnforced: true,
    };
  }

  return {
    status: "ready" as RbacFetchStatus,
    isLoading: false,
    role: demoRole,
    setRole: setActiveRbacRole,
    can: (perm: RbacPermission) => hasPermission(demoRole, perm),
    isServerEnforced: false,
  };
}
