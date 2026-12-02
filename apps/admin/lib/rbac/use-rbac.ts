"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isSupabaseDataMode } from "@/lib/data";
import {
  getActiveRbacRole,
  hasPermission,
  setActiveRbacRole,
  type RbacPermission,
  type RbacRole,
} from "@/lib/rbac";

interface ServerRbacSnapshot {
  role: RbacRole;
  permissions: Set<RbacPermission>;
  loaded: boolean;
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

export function useRbac() {
  const supabaseMode = isSupabaseDataMode();
  const demoRole = useSyncExternalStore<RbacRole>(
    subscribeDemo,
    getActiveRbacRole,
    () => "Super Admin"
  );

  const [serverRbac, setServerRbac] = useState<ServerRbacSnapshot>({
    role: "Hanya-Lihat",
    permissions: new Set<RbacPermission>(["dasbor:lihat"]),
    loaded: false,
  });

  useEffect(() => {
    if (!supabaseMode) return;
    let active = true;

    const fetchServerRole = () => {
      fetch("/api/admin/me", { credentials: "same-origin", cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((body) => {
          if (!active || !body?.ok || !body?.data) return;
          const nextRole = body.data.rbacRole as RbacRole;
          const nextPerms = Array.isArray(body.data.permissions)
            ? (body.data.permissions as RbacPermission[])
            : [];
          setServerRbac({
            role: nextRole,
            permissions: new Set(nextPerms),
            loaded: true,
          });
        })
        .catch(() => undefined);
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
      role: serverRbac.role,
      setRole: () => {
        // Pada mode Supabase, peran ditentukan oleh server (/api/admin/me), bukan localStorage
      },
      can: (perm: RbacPermission) =>
        serverRbac.loaded
          ? serverRbac.permissions.has(perm)
          : hasPermission(serverRbac.role, perm),
      isServerEnforced: true,
    };
  }

  return {
    role: demoRole,
    setRole: setActiveRbacRole,
    can: (perm: RbacPermission) => hasPermission(demoRole, perm),
    isServerEnforced: false,
  };
}
