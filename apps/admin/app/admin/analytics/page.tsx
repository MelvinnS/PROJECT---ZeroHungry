"use client";

import React, { useMemo, useState } from "react";
import { Calendar, Download, Printer } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { MetricCard, SectionCard, SemanticBadge } from "@/components/ui/AdminSystem";
import { WilayahPicker } from "@/components/ui/WilayahPicker";
import { UserGrowthChart } from "@/components/features/dashboard/UserGrowthChart";
import { useAdminStore, type GlobalPeriod } from "@/lib/admin-store";
import { PERIOD_CONFIGS } from "@/lib/period-metrics";
import { formatDecimalID, formatNumberID, formatRupiah } from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";

const REGIONAL_IMPACT_SEED = [
  { provinceCode: "35", province: "Jawa Timur", savedKg: 14820, rupiah: 370500000, portions: 47424, co2Kg: 37050 },
  { provinceCode: "32", province: "Jawa Barat", savedKg: 11450, rupiah: 286250000, portions: 36640, co2Kg: 28625 },
  { provinceCode: "31", province: "DKI Jakarta", savedKg: 9840, rupiah: 246000000, portions: 31488, co2Kg: 24600 },
  { provinceCode: "33", province: "Jawa Tengah", savedKg: 6420, rupiah: 160500000, portions: 20544, co2Kg: 16050 },
  { provinceCode: "51", province: "Bali", savedKg: 3180, rupiah: 79500000, portions: 10176, co2Kg: 7950 },
  { provinceCode: "73", province: "Sulawesi Selatan", savedKg: 2520, rupiah: 63000000, portions: 8064, co2Kg: 6300 },
];

