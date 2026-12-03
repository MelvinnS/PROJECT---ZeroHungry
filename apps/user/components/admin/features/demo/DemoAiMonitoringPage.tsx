"use client";

import React, { useState } from "react";
import { Cpu } from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { MetricCard, SectionCard, SemanticBadge } from "@/components/admin/ui/AdminSystem";

export function DemoAiMonitoringPage() {
  const [rules, setRules] = useState([
    { id: "g1", name: "Blokir rekomendasi bahan berjamur / busuk", active: true },
    { id: "g2", name: "Wajibkan catatan suhu masak aman daging & unggas", active: true },
    { id: "g3", name: "Tandai alergen utama (kacang, susu, kerang)", active: true },
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Monitoring AI & Guardrails"
        sdgBadge="Keamanan AI • Data contoh"
        title="Monitoring AI & Aturan Keamanan"
        description="Pantau kepatuhan guardrail keamanan pangan pada saran resep berbasis AI (Mode demo)."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricCard
          label="Kepatuhan Guardrail"
          value="99,4%"
          trend="+0,3%"
          periodLabel="vs 30 hari lalu"
          tooltip="Persentase respons AI yang lolos pemeriksaan keamanan pangan (Data contoh)."
        />
        <MetricCard
          label="Saran Diblokir"
          value="14"
          unit="kasus"
          tone="warning"
          periodLabel="30 hari terakhir"
          tooltip="Jumlah saran otomatis yang dicegah karena berisiko terhadap keamanan pangan."
        />
        <MetricCard
          label="Aturan Aktif"
          value={`${rules.filter((r) => r.active).length}/${rules.length}`}
          tone="info"
          tooltip="Jumlah aturan guardrail keamanan pangan yang sedang aktif."
        />
      </div>
      <SectionCard title="Daftar Guardrail Keamanan Pangan AI">
        <div className="space-y-2 text-[12.5px]">
          {rules.map((r) => (
            <label
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 cursor-pointer"
            >
              <span className="flex items-center gap-2 font-medium text-ink">
                <Cpu className="h-4 w-4 text-[#1E6B43]" />
                {r.name}
              </span>
              <div className="flex items-center gap-2">
                <SemanticBadge tone={r.active ? "success" : "neutral"}>
                  {r.active ? "Aktif" : "Nonaktif"}
                </SemanticBadge>
                <input
                  type="checkbox"
                  checked={r.active}
                  onChange={() =>
                    setRules((prev) =>
                      prev.map((x) =>
                        x.id === r.id ? { ...x, active: !x.active } : x
                      )
                    )
                  }
                  className="h-4 w-4 accent-[#1E6B43]"
                />
              </div>
            </label>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
