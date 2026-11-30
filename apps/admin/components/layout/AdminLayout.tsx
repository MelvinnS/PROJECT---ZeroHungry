"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { CommandPalette } from "@/components/features/dashboard/CommandPalette";
import { ProfileModal } from "@/components/features/profile/ProfileModal";
import { IdleSessionWatcher } from "@/components/features/auth/IdleSessionWatcher";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { useAdminStore } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";
import { Download } from "lucide-react";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { activeRoute, navigate, auditLogs, preferences } = useAdminStore();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [auditFilter, setAuditFilter] = useState<string>("all");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      } else if (
        e.key === "?" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement)?.tagName
        ) &&
        !(e.target as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        setIsShortcutsOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredLogs = auditLogs.filter(
    (l) => auditFilter === "all" || l.category === auditFilter
  );

  const exportAuditCsv = () => {
    const headers = ["Aktor", "Aksi", "Target", "Kategori", "Waktu"];
    const rows = filteredLogs.map((l) => [
      l.actor,
      l.action,
      l.target,
      l.category,
      l.timestamp,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "log-aktivitas-admin.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({ message: "Log aktivitas diekspor ke CSV.", tone: "success" });
  };

  return (
    <div
      data-admin="true"
      data-density={preferences.density}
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
          onOpenProfileModal={() => setIsProfileOpen(true)}
          onOpenAuditLog={() => setIsAuditOpen(true)}
          onRequestLogout={() => setLogoutConfirmOpen(true)}
        />

        <main className="flex-1 w-full">
          <div className="mx-auto w-full max-w-[var(--content-max)] px-4 py-4 sm:px-6 space-y-[var(--gap)]">
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[var(--mint-50)] border border-[var(--border)] px-3.5 py-2 text-[12px] text-[var(--text-2)]"
            >
              <span>
                <strong className="font-semibold text-[#1E6B43]">
                  Mode demo:
                </strong>{" "}
                data tersimpan di peramban ini (belum tersambung ke server).
              </span>
            </div>
            {children}
          </div>
          <IdleSessionWatcher />
        </main>
      </div>

      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectRoute={navigate}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      {/* Audit Log Drawer */}
      <GlassDrawer
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        side="right"
        title="Log Aktivitas Admin"
        subtitle="Jejak perubahan data secara real-time"
        widthClass="w-[390px] max-w-[92vw]"
      >
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <GlassSelect
              value={auditFilter}
              onChange={(val) => setAuditFilter(val)}
              ariaLabel="Filter kategori log"
              options={[
                { value: "all", label: "Semua Aktivitas" },
                { value: "recipe", label: "Resep" },
                { value: "ingredient", label: "Bahan" },
                { value: "profile", label: "Profil" },
                { value: "partner", label: "Mitra" },
              ]}
              className="h-[32px] rounded-full bg-[var(--bg-soft)] text-[12px]"
            />
            <GlassButton
              variant="outline"
              onClick={exportAuditCsv}
              className="h-[32px] px-3 text-[11px]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Ekspor CSV
            </GlassButton>
          </div>
          <ul className="space-y-2">
            {filteredLogs.map((log) => (
              <li
                key={log.id}
                className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3 text-[12px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{log.actor}</span>
                  <span className="text-[10px] text-muted">{log.timestamp}</span>
                </div>
                <p className="mt-0.5 text-[var(--text-2)]">
                  {log.action}: <strong className="text-ink">{log.target}</strong>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </GlassDrawer>

      {/* Keyboard Shortcuts Help Modal (?) */}
      <GlassModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        maxWidthClass="max-w-sm"
        title="Pintasan Keyboard Admin"
        description="Gunakan pintasan berikut untuk navigasi lebih cepat."
      >
        <ul className="space-y-2 text-[12px]">
          {[
            { key: "Ctrl / Cmd + K", desc: "Buka pencarian global lintas modul" },
            { key: "?", desc: "Tampilkan daftar pintasan keyboard" },
            { key: "Esc", desc: "Tutup modal, drawer, atau popover aktif" },
            { key: "Panah Kiri / Kanan", desc: "Navigasi titik grafik & tab" },
          ].map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-soft)] px-3 py-2 border border-[var(--border)]"
            >
              <span className="text-[var(--text-2)]">{item.desc}</span>
              <kbd className="rounded bg-bg-inner px-2 py-0.5 text-[11px] font-semibold text-ink border border-[var(--border)] whitespace-nowrap">
                {item.key}
              </kbd>
            </li>
          ))}
        </ul>
      </GlassModal>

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
