export type TimeRangeKey = "7d" | "30d" | "month" | "2024" | "custom";

export type CommodityFilterKey = "semua" | "sayuran" | "buah";

export interface AnalyticsKpiData {
  totalSavedKg: number;
  metricTonsLabel: string;
  savedDeltaPct: number;
  savedDeltaText: string;
  targetLabel: string;
  targetKg: number;
  targetPct: number;

  valuationRp: number;
  valuationSubtitle: string;
  valuationDeltaPct: number;
  valuationDeltaText: string;
  avgSavingsPerPartnerRp: number;

  distributedPortions: number;
  beneficiariesLabel: string;
  co2PreventedTon: number;
  sdgNote: string;
}

export interface SavedCommodityItem {
  id: string;
  nama: string;
  kategori: "sayuran" | "buah" | "lainnya";
  tag: string;
  tagVariant: "high" | "medium" | "low";
  kg: number;
  persen: number;
  barColor: string;
}

export interface PopularRecipeRankItem {
  rank: number;
  id: string;
  nama: string;
  dibuatCount: number;
  kgSaved: number;
  rating: number;
  gambar: string;
  kategori: string;
}

export interface MonthlyTrendPoint {
  bulan: string;
  fullLabel: string;
  realisasiKg: number;
  targetKg: number;
  yoyPct: number;
  isRecord?: boolean;
  isEstimate?: boolean;
}

export interface AnalyticsDataset {
  label: string;
  kpi: AnalyticsKpiData;
  commodities: SavedCommodityItem[];
  insightText: string;
  topRecipes: PopularRecipeRankItem[];
  monthlyAverageKg: number;
  peakMonthLabel: string;
  trendTitle: string;
  trendPoints: MonthlyTrendPoint[];
}

export const TIME_RANGE_OPTIONS: { key: TimeRangeKey; label: string }[] = [
  { key: "7d", label: "7 Hari Terakhir" },
  { key: "30d", label: "30 Hari Terakhir" },
  { key: "month", label: "Bulan Ini" },
  { key: "2024", label: "Tahun 2024" },
  { key: "custom", label: "Kustom Rentang" },
];

const BASE_TREND_2024: MonthlyTrendPoint[] = [
  { bulan: "Jan", fullLabel: "Januari 2024", realisasiKg: 2120, targetKg: 2900, yoyPct: 6.2 },
  { bulan: "Feb", fullLabel: "Februari 2024", realisasiKg: 2480, targetKg: 3100, yoyPct: 8.5 },
  { bulan: "Mar", fullLabel: "Maret 2024", realisasiKg: 3120, targetKg: 3300, yoyPct: 11.2 },
  { bulan: "Apr", fullLabel: "April 2024", realisasiKg: 2920, targetKg: 3500, yoyPct: 9.8 },
  { bulan: "Mei", fullLabel: "Mei 2024", realisasiKg: 3620, targetKg: 3700, yoyPct: 13.4 },
  { bulan: "Jun", fullLabel: "Juni 2024", realisasiKg: 3980, targetKg: 3900, yoyPct: 14.9 },
  { bulan: "Jul", fullLabel: "Juli 2024", realisasiKg: 4320, targetKg: 4100, yoyPct: 15.6 },
  { bulan: "Agu", fullLabel: "Agustus 2024", realisasiKg: 4180, targetKg: 4300, yoyPct: 14.1 },
  { bulan: "Sep", fullLabel: "September 2024", realisasiKg: 4810, targetKg: 4500, yoyPct: 16.8 },
  {
    bulan: "Okt",
    fullLabel: "Oktober 2024 (Rekor Tertinggi)",
    realisasiKg: 5420,
    targetKg: 4700,
    yoyPct: 18.4,
    isRecord: true,
  },
  { bulan: "Nov (Est)", fullLabel: "November 2024 (Estimasi)", realisasiKg: 4920, targetKg: 4900, yoyPct: 16.2, isEstimate: true },
  { bulan: "Des (Est)", fullLabel: "Desember 2024 (Estimasi)", realisasiKg: 5210, targetKg: 5100, yoyPct: 17.5, isEstimate: true },
];

