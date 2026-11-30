"use client";

import { useSyncExternalStore } from "react";
import {
  getActiveRbacRole,
  hasPermission,
  setActiveRbacRole,
  type RbacPermission,
  type RbacRole,
} from "@/lib/rbac";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("zerohungry:rbac-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("zerohungry:rbac-change", callback);
    window.removeEventListener("storage", callback);
  };
}

export function useRbac() {
  const role = useSyncExternalStore<RbacRole>(
    subscribe,
    getActiveRbacRole,
    () => "Super Admin"
  );

  return {
    role,
    setRole: setActiveRbacRole,
    can: (perm: RbacPermission) => hasPermission(role, perm),
  };
}
