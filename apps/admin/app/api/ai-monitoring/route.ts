import { NextResponse } from "next/server";
import {
  getAiMonitoringSnapshot,
  runPromptSandbox,
  updateGuardrailsList,
  updateReportStatus,
  updateUsageConfig,
} from "@/server/ai-monitoring-service";
import type {
  FoodSafetyGuardrail,
  ReportStatusKey,
  UsageLimitConfig,
} from "@/lib/ai-monitoring-data";

export async function GET() {
  const snapshot = getAiMonitoringSnapshot();
  return NextResponse.json(snapshot, { status: 200 });
}

type PatchPayload =
  | { action: "update_config"; config: Partial<UsageLimitConfig> }
  | {
      action: "update_report";
      reportId: string;
      status: ReportStatusKey;
      catatanKurasi?: string;
    }
  | { action: "update_guardrails"; guardrails: FoodSafetyGuardrail[] }
  | { action: "sandbox_test"; bahan: string; kondisi?: string };

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PatchPayload;

    if (!body || typeof body !== "object" || !("action" in body)) {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    switch (body.action) {
      case "update_config": {
        const data = updateUsageConfig(body.config);
        return NextResponse.json({ data }, { status: 200 });
      }
      case "update_report": {
        const data = updateReportStatus({
          reportId: body.reportId,
          status: body.status,
          catatanKurasi: body.catatanKurasi,
        });
        if (!data) {
          return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
        }
        return NextResponse.json({ data }, { status: 200 });
      }
      case "update_guardrails": {
        if (!Array.isArray(body.guardrails)) {
          return NextResponse.json({ error: "Daftar guardrail tidak valid." }, { status: 400 });
        }
        const data = updateGuardrailsList(body.guardrails);
        return NextResponse.json({ data }, { status: 200 });
      }
      case "sandbox_test": {
        const bahan = body.bahan?.trim() ?? "";
        if (!bahan) {
          return NextResponse.json({ error: "Nama bahan wajib diisi." }, { status: 400 });
        }
        const result = runPromptSandbox(bahan, body.kondisi ?? "");
        const snapshot = getAiMonitoringSnapshot();
        return NextResponse.json({ result, data: snapshot.data }, { status: 200 });
      }
      default:
        return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Gagal memproses permintaan." }, { status: 400 });
  }
}
