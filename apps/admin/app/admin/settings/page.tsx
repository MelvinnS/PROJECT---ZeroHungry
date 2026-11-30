"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Download,
  HelpCircle,
  Palette,
  RotateCcw,
  Shield,
  Sliders,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  FormField,
  SectionCard,
  SemanticBadge,
} from "@/components/ui/AdminSystem";
import { useAdminStore, type ThemePreference } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";

type SettingsTab =
  | "organisasi"
  | "tampilan"
  | "keamanan"
  | "data"
  | "bantuan";

export default function AdminSettingsPage() {
  const { preferences, updatePreferences, addAuditLog } = useAdminStore();
  const { showToast } = useToast();

  const [tab, setTab] = useState<SettingsTab>("organisasi");
  const [orgName, setOrgName] = useState("Food Rescue Nusantara");
  const [orgEmail, setOrgEmail] = useState("operasional@zerohungry.id");
  const [timezone, setTimezone] = useState("Asia/Jakarta (WIB)");
  const [require2fa, setRequire2fa] = useState(true);
  const [idleMinutes, setIdleMinutes] = useState("30");
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleExportDemoData = () => {
    const dump: Record<string, unknown> = {};
    if (typeof window !== "undefined") {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("food-rescue")) {
          dump[key] = window.localStorage.getItem(key);
        }
      }
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cadangan-data-demo-admin.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({ message: "Data demo berhasil diekspor (JSON).", tone: "success" });
  };

  const handleResetDemoData = () => {
    if (typeof window !== "undefined") {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("food-rescue")) keysToRemove.push(key);
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    }
    setResetConfirmOpen(false);
    showToast({
      message: "Data contoh direset. Memuat ulang halaman...",
      tone: "info",
    });
    window.setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Pengaturan Sistem"
        sdgBadge="Konfigurasi Panel Admin • Mode Demo"
        title="Pengaturan Sistem & Pusat Bantuan"
        description="Kelola profil organisasi, kepadatan tampilan, kebijakan keamanan 2FA, peran akses, dan data demo peramban."
        rightSlot={
          <Link href="/admin/roles">
            <GlassButton variant="outline" className="h-[34px] px-3 text-[12.5px]">
              <Users className="h-3.5 w-3.5" />
              Kelola Peran &amp; Izin
            </GlassButton>
          </Link>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: "organisasi", label: "Organisasi", icon: Sliders },
            { id: "tampilan", label: "Tampilan", icon: Palette },
            { id: "keamanan", label: "Keamanan Global", icon: Shield },
            { id: "data", label: "Data Demo & Versi", icon: Download },
            { id: "bantuan", label: "Pusat Bantuan", icon: HelpCircle },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <GlassButton
              key={t.id}
              variant={tab === t.id ? "primary" : "outline"}
              onClick={() => setTab(t.id)}
              className="h-[32px] px-3 text-[12px]"
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </GlassButton>
          );
        })}
      </div>

      {tab === "organisasi" ? (
        <SectionCard
          title="Identitas Organisasi & Zona Waktu"
          description="Pengaturan dasar yang muncul pada laporan rekap dan notifikasi."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            <FormField label="Nama Organisasi">
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
              />
            </FormField>
            <FormField label="Email Operasional">
              <input
                type="email"
                value={orgEmail}
                onChange={(e) => setOrgEmail(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
              />
            </FormField>
            <FormField label="Bahasa Antarmuka">
              <input
                type="text"
                readOnly
                value="Bahasa Indonesia (id-ID)"
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-muted"
              />
            </FormField>
            <FormField label="Zona Waktu Standar">
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12.5px] text-ink"
              >
                <option value="Asia/Jakarta (WIB)">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar (WITA)">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura (WIT)">Asia/Jayapura (WIT)</option>
              </select>
            </FormField>
          </div>
          <div>
            <GlassButton
              variant="primary"
              onClick={() => {
                addAuditLog("Memperbarui pengaturan organisasi", orgName, "system");
                showToast({ message: "Pengaturan organisasi disimpan.", tone: "success" });
              }}
              className="h-[34px] px-4 text-[12.5px]"
            >
              Simpan Perubahan
            </GlassButton>
          </div>
        </SectionCard>
      ) : tab === "tampilan" ? (
        <SectionCard
          title="Preferensi Tampilan & Kepadatan"
          description="Tersimpan otomatis di peramban dan berlaku pada seluruh halaman admin."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <FormField label="Tema Warna">
              <select
                value={preferences.themePreference}
                onChange={(e) =>
                  updatePreferences({
                    themePreference: e.target.value as ThemePreference,
                  })
                }
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12.5px] text-ink"
              >
                <option value="light">Terang</option>
                <option value="dark">Gelap</option>
                <option value="system">Ikuti Sistem</option>
              </select>
            </FormField>
            <FormField label="Kepadatan Tampilan">
              <select
                value={preferences.density}
                onChange={(e) =>
                  updatePreferences({
                    density: e.target.value as "compact" | "comfortable",
                  })
                }
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12.5px] text-ink"
              >
                <option value="compact">Kompak (Standar)</option>
                <option value="comfortable">Nyaman</option>
              </select>
            </FormField>
          </div>
        </SectionCard>
      ) : tab === "keamanan" ? (
        <SectionCard
          title="Kebijakan Keamanan Global (Mode Demo)"
          description="Atur kewajiban autentikasi dua faktor dan batas waktu sesi tidak aktif."
          rightSlot={<SemanticBadge tone="success">NIST 800-63B</SemanticBadge>}
        >
          <div className="space-y-3 max-w-xl text-[12.5px]">
            <label className="flex items-center justify-between rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 cursor-pointer">
              <div>
                <p className="font-semibold text-ink">Wajibkan 2FA (TOTP) untuk Admin</p>
                <p className="text-[11px] text-muted">
                  Meminta kode 6 digit untuk aksi sensitif (ubah peran, hapus akun).
                </p>
              </div>
              <input
                type="checkbox"
                checked={require2fa}
                onChange={(e) => setRequire2fa(e.target.checked)}
                className="h-4 w-4 accent-[#1E6B43]"
              />
            </label>
            <FormField label="Batas Sesi Tidak Aktif (Menit)">
              <select
                value={idleMinutes}
                onChange={(e) => setIdleMinutes(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12.5px] text-ink"
              >
                <option value="15">15 Menit</option>
                <option value="30">30 Menit (Disarankan)</option>
                <option value="60">60 Menit</option>
              </select>
            </FormField>
            <GlassButton
              variant="primary"
              onClick={() => {
                addAuditLog(
                  "Memperbarui kebijakan keamanan",
                  `2FA=${require2fa ? "Wajib" : "Opsional"}, Idle=${idleMinutes}m`,
                  "system"
                );
                showToast({ message: "Kebijakan keamanan disimpan.", tone: "success" });
              }}
              className="h-[34px] px-4 text-[12.5px]"
            >
              Simpan Kebijakan
            </GlassButton>
          </div>
        </SectionCard>
      ) : tab === "data" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SectionCard
            title="Cadangkan & Reset Data Demo"
            description="Seluruh perubahan di mode demo disimpan di localStorage peramban."
          >
            <div className="flex flex-wrap gap-2">
              <GlassButton
                variant="outline"
                onClick={handleExportDemoData}
                className="h-[34px] px-3.5 text-[12px]"
              >
                <Download className="h-3.5 w-3.5" />
                Ekspor Data Demo (JSON)
              </GlassButton>
              <GlassButton
                variant="danger"
                onClick={() => setResetConfirmOpen(true)}
                className="h-[34px] px-3.5 text-[12px]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Data Contoh
              </GlassButton>
            </div>
          </SectionCard>

          <SectionCard
            title="Tentang Panel Admin"
            description="Informasi versi dan arsitektur aplikasi."
          >
            <dl className="space-y-1.5 text-[12px]">
              <div className="flex justify-between">
                <dt className="text-muted">Aplikasi</dt>
                <dd className="font-semibold text-ink">Food Rescue Panel Admin</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Versi</dt>
                <dd className="font-semibold text-ink tabular-nums">1.0.0-demo</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Mode Penyimpanan</dt>
                <dd className="font-semibold text-[#1E6B43]">Demo Lokal (Tanpa Backend)</dd>
              </div>
            </dl>
          </SectionCard>
        </div>
      ) : (
        <SectionCard
          title="Pusat Bantuan & Pintasan Keyboard"
          description="Panduan singkat operasional harian admin."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-1.5">
              <p className="font-semibold text-ink">Pintasan Keyboard</p>
              <p className="text-muted"><kbd className="rounded border px-1.5 py-0.5 text-[11px] text-ink">Ctrl / Cmd + K</kbd> Buka pencarian lintas modul</p>
              <p className="text-muted"><kbd className="rounded border px-1.5 py-0.5 text-[11px] text-ink">?</kbd> Tampilkan daftar pintasan</p>
              <p className="text-muted"><kbd className="rounded border px-1.5 py-0.5 text-[11px] text-ink">Esc</kbd> Tutup modal, drawer, atau popover</p>
            </div>
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-1.5">
              <p className="font-semibold text-ink">Panduan Cepat Alur Kerja</p>
              <p className="text-muted">1. Pantau antrean prioritas pada panel &ldquo;Perlu Tindakan&rdquo; di Dasbor.</p>
              <p className="text-muted">2. Klik nama pengguna untuk membuka drawer profil 5 tab &amp; verifikasi mitra.</p>
              <p className="text-muted">3. Gunakan Peta Kuliner untuk memantau sebaran olahan &amp; berita pangan terkini.</p>
            </div>
          </div>
        </SectionCard>
      )}

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDemoData}
        title="Reset Seluruh Data Contoh?"
        description="Semua perubahan lokal pada peramban ini akan dikembalikan ke data contoh awal."
        confirmLabel="Ya, Reset Data"
        variant="danger"
      />
    </div>
  );
}