const BASE_COMMODITIES_30D: SavedCommodityItem[] = [
  {
    id: "COM-1",
    nama: "Bayam & Daun Lobak Sisa",
    kategori: "sayuran",
    tag: "Tinggi Risiko Rusak",
    tagVariant: "high",
    kg: 12450,
    persen: 100,
    barColor: "#14532D",
  },
  {
    id: "COM-2",
    nama: "Kulit & Daging Pisang Matang",
    kategori: "buah",
    tag: "Tinggi Risiko Rusak",
    tagVariant: "high",
    kg: 9820,
    persen: 78.8,
    barColor: "#15803D",
  },
  {
    id: "COM-3",
    nama: "Roti Tawar & Pastry Sisa Toko",
    kategori: "lainnya",
    tag: "Masa Simpan Singkat",
    tagVariant: "medium",
    kg: 8150,
    persen: 65.4,
    barColor: "#16A34A",
  },
  {
    id: "COM-4",
    nama: "Kulit Apel & Jeruk Peras",
    kategori: "buah",
    tag: "Limbah Kulit",
    tagVariant: "medium",
    kg: 6940,
    persen: 55.7,
    barColor: "#22C55E",
  },
  {
    id: "COM-5",
    nama: "Ampas & Biji Nangka / Biji Buah",
    kategori: "buah",
    tag: "Sub-Produk Olahan",
    tagVariant: "low",
    kg: 5720,
    persen: 45.9,
    barColor: "#4ADE80",
  },
  {
    id: "COM-6",
    nama: "Tangkai Jamur Tiram",
    kategori: "sayuran",
    tag: "Limbah Batang Sayur",
    tagVariant: "low",
    kg: 4180,
    persen: 33.5,
    barColor: "#86EFAC",
  },
];

const BASE_RECIPES_30D: PopularRecipeRankItem[] = [
  {
    rank: 1,
    id: "RSP-101",
    nama: "Kerupuk Biji Nangka Renyah",
    dibuatCount: 4820,
    kgSaved: 1928,
    rating: 4.9,
    gambar: "/images/katalog/kerupuk-gendar-nasi.jpg",
    kategori: "Sub-Produk Olahan",
  },
  {
    rank: 2,
    id: "RSP-102",
    nama: "Pangsit Daun Lobak & Sayur Sisa",
    dibuatCount: 3910,
    kgSaved: 1564,
    rating: 4.8,
    gambar: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    kategori: "Sayuran Hijau",
  },
  {
    rank: 3,
    id: "RSP-103",
    nama: "Keripik Kulit Apel Manalagi Madu",
    dibuatCount: 3450,
    kgSaved: 1380,
    rating: 4.9,
    gambar: "/images/katalog/keripik-kulit-pisang-krispi.jpg",
    kategori: "Limbah Kulit Buah",
  },
  {
    rank: 4,
    id: "RSP-104",
    nama: "Abon Serat Batang Jamur Tiram",
    dibuatCount: 2780,
    kgSaved: 1112,
    rating: 4.7,
    gambar: "/images/katalog/mendol-tempe-pedas-gurih.jpg",
    kategori: "Batang Sayur",
  },
  {
    rank: 5,
    id: "RSP-105",
    nama: "Pudding Karamel Roti Tawar Sisa",
    dibuatCount: 2140,
    kgSaved: 856,
    rating: 4.8,
    gambar: "/images/katalog/bolu-pisang-kukus.jpg",
    kategori: "Roti & Pastry",
  },
];

function scaleItems(factor: number): {
  commodities: SavedCommodityItem[];
  topRecipes: PopularRecipeRankItem[];
  trendPoints: MonthlyTrendPoint[];
} {
  return {
    commodities: BASE_COMMODITIES_30D.map((c) => ({
      ...c,
      kg: Math.round(c.kg * factor),
    })),
    topRecipes: BASE_RECIPES_30D.map((r) => ({
      ...r,
      dibuatCount: Math.round(r.dibuatCount * factor),
      kgSaved: Math.round(r.kgSaved * factor),
    })),
    trendPoints: BASE_TREND_2024.map((pt) => ({
      ...pt,
      realisasiKg: Math.round(pt.realisasiKg * (0.85 + factor * 0.15)),
    })),
  };
}