export default function AdminAnalyticsPage() {
  const { globalPeriod, setGlobalPeriod, addAuditLog } = useAdminStore();
  const { showToast } = useToast();

  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [scheduleFreq, setScheduleFreq] = useState<"mingguan" | "bulanan">("mingguan");
  const [scheduleEmail, setScheduleEmail] = useState("laporan@zerohungry.id");

  const periodCfg = PERIOD_CONFIGS[globalPeriod] ?? PERIOD_CONFIGS["30d"];

  const filteredRegions = useMemo(() => {
    const base =
      selectedProvinces.length === 0
        ? REGIONAL_IMPACT_SEED
        : REGIONAL_IMPACT_SEED.filter((r) =>
            selectedProvinces.includes(r.provinceCode)
          );
    return base.map((r) => ({
      ...r,
      savedKg: Math.round(r.savedKg * periodCfg.multiplier),
      rupiah: Math.round(r.rupiah * periodCfg.multiplier),
      portions: Math.round(r.portions * periodCfg.multiplier),
      co2Kg: Math.round(r.co2Kg * periodCfg.multiplier),
    }));
  }, [selectedProvinces, periodCfg.multiplier]);

  const totals = useMemo(() => {
    return filteredRegions.reduce(
      (acc, r) => ({
        kg: acc.kg + r.savedKg,
        rupiah: acc.rupiah + r.rupiah,
        portions: acc.portions + r.portions,
        co2: acc.co2 + r.co2Kg,
      }),
      { kg: 0, rupiah: 0, portions: 0, co2: 0 }
    );
  }, [filteredRegions]);

  const handleExportCsv = () => {
    const header = ["Provinsi", "Pangan Diselamatkan (kg)", "Nilai Dihemat (Rp)", "Porsi Tersaji", "CO2e Tercegah (kg)"];
    const rows = filteredRegions.map((r) => [
      r.province,
      String(r.savedKg),
      String(r.rupiah),
      String(r.portions),
      String(r.co2Kg),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-dampak-${globalPeriod}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addAuditLog("Mengekspor laporan analitik CSV", periodCfg.label, "system");
    showToast({ message: "Laporan analitik (CSV) berhasil diunduh.", tone: "success" });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Laporan & Analitik Dampak"
        sdgBadge="SDG 12.3 • Data contoh"
        title="Laporan & Analitik Dampak Nasional"
        description="Analisis akumulasi penyelamatan pangan, penghematan ekonomi rumah tangga, porsi tersaji, dan reduksi emisi CO₂e."
        rightSlot={
          <>
            <GlassButton
              variant="outline"
              onClick={() => window.print()}
              className="h-[34px] px-3 text-[12.5px]"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / PDF
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={handleExportCsv}
              className="h-[34px] px-3.5 text-[12.5px]"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </GlassButton>
          </>
        }
      />

      {/* Filter Periode & Wilayah */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted mr-1">
            <Calendar className="h-3.5 w-3.5 text-[#1E6B43]" />
            Periode:
          </span>
          {(
            [
              { id: "7d", label: "7 Hari" },
              { id: "30d", label: "30 Hari" },
              { id: "quarter", label: "Kuartal Ini" },
            ] as { id: GlobalPeriod; label: string }[]
          ).map((p) => (
            <GlassButton
              key={p.id}
              variant={globalPeriod === p.id ? "primary" : "ghost"}
              onClick={() => setGlobalPeriod(p.id)}
              className="h-[28px] px-3 text-[11.5px]"
            >
              {p.label}
            </GlassButton>
          ))}
        </div>
        <WilayahPicker
          mode="multi"
          selectedProvinceCodes={selectedProvinces}
          onChangeProvinces={setSelectedProvinces}
          placeholder="Filter Provinsi (Semua Wilayah)"
        />
      </div>

      {/* 4 Kartu Dampak Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Pangan Diselamatkan"
          value={formatNumberID(totals.kg)}
          unit="kg"
          trend="+16,4%"
          periodLabel={periodCfg.compareLabel}
          tooltip="Total bobot komoditas pangan surplus yang berhasil diolah/disalurkan (Data contoh)."
        />
        <MetricCard
          label="Nilai Ekonomi Dihemat"
          value={
            totals.rupiah >= 1_000_000_000
              ? `Rp ${formatDecimalID(totals.rupiah / 1_000_000_000, 2)} M`
              : `Rp ${formatDecimalID(totals.rupiah / 1_000_000, 1)} Jt`
          }
          trend="+14,8%"
          periodLabel={periodCfg.compareLabel}
          tooltip={`Estimasi nilai ekonomi pangan terselamatkan (${formatRupiah(totals.rupiah)}) berdasarkan harga rata-rata pasar (Data contoh).`}
        />
        <MetricCard
          label="Porsi Tersaji"
          value={formatNumberID(totals.portions)}
          unit="porsi"
          trend="+19,2%"
          periodLabel={periodCfg.compareLabel}
          tooltip="Konversi rata-rata 3,2 porsi siap saji per kg pangan terselamatkan (Data contoh)."
          tone="info"
        />
        <MetricCard
          label="Emisi CO₂e Tercegah"
          value={formatDecimalID(totals.co2 / 1000, 1)}
          unit="Ton CO₂e"
          trend="+15,1%"
          periodLabel={periodCfg.compareLabel}
          tooltip="Estimasi pengurangan emisi gas rumah kaca dari pencegahan limbah pangan (Data contoh)."
        />
      </div>

      <UserGrowthChart />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <SectionCard
          className="lg:col-span-2"
          title="Rincian Dampak per Provinsi"
          description={`Periode: ${periodCfg.label} • Data contoh`}
          rightSlot={<SemanticBadge tone="info">Data contoh</SemanticBadge>}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-[11px] text-muted">
                  <th className="py-2 px-3">Provinsi</th>
                  <th className="py-2 px-3 text-right">Diselamatkan</th>
                  <th className="py-2 px-3 text-right">Nilai Dihemat</th>
                  <th className="py-2 px-3 text-right">Porsi</th>
                  <th className="py-2 px-3 text-right">CO₂e Tercegah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredRegions.map((r) => (
                  <tr key={r.provinceCode} className="hover:bg-[var(--bg-soft)]/60">
                    <td className="py-2 px-3 font-semibold text-ink">{r.province}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatNumberID(r.savedKg)} kg</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatRupiah(r.rupiah)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatNumberID(r.portions)}</td>
                    <td className="py-2 px-3 text-right font-semibold text-[#1E6B43] tabular-nums">
                      {formatNumberID(r.co2Kg)} kg
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Jadwal Laporan Otomatis"
          description="Simulasi pengiriman rekap berkala (Mode demo)"
        >
          <div className="space-y-2.5 text-[12px]">
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-ink">
                Frekuensi Pengiriman
              </label>
              <select
                value={scheduleFreq}
                onChange={(e) => setScheduleFreq(e.target.value as "mingguan" | "bulanan")}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
              >
                <option value="mingguan">Setiap Senin (08:00 WIB)</option>
                <option value="bulanan">Setiap Tanggal 1 (08:00 WIB)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-ink">
                Email Penerima
              </label>
              <input
                type="email"
                value={scheduleEmail}
                onChange={(e) => setScheduleEmail(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
              />
            </div>
            <GlassButton
              variant="primary"
              onClick={() => {
                addAuditLog(
                  "Menyimpan jadwal laporan analitik",
                  `${scheduleFreq} ke ${scheduleEmail}`,
                  "system"
                );
                showToast({
                  message: `Jadwal laporan ${scheduleFreq} disimpan (Simulasi Mode Demo).`,
                  tone: "success",
                });
              }}
              className="h-[34px] w-full text-[12px]"
            >
              Simpan Jadwal (Mode Demo)
            </GlassButton>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
