import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldAlert,
  Users,
  BarChart2,
  Scale,
  Wallet,
  ClipboardCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { getCurrentUserProfile } from "@/server/services/auth";
import { createClient } from "@/server/supabase/server";
import { getAdminRingkasan } from "@/server/services/admin";
import { formatRupiah } from "@/lib/kalkulator";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ringkasan Admin | Dari Sisa Jadi Nilai",
  description: "Ringkasan statistik platform penyelamatan pangan.",
};

export default async function AdminRingkasanPage() {
  const user = await getCurrentUserProfile();
  if (!user) {
    redirect("/masuk?next=/dashboard/admin");
  }

  if (user.role !== "admin") {
    return (
      <div className="w-full max-w-2xl mx-auto py-8 animate-fade-in">
        <div className="bg-white rounded-[28px] border border-black/[0.08] p-8 sm:p-10 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#111111] text-white flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-[#111111] mb-2">
            Halaman ini khusus Admin.
          </h1>
          <p className="text-sm text-muted">
            Kamu tidak memiliki izin untuk mengakses halaman ringkasan admin.
          </p>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const [ringkasanRes, pendingRes] = await Promise.all([
    getAdminRingkasan(),
    supabase.rpc("admin_resep_daftar", { p_status: "menunggu" }),
  ]);

  const data = ringkasanRes.data;
  const menungguCount = Array.isArray(pendingRes.data)
    ? pendingRes.data.length
    : 0;

  const mingguan = data?.mingguan ?? [];
  const maxMingguan = Math.max(
    1,
    ...mingguan.map((item) => item.jumlah || 0)
  );
  const hasMingguanData = mingguan.some((item) => item.jumlah > 0);

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-6xl mx-auto animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
          Ringkasan Admin
        </h1>
        <p className="text-sm text-muted mt-1">
          Pantau statistik pengguna, analisis pangan, dan antrean moderasi resep.
        </p>
      </div>

      {ringkasanRes.error && (
        <div
          role="alert"
          className="rounded-2xl border border-[#111111] bg-white px-5 py-4 text-[#111111] flex items-center gap-3 text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{ringkasanRes.error}</span>
        </div>
      )}

      {/* Kartu Statistik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Pengguna */}
        <div className="bg-white rounded-[24px] border border-black/[0.08] p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Total Pengguna
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#111111] tabular-nums">
            {(data?.total_pengguna ?? 0).toLocaleString("id-ID")}
          </div>
          <p className="text-xs text-muted">
            Rumah tangga {data?.rumah_tangga ?? 0} &middot; Usaha{" "}
            {data?.usaha ?? 0} &middot; Admin {data?.admin ?? 0}
          </p>
        </div>

        {/* Total Analisis */}
        <div className="bg-white rounded-[24px] border border-black/[0.08] p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Total Analisis
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <BarChart2 className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#111111] tabular-nums">
            {(data?.total_analisis ?? 0).toLocaleString("id-ID")}
          </div>
          <p className="text-xs text-muted">Riwayat analisis tersimpan</p>
        </div>

        {/* Total Kg */}
        <div className="bg-white rounded-[24px] border border-black/[0.08] p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Pangan Diselamatkan
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#133E2B] tabular-nums">
            {(data?.total_kg ?? 0).toLocaleString("id-ID", {
              maximumFractionDigits: 1,
            })}{" "}
            kg
          </div>
          <p className="text-xs text-muted">Akumulasi bahan pangan</p>
        </div>

        {/* Total Rupiah */}
        <div className="bg-white rounded-[24px] border border-black/[0.08] p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Estimasi Nilai Hemat
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#133E2B] tabular-nums truncate">
            {formatRupiah(data?.total_rupiah ?? 0)}
          </div>
          <p className="text-xs text-muted">Potensi nilai ekonomi</p>
        </div>
      </div>

      {/* Kartu Tautan Moderasi Resep */}
      <Link
        href="/dashboard/admin/resep"
        className="bg-white rounded-[24px] border border-[#133E2B] p-5 sm:p-6 shadow-sm hover:bg-[#E8F5EC]/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#133E2B] text-white flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#111111]">
              Moderasi Resep
            </h2>
            <p className="text-xs sm:text-sm text-muted mt-0.5">
              {menungguCount} resep menunggu peninjauan admin
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#133E2B] text-white text-xs sm:text-sm font-bold self-start sm:self-auto shrink-0">
          <span>Buka Antrean</span>
          <ArrowRight className="w-4 h-4" />
        </span>
      </Link>

      {/* Grafik Batang Analisis per Minggu */}
      <div className="bg-white rounded-[28px] border border-black/[0.08] p-6 sm:p-7 shadow-sm">
        <h2 className="text-base sm:text-lg font-extrabold text-[#111111] mb-1">
          Analisis per Minggu
        </h2>
        <p className="text-xs text-muted mb-6">
          Jumlah analisis bahan yang dicatat pengguna per minggu
        </p>

        {!hasMingguanData ? (
          <div className="py-10 text-center text-sm text-muted font-medium">
            Belum ada data.
          </div>
        ) : (
          <div className="flex items-end justify-between gap-2 sm:gap-4 h-48 pt-4 border-b border-black/[0.08]">
            {mingguan.map((item, idx) => {
              const heightPct = Math.max(
                4,
                Math.round((item.jumlah / maxMingguan) * 100)
              );
              return (
                <div
                  key={`${item.label}-${idx}`}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0"
                >
                  <span className="text-xs font-bold text-[#133E2B] tabular-nums">
                    {item.jumlah}
                  </span>
                  <div
                    className="w-full max-w-[44px] rounded-t-xl bg-[#133E2B] transition-all"
                    style={{ height: `${heightPct}%` }}
                    aria-label={`${item.label}: ${item.jumlah} analisis`}
                  />
                  <span className="text-[11px] font-semibold text-muted truncate max-w-full pb-1">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