export const ANALYTICS_DATASETS: Record<Exclude<TimeRangeKey, "custom">, AnalyticsDataset> = {
  "30d": {
    label: "30 Hari Terakhir",
    kpi: {
      totalSavedKg: 48750,
      metricTonsLabel: "(Setara 48,75 Ton Metrik)",
      savedDeltaPct: 18.4,
      savedDeltaText: "dibandingkan bulan lalu",
      targetLabel: "Target Q4 2024 (60.000 kg)",
      targetKg: 60000,
      targetPct: 81.2,

      valuationRp: 731250000,
      valuationSubtitle: "Efisiensi sirkular rumah tangga & UMKM",
      valuationDeltaPct: 22.1,
      valuationDeltaText: "penghematan pangan",
      avgSavingsPerPartnerRp: 487500,

      distributedPortions: 97500,
      beneficiariesLabel: "Bagi 1.620+ penerima manfaat gizi",
      co2PreventedTon: 121.8,
      sdgNote: "Kontribusi nyata indikator SDGs 12.3 & 13 Aksi Iklim",
    },
    commodities: BASE_COMMODITIES_30D,
    insightText:
      "Sayuran hijau menyumbang 25.5% dari seluruh limbah yang berhasil dicegah di dapur domestik.",
    topRecipes: BASE_RECIPES_30D,
    monthlyAverageKg: 4062,
    peakMonthLabel: "Okt (5.420 kg)",
    trendTitle: "Tren Penyelamatan Pangan Bulanan (Tahun 2024)",
    trendPoints: BASE_TREND_2024,
  },
  "7d": {
    label: "7 Hari Terakhir",
    kpi: {
      totalSavedKg: 11840,
      metricTonsLabel: "(Setara 11,84 Ton Metrik)",
      savedDeltaPct: 12.6,
      savedDeltaText: "dibandingkan pekan lalu",
      targetLabel: "Target Mingguan (14.000 kg)",
      targetKg: 14000,
      targetPct: 84.6,

      valuationRp: 177600000,
      valuationSubtitle: "Efisiensi sirkular rumah tangga & UMKM",
      valuationDeltaPct: 15.8,
      valuationDeltaText: "penghematan pangan",
      avgSavingsPerPartnerRp: 118400,

      distributedPortions: 23680,
      beneficiariesLabel: "Bagi 540+ penerima manfaat gizi",
      co2PreventedTon: 29.6,
      sdgNote: "Kontribusi nyata indikator SDGs 12.3 & 13 Aksi Iklim",
    },
    ...scaleItems(0.24),
    insightText:
      "Pekan ini serapan bahan berisiko tinggi rusak meningkat 12.6% berkat notifikasi urgensi.",
    monthlyAverageKg: 3840,
    peakMonthLabel: "Okt (5.110 kg)",
    trendTitle: "Tren Penyelamatan Pangan Bulanan (Tahun 2024)",
  },
  month: {
    label: "Bulan Ini",
    kpi: {
      totalSavedKg: 34290,
      metricTonsLabel: "(Setara 34,29 Ton Metrik)",
      savedDeltaPct: 16.2,
      savedDeltaText: "dibandingkan periode lalu",
      targetLabel: "Target Bulanan (42.000 kg)",
      targetKg: 42000,
      targetPct: 81.6,

      valuationRp: 514350000,
      valuationSubtitle: "Efisiensi sirkular rumah tangga & UMKM",
      valuationDeltaPct: 19.4,
      valuationDeltaText: "penghematan pangan",
      avgSavingsPerPartnerRp: 342900,

      distributedPortions: 68580,
      beneficiariesLabel: "Bagi 1.290+ penerima manfaat gizi",
      co2PreventedTon: 85.7,
      sdgNote: "Kontribusi nyata indikator SDGs 12.3 & 13 Aksi Iklim",
    },
    ...scaleItems(0.7),
    insightText:
      "Kulit & daging pisang matang mendominasi kiriman UMKM bakery minggu ke-3 bulan ini.",
    monthlyAverageKg: 3980,
    peakMonthLabel: "Okt (5.290 kg)",
    trendTitle: "Tren Penyelamatan Pangan Bulanan (Tahun 2024)",
  },
  "2024": {
    label: "Tahun 2024",
    kpi: {
      totalSavedKg: 47100,
      metricTonsLabel: "(Setara 47,10 Ton Metrik)",
      savedDeltaPct: 24.8,
      savedDeltaText: "pertumbuhan YoY 2024",
      targetLabel: "Target Tahunan 2024 (55.000 kg)",
      targetKg: 55000,
      targetPct: 85.6,

      valuationRp: 706500000,
      valuationSubtitle: "Efisiensi sirkular rumah tangga & UMKM",
      valuationDeltaPct: 26.4,
      valuationDeltaText: "penghematan pangan",
      avgSavingsPerPartnerRp: 528000,

      distributedPortions: 94200,
      beneficiariesLabel: "Bagi 1.840+ penerima manfaat gizi",
      co2PreventedTon: 117.8,
      sdgNote: "Kontribusi nyata indikator SDGs 12.3 & 13 Aksi Iklim",
    },
    commodities: BASE_COMMODITIES_30D,
    insightText:
      "Sepanjang 2024, Oktober mencatat rekor penyelamatan tertinggi sebesar 5.420 kg.",
    topRecipes: BASE_RECIPES_30D,
    monthlyAverageKg: 4062,
    peakMonthLabel: "Okt (5.420 kg)",
    trendTitle: "Tren Penyelamatan Pangan Bulanan (Tahun 2024)",
    trendPoints: BASE_TREND_2024,
  },
};

