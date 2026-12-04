"use client";

import React, { useState } from "react";
import { Bell, Send } from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { FormField, SectionCard, SemanticBadge } from "@/components/admin/ui/AdminSystem";
import { useAdminStore } from "@/lib/admin/admin-store";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface BroadcastHistory {
  id: string;
  title: string;
  segment: string;
  sentAt: string;
  recipients: number;
}

export function DemoNotificationsPage() {
  const { addAuditLog } = useAdminStore();
  const { showToast } = useToast();

  const [title, setTitle] = useState("Pekan Penyelamatan Pangan Nusantara");
  const [segment, setSegment] = useState("Semua Relawan & Mitra");
  const [body, setBody] = useState(
    "Halo Sahabat Pangan! Unggah kreasi olahan surplus minggu ini dan bantu selamatkan lebih banyak bahan pangan bersama Sirkula."
  );
  const [history, setHistory] = useState<BroadcastHistory[]>([
    {
      id: "BC-001",
      title: "Pembaruan SOP Penyimpanan Sayuran Hijau",
      segment: "Mitra Usaha Terverifikasi",
      sentAt: "29 Nov 2026, 09:00 WIB",
      recipients: 214,
    },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || body.trim().length < 10) {
      showToast({ message: "Lengkapi judul dan isi siaran.", tone: "warning" });
      return;
    }
    const created: BroadcastHistory = {
      id: `BC-${String(history.length + 1).padStart(3, "0")}`,
      title: title.trim(),
      segment,
      sentAt: "Baru saja (Simulasi)",
      recipients: segment.includes("Semua") ? 1248 : 214,
    };
    setHistory((prev) => [created, ...prev]);
    addAuditLog("Mengirim siaran notifikasi (Simulasi)", created.title, "system");
    showToast({
      message: `Siaran "${created.title}" dikirim ke ${created.recipients} akun (Mode demo).`,
      tone: "success",
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Notifikasi & Siaran"
        sdgBadge="Komposer Pesan • Mode Demo"
        title="Notifikasi & Templat Siaran"
        description="Susun pesan siaran berbasis segmen pengguna, pratinjau tampilan, dan pantau riwayat pengiriman."
      />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
        <SectionCard className="lg:col-span-3" title="Komposer Siaran (Simulasi)">
          <form onSubmit={handleSend} className="space-y-3">
            <FormField label="Segmen Penerima">
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12.5px] text-ink"
              >
                <option value="Semua Relawan & Mitra">Semua Relawan &amp; Mitra (1.248 akun)</option>
                <option value="Mitra Usaha Terverifikasi">Mitra Usaha Terverifikasi (214 akun)</option>
                <option value="Kurator & Editor">Kurator &amp; Editor (38 akun)</option>
              </select>
            </FormField>
            <FormField label="Judul Notifikasi" required>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
              />
            </FormField>
            <FormField label="Isi Pesan" required>
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-[12.5px] text-ink"
              />
            </FormField>
            <GlassButton type="submit" variant="primary" className="h-[34px] px-4 text-[12.5px]">
              <Send className="h-3.5 w-3.5" />
              Kirim Siaran (Mode Demo)
            </GlassButton>
          </form>
        </SectionCard>

        <div className="lg:col-span-2 space-y-4">
          <SectionCard title="Pratinjau Notifikasi">
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1E6B43]">
                <Bell className="h-3.5 w-3.5" />
                Sirkula &bull; Sekarang
              </div>
              <p className="text-[13px] font-bold text-ink">{title || "Judul pesan"}</p>
              <p className="text-[12px] text-[var(--text-2)]">{body || "Isi pesan notifikasi..."}</p>
            </div>
          </SectionCard>

          <SectionCard title="Riwayat Pengiriman">
            <ul className="space-y-2 text-[12px]">
              {history.map((h) => (
                <li
                  key={h.id}
                  className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink truncate">{h.title}</span>
                    <SemanticBadge tone="success">{h.recipients} akun</SemanticBadge>
                  </div>
                  <p className="text-[11px] text-muted">{h.segment} &bull; {h.sentAt}</p>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
