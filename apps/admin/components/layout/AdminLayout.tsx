"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { CommandPalette } from "@/components/features/dashboard/CommandPalette";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAdminStore } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { activeRoute, navigate } = useAdminStore();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div
      data-admin="true"
      className="admin-root admin-blur-target theme-transition flex min-h-screen w-full bg-bg-page text-ink"
    >
      <Sidebar
        activeMenu={activeRoute}
        onSelectMenu={navigate}
        isDrawerOpen={isDrawerOpen}
        onCloseDrawer={() => setIsDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onOpenMobileMenu={() => setIsDrawerOpen(true)}
          onOpenCommandPalette={() => setIsPaletteOpen(true)}
          onRequestLogout={() => setLogoutConfirmOpen(true)}
        />

        <main className="flex-1 w-full">
          <div className="mx-auto w-full max-w-[1180px] px-4 py-5 sm:px-6">
            {children}
          </div>
        </main>
      </div>

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectRoute={navigate}
      />

      <ConfirmDialog
        isOpen={logoutConfirmOpen}
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          showToast({ message: "Berhasil keluar", tone: "info" });
          navigate("login");
        }}
        title="Keluar dari Panel Admin?"
        description="Sesi admin Anda akan diakhiri. Anda dapat masuk kembali kapan saja."
        confirmLabel="Keluar"
        variant="danger"
      />
    </div>
  );
}
