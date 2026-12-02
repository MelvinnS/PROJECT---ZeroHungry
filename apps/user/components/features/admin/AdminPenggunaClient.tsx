"use client";

import React, { useState, useMemo } from "react";
import { Search, Users, AlertCircle } from "lucide-react";
export interface AdminPenggunaItem {
  id: string;
  nama: string;
  role: string;
  tipe_usaha: string | null;
  nama_usaha: string | null;
  created_at: string;
  jumlah_analisis: number;
}

interface AdminPenggunaClientProps {
  items: AdminPenggunaItem[];
  loadError?: string | null;
}

type RoleFilter = "semua" | "rumah_tangga" | "usaha" | "admin";

function formatTanggalDaftar(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

function getRoleLabel(role: string): string {
  if (role === "usaha") return "Usaha";
  if (role === "admin") return "Admin";
  return "Rumah Tangga";
}

export const AdminPenggunaClient: React.FC<AdminPenggunaClientProps> = ({
  items,
  loadError = null,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("semua");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (roleFilter !== "semua" && item.role !== roleFilter) {
        return false;
      }
      if (q) {
        const nama = item.nama.toLowerCase();
        const usaha = (item.nama_usaha || "").toLowerCase();
        return nama.includes(q) || usaha.includes(q);
      }
      return true;
    });
  }, [items, searchQuery, roleFilter]);

  const chips: { key: RoleFilter; label: string }[] = [
    { key: "semua", label: "Semua" },
    { key: "rumah_tangga", label: "Rumah Tangga" },
    { key: "usaha", label: "Usaha" },
    { key: "admin", label: "Admin" },
  ];

  return (
    <div className="flex flex-col gap-6 pb-16 w-full max-w-6xl mx-auto animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] tracking-tight">
          Daftar Pengguna
        </h1>
        <p className="text-sm text-muted mt-1">
          Data akun terdaftar dan jumlah analisis tersimpan (baca saja).
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#111111] bg-white px-5 py-4 text-[#111111] flex items-center gap-3 text-sm font-semibold"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Filter & Pencarian */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter role pengguna"
        >
          {chips.map((c) => {
            const active = roleFilter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setRoleFilter(c.key)}
                className={`min-h-[44px] px-4 py-2 rounded-full text-sm font-bold border transition-all ${
                  active
                    ? "bg-[#133E2B] text-white border-[#133E2B]"
                    : "bg-white text-[#111111] border-black/15 hover:border-[#133E2B]"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau nama usaha…"
            aria-label="Cari nama atau nama usaha"
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-full bg-white border border-black/15 text-base sm:text-sm text-[#111111] placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-[#133E2B]/25"
          />
        </div>
      </div>

      {/* Kosong */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-[28px] border border-black/[0.06] p-10 text-center shadow-sm">
          <Users className="w-8 h-8 text-[#133E2B] mx-auto mb-3" />
          <p className="font-bold text-base text-[#111111]">
            Belum ada pengguna yang cocok.
          </p>
        </div>
      ) : (
        <>
          {/* Tabel Desktop */}
          <div className="hidden md:block bg-white rounded-[24px] border border-black/[0.08] shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08] bg-surface text-xs font-extrabold uppercase tracking-wider text-muted">
                  <th className="py-3.5 px-5">Nama</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Tipe Usaha</th>
                  <th className="py-3.5 px-4">Nama Usaha</th>
                  <th className="py-3.5 px-4">Tanggal Daftar</th>
                  <th className="py-3.5 px-5 text-right">Analisis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface/60">
                    <td className="py-3.5 px-5 font-bold text-[#111111]">
                      {item.nama}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                          item.role === "admin"
                            ? "bg-[#111111] text-white"
                            : item.role === "usaha"
                            ? "bg-[#133E2B] text-white"
                            : "bg-[#E8F5EC] text-[#133E2B]"
                        }`}
                      >
                        {getRoleLabel(item.role)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted">
                      {item.tipe_usaha || "-"}
                    </td>
                    <td className="py-3.5 px-4 text-[#111111]">
                      {item.nama_usaha || "-"}
                    </td>
                    <td className="py-3.5 px-4 text-muted">
                      {formatTanggalDaftar(item.created_at)}
                    </td>
                    <td className="py-3.5 px-5 text-right font-extrabold text-[#133E2B] tabular-nums">
                      {item.jumlah_analisis}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu Bertumpuk Mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-[22px] border border-black/[0.08] p-4 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-base text-[#111111] truncate">
                    {item.nama}
                  </span>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                      item.role === "admin"
                        ? "bg-[#111111] text-white"
                        : item.role === "usaha"
                        ? "bg-[#133E2B] text-white"
                        : "bg-[#E8F5EC] text-[#133E2B]"
                    }`}
                  >
                    {getRoleLabel(item.role)}
                  </span>
                </div>
                {(item.tipe_usaha || item.nama_usaha) && (
                  <p className="text-xs text-muted">
                    {[item.tipe_usaha, item.nama_usaha]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] text-xs">
                  <span className="text-muted">
                    Daftar: {formatTanggalDaftar(item.created_at)}
                  </span>
                  <span className="font-extrabold text-[#133E2B]">
                    {item.jumlah_analisis} analisis
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
