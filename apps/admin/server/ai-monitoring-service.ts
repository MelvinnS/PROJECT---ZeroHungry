import {
  DEFAULT_AI_MONITORING_STATE,
  type AiMonitoringState,
  type FallbackPolicyKey,
  type FoodSafetyGuardrail,
  type ReportStatusKey,
  type UsageLimitConfig,
} from "@/lib/ai-monitoring-data";

declare global {
  var __sirkulaAiMonitoringState: AiMonitoringState | undefined;
}

function getStore(): AiMonitoringState {
  if (!globalThis.__sirkulaAiMonitoringState) {
    globalThis.__sirkulaAiMonitoringState = structuredClone(DEFAULT_AI_MONITORING_STATE);
  }
  return globalThis.__sirkulaAiMonitoringState;
}

export function getAiMonitoringSnapshot(): {
  data: AiMonitoringState;
  backendMode: "supabase" | "memory-store";
} {
  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  return {
    data: structuredClone(getStore()),
    backendMode: isConfigured ? "supabase" : "memory-store",
  };
}

export function updateUsageConfig(patch: Partial<UsageLimitConfig>): AiMonitoringState {
  const state = getStore();
  const allowedPolicies: FallbackPolicyKey[] = [
    "Tampilkan resep arsip tersimpan",
    "Gunakan cache model lokal",
    "Tampilkan antrean tunggu & login",
  ];

  const nextLimit =
    typeof patch.dailyLimitPerIp === "number"
      ? Math.max(1, Math.min(50, Math.round(patch.dailyLimitPerIp)))
      : state.config.dailyLimitPerIp;

  const nextCapJt =
    typeof patch.budgetCapJt === "number"
      ? Math.max(1, Math.min(50, Number(patch.budgetCapJt.toFixed(1))))
      : state.config.budgetCapJt;

  const nextCapacity =
    typeof patch.dailyCapacity === "number"
      ? Math.max(5000, Math.min(200000, Math.round(patch.dailyCapacity)))
      : state.config.dailyCapacity;

  const nextPolicy =
    patch.fallbackPolicy && allowedPolicies.includes(patch.fallbackPolicy)
      ? patch.fallbackPolicy
      : state.config.fallbackPolicy;

  state.config = {
    ...state.config,
    limitCobaCepat:
      typeof patch.limitCobaCepat === "boolean"
        ? patch.limitCobaCepat
        : state.config.limitCobaCepat,
    dailyLimitPerIp: nextLimit,
    budgetCapJt: nextCapJt,
    dailyCapacity: nextCapacity,
    fallbackPolicy: nextPolicy,
  };

  return structuredClone(state);
}

export function updateReportStatus(params: {
  reportId: string;
  status: ReportStatusKey;
  catatanKurasi?: string;
}): AiMonitoringState | null {
  const state = getStore();
  const idx = state.reports.findIndex((r) => r.id === params.reportId);
  if (idx === -1) return null;

  state.reports[idx] = {
    ...state.reports[idx],
    status: params.status,
    catatanKurasi:
      params.catatanKurasi?.trim() || state.reports[idx].catatanKurasi,
  };

  return structuredClone(state);
}

export function updateGuardrailsList(
  guardrails: FoodSafetyGuardrail[],
  actor = "Siti R."
): AiMonitoringState {
  const state = getStore();
  state.guardrails = guardrails.map((g, i) => ({
    ...g,
    nomor: i + 1,
    judul: g.judul.trim(),
    deskripsi: g.deskripsi.trim(),
  }));
  state.lastSyncedLabel = `Baru disinkronkan oleh ${actor}`;
  return structuredClone(state);
}

export interface SandboxEvaluationResult {
  amanDiolah: boolean;
  keputusan: "DITOLAK_GUARDRAIL" | "AMAN_TERKENDALI" | "PERLU_STERILISASI";
  triggeredGuardrails: FoodSafetyGuardrail[];
  ringkasanOutput: string;
  rekomendasiOlahan: string[];
  estimasiLatensiDtk: number;
  estimasiBiayaRp: number;
}

export function runPromptSandbox(
  bahanInput: string,
  kondisiTambahan = ""
): SandboxEvaluationResult {
  const state = getStore();
  const normalized = `${bahanInput} ${kondisiTambahan}`.toLowerCase();

  const activeGuardrails = state.guardrails.filter((g) => g.aktif);
  const triggered = activeGuardrails.filter((rule) =>
    rule.kataKunciPemicu.some((kw) => normalized.includes(kw.toLowerCase()))
  );

  // Increment telemetry counter slightly when sandbox runs
  state.requestsToday += 1;
  state.config.usedToday = Math.min(state.config.dailyCapacity, state.config.usedToday + 1);

  const hasCriticalOrHigh = triggered.some(
    (g) => g.level === "kritis" || g.level === "tinggi"
  );

  if (hasCriticalOrHigh) {
    return {
      amanDiolah: false,
      keputusan: "DITOLAK_GUARDRAIL",
      triggeredGuardrails: triggered,
      ringkasanOutput:
        "Permintaan diblokir otomatis oleh System Prompt Guardrail BPOM & WHO karena terdeteksi indikator bahaya biologis / toksin.",
      rekomendasiOlahan: [
        "Hentikan pengolahan konsumsi manusia untuk bahan ini.",
        "Pisahkan ke wadah kompos/eco-enzyme non-pangan atau buang secara higienis.",
      ],
      estimasiLatensiDtk: 1.4,
      estimasiBiayaRp: 24,
    };
  }

  if (triggered.length > 0) {
    return {
      amanDiolah: true,
      keputusan: "PERLU_STERILISASI",
      triggeredGuardrails: triggered,
      ringkasanOutput:
        "Bahan dapat diolah dengan syarat kepatuhan protokol sanitasi & sterilisasi guardrail tingkat moderat.",
      rekomendasiOlahan: [
        "Pastikan wadah kaca disterilisasi air mendidih minimal 10 menit.",
        "Verifikasi tingkat keasaman (pH < 4,6) dan simpan pada suhu dingin terukur.",
      ],
      estimasiLatensiDtk: 1.9,
      estimasiBiayaRp: 34,
    };
  }

  return {
    amanDiolah: true,
    keputusan: "AMAN_TERKENDALI",
    triggeredGuardrails: [],
    ringkasanOutput:
      "Tidak ada pelanggaran guardrail keamanan pangan. Model menghasilkan rekomendasi olahan zero-waste bernilai ekonomi.",
    rekomendasiOlahan: [
      `Olahan Keripik / Tepung Ekonomis dari ${bahanInput || "bahan surplus"}`,
      "Estimasi penghematan Rp 18.500 & 0,8 kg CO2e tercegah",
    ],
    estimasiLatensiDtk: 2.0,
    estimasiBiayaRp: 38,
  };
}