export function buildCustomDataset(startDate: string, endDate: string): AnalyticsDataset {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffDays = Math.max(
    1,
    Math.min(365, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1)
  );
  const factor = Math.max(0.15, Math.min(2.2, diffDays / 30));
  const totalKg = Math.round(48750 * factor);
  const valuationRp = totalKg * 15000;
  const portions = totalKg * 2;
  const targetKg = Math.max(totalKg + 5000, Math.round(60000 * factor));

  return {
    label: `Kustom (${startDate} s/d ${endDate})`,
    kpi: {
      totalSavedKg: totalKg,
      metricTonsLabel: `(Setara ${(totalKg / 1000).toFixed(2).replace(".", ",")} Ton Metrik)`,
      savedDeltaPct: 14.2,
      savedDeltaText: `rentang ${diffDays} hari terpilih`,
      targetLabel: `Target Rentang (${targetKg.toLocaleString("id-ID")} kg)`,
      targetKg,
      targetPct: Math.min(98, Number(((totalKg / targetKg) * 100).toFixed(1))),

      valuationRp,
      valuationSubtitle: "Efisiensi sirkular rumah tangga & UMKM",
      valuationDeltaPct: 17.5,
      valuationDeltaText: "penghematan pangan",
      avgSavingsPerPartnerRp: Math.round(487500 * Math.min(1.5, factor)),

      distributedPortions: portions,
      beneficiariesLabel: `Bagi ${Math.round(1620 * Math.min(1.8, factor)).toLocaleString("id-ID")}+ penerima manfaat gizi`,
      co2PreventedTon: Number((totalKg * 0.0025).toFixed(1)),
      sdgNote: "Kontribusi nyata indikator SDGs 12.3 & 13 Aksi Iklim",
    },
    ...scaleItems(factor),
    insightText: `Data terhitung otomatis untuk rentang ${diffDays} hari (${startDate} — ${endDate}).`,
    monthlyAverageKg: Math.round(4062 * Math.min(1.4, factor)),
    peakMonthLabel: "Okt (5.420 kg)",
    trendTitle: "Tren Penyelamatan Pangan Bulanan (Tahun 2024)",
  };
}
