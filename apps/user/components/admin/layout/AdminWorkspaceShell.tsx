"use client";

import React, { useEffect, useState } from "react";
import { Moon, Shield, Sun, UserCircle2 } from "lucide-react";
import { ToastProvider } from "@/components/admin/ui/ToastProvider";
import { AdminStoreProvider, useAdminStore } from "@/lib/admin/admin-store";
import { ProfileModal } from "@/components/admin/features/profile/ProfileModal";
import { RBAC_ROLES, type RbacRole } from "@/lib/admin/rbac";
import { useRbac } from "@/lib/admin/rbac/use-rbac";

const LIVE_THEME_KEY = "sirkula-admin-ui-theme";

function DemoAdminUtilityBar() {
  const { theme, toggleTheme, profile } = useAdminStore();
  const { role, setRole, isServerEnforced } = useRbac();
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("dark");
    };
  }, []);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5EC] px-3 py-1 text-[11px] font-bold text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Panel Admin Sirkula</span>
          </span>
          <span className="inline-flex items-center rounded-full bg-[#FFF1D6] px-2.5 py-1 text-[11px] font-bold text-[#B45309] dark:bg-[#3A2A12] dark:text-[#FCD34D]">
            Mode Demo
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isServerEnforced && (
            <label className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <span className="hidden sm:inline font-medium">Peran:</span>
              <select
                aria-label="Ganti peran demo RBAC"
                value={role}
                onChange={(e) => setRole(e.target.value as RbacRole)}
                className="h-8 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3 text-[12px] font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[#133E2B]/30"
              >
                {RBAC_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3 text-[12px] font-semibold text-[var(--text)] hover:border-[#133E2B] transition-colors"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span className="hidden sm:inline">Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#133E2B]" aria-hidden="true" />
                <span className="hidden sm:inline">Gelap</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#133E2B] px-3.5 text-[12px] font-semibold text-white hover:bg-[#1B6B3A] transition-colors"
          >
            <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profil Saya</span>
            <span className="hidden md:inline text-white/75">
              · {profile.initials}
            </span>
          </button>
        </div>
      </div>

      <ProfileModal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </>
  );
}

function LiveAdminUtilityBar({ adminName }: { adminName: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(LIVE_THEME_KEY) === "dark";
    document.documentElement.classList.toggle("dark", saved);
    const raf = window.requestAnimationFrame(() => setDark(saved));
    return () => {
      window.cancelAnimationFrame(raf);
      document.documentElement.classList.remove("dark");
    };
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem(LIVE_THEME_KEY, next ? "dark" : "light");
  };

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5EC] px-3 py-1 text-[11px] font-bold text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]">
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Panel Admin Sirkula</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={dark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3 text-[12px] font-semibold text-[var(--text)] hover:border-[#133E2B] transition-colors"
        >
          {dark ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden sm:inline">Terang</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#133E2B]" aria-hidden="true" />
              <span className="hidden sm:inline">Gelap</span>
            </>
          )}
        </button>

        <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#133E2B] px-3.5 text-[12px] font-semibold text-white">
          <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{adminName}</span>
        </span>
      </div>
    </div>
  );
}

export function AdminWorkspaceShell({
  isDemoMode,
  adminName = "Administrator",
  children,
}: {
  isDemoMode: boolean;
  adminName?: string;
  children: React.ReactNode;
}) {
  const allowDemoShell = isDemoMode && process.env.NODE_ENV !== "production";

  if (!allowDemoShell) {
    return (
      <ToastProvider>
        <div className="admin-root min-h-[calc(100vh-4rem)] rounded-[24px] p-1 sm:p-2">
          <LiveAdminUtilityBar adminName={adminName} />
          <div className="admin-blur-target">{children}</div>
        </div>
      </ToastProvider>
    );
  }

  return (
    <ToastProvider>
      <AdminStoreProvider>
        <div className="admin-root min-h-[calc(100vh-4rem)] rounded-[24px] p-1 sm:p-2">
          <DemoAdminUtilityBar />
          <div className="admin-blur-target">{children}</div>
        </div>
      </AdminStoreProvider>
    </ToastProvider>
  );
}
