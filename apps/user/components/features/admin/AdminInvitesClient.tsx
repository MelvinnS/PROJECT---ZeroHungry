"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  Check,
  Clock,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type {
  AdminInviteRecord,
  AdminInviteStatus,
} from "@/lib/admin/invite-code";

const STATUS_BADGE: Record<
  AdminInviteStatus,
  { label: string; className: string }
> = {
  aktif: {
    label: "Aktif",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  terpakai: {
    label: "Terpakai",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  kedaluwarsa: {
    label: "Kedaluwarsa",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  dicabut: {
    label: "Dicabut",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

function formatTanggal(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export const AdminInvitesClient: React.FC = () => {
  const [invites, setInvites] = useState<AdminInviteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [expiresHours, setExpiresHours] = useState<number>(24);
  const [catatan, setCatatan] = useState<string>("");

  // Kode asli hanya ditampilkan SEKALI setelah dibuat
  const [freshCode, setFreshCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchInvites = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/invites", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setError(json?.error || "Gagal memuat daftar undangan admin.");
        setInvites([]);
      } else {
        setError(null);
        setInvites(Array.isArray(json.data) ? json.data : []);
      }
    } catch {
      setError("Gangguan jaringan saat memuat daftar undangan.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInvites = useCallback(async () => {
    setLoading(true);
    setError(null);
    await fetchInvites();
  }, [fetchInvites]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/invites", {
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json?.ok) {
          setError(json?.error || "Gagal memuat daftar undangan admin.");
          setInvites([]);
        } else {
          setInvites(Array.isArray(json.data) ? json.data : []);
        }
      })
      .catch(() => {
        if (active) setError("Gangguan jaringan saat memuat daftar undangan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setError(null);
    setFreshCode(null);
    setCopiedCode(false);
    setCopiedLink(false);

    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          role_target: "admin",
          expires_hours: expiresHours,
          catatan: catatan.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok || !json?.data?.code) {
        setError(json?.error || "Gagal membuat kode undangan baru.");
      } else {
        setFreshCode(String(json.data.code));
        setCatatan("");
        await loadInvites();
      }
    } catch {
      setError("Gangguan jaringan saat membuat kode undangan.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (revokingId) return;
    setRevokingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/invites/${encodeURIComponent(id)}/revoke`, {
        method: "POST",
        credentials: "same-origin",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setError(json?.error || "Gagal mencabut kode undangan.");
      } else {
        await loadInvites();
      }
    } catch {
      setError("Gangguan jaringan saat mencabut kode undangan.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleCopyCode = async () => {
    if (!freshCode) return;
    try {
      await navigator.clipboard.writeText(freshCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // fallback abaikan
    }
  };

  const handleCopyRegisterUrl = async () => {
    try {
      const url = `${window.location.origin}/admin/daftar`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // fallback abaikan
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5EC] px-3 py-1 text-[11px] font-bold text-[#133E2B] mb-2">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Khusus Super Admin</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text)] tracking-tight">
            Undangan Admin
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Buat kode undangan sekali pakai (disimpan sebagai hash SHA-256) untuk
            mendaftarkan Admin baru melalui halaman{" "}
            <code className="px-1.5 py-0.5 rounded bg-black/5 text-xs font-mono">
              /admin/daftar
            </code>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={loadInvites}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[#133E2B] transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Banner Kode Baru (Tampil Sekali) */}
      {freshCode && (
        <div
          role="status"
          className="p-5 rounded-3xl bg-emerald-50 border border-emerald-200 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                Kode Undangan Berhasil Dibuat — Tampil Sekali Saja
              </p>
              <p className="text-xs text-emerald-900/80 mt-0.5">
                Salin dan kirimkan kode ini secara aman ke calon admin. Setelah
                halaman ini ditutup atau dimuat ulang, kode asli tidak dapat
                dilihat kembali.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFreshCode(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline shrink-0"
            >
              Tutup
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <code className="px-4 py-2.5 rounded-2xl bg-white border border-emerald-300 font-mono text-base sm:text-lg font-extrabold tracking-wider text-[#133E2B] select-all">
              {freshCode}
            </code>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#133E2B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B6B3A] transition-colors"
            >
              {copiedCode ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Kode Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Kode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyRegisterUrl}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-[#133E2B] hover:bg-emerald-100/50 transition-colors"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Tautan Disalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Tautan /admin/daftar</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Form Buat Kode Undangan */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#133E2B]" />
          <h2 className="text-base font-extrabold text-[var(--text)]">
            Buat Kode Undangan Baru
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="invite-role-target"
              className="block text-xs font-bold text-[var(--muted)] mb-1.5"
            >
              Peran Target
            </label>
            <input
              id="invite-role-target"
              type="text"
              value="Admin (Reguler)"
              disabled
              className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm font-semibold text-[var(--muted)] cursor-not-allowed"
            />
          </div>

          <div>
            <label
              htmlFor="invite-expires-hours"
              className="block text-xs font-bold text-[var(--muted)] mb-1.5"
            >
              Masa Berlaku
            </label>
            <select
              id="invite-expires-hours"
              value={expiresHours}
              onChange={(e) => setExpiresHours(Number(e.target.value))}
              className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[#133E2B]/30"
            >
              <option value={6}>6 jam</option>
              <option value={12}>12 jam</option>
              <option value={24}>24 jam (Default)</option>
              <option value={48}>48 jam (2 hari)</option>
              <option value={72}>72 jam (3 hari)</option>
              <option value={168}>168 jam (7 hari)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="invite-note"
              className="block text-xs font-bold text-[var(--muted)] mb-1.5"
            >
              Catatan Internal (Opsional)
            </label>
            <input
              id="invite-note"
              type="text"
              maxLength={120}
              placeholder="Mis. Admin Kurasi Resep — Budi"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:outline-none focus:ring-2 focus:ring-[#133E2B]/30"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-full bg-[#133E2B] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#1B6B3A] transition-colors disabled:opacity-60 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? "Membuat Kode…" : "Buat Kode Undangan"}</span>
          </button>
        </div>
      </form>

      {/* Tabel Daftar Kode Undangan */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[var(--text)]">
            Riwayat & Status Undangan ({invites.length})
          </h2>
          <span className="text-xs text-[var(--muted)] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Kode asli tidak disimpan</span>
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            Memuat daftar undangan…
          </div>
        ) : invites.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            Belum ada kode undangan yang dibuat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold">Peran & Catatan</th>
                  <th className="py-3 px-4 font-bold">Dibuat Oleh</th>
                  <th className="py-3 px-4 font-bold">Kedaluwarsa</th>
                  <th className="py-3 px-4 font-bold">Dipakai Oleh</th>
                  <th className="py-3 px-4 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {invites.map((item) => {
                  const badge = STATUS_BADGE[item.status] ?? STATUS_BADGE.kedaluwarsa;
                  return (
                    <tr key={item.id} className="hover:bg-black/[0.015]">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[var(--text)]">Admin</div>
                        <div className="text-xs text-[var(--muted)]">
                          {item.catatan || "Tanpa catatan"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-semibold text-[var(--text)]">
                          {item.dibuat_oleh_nama}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          {formatTanggal(item.dibuat_pada)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[var(--text)]">
                        {formatTanggal(item.kedaluwarsa)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.dipakai_oleh ? (
                          <>
                            <div className="font-semibold text-[var(--text)]">
                              {item.dipakai_oleh_nama || "Admin"}
                            </div>
                            <div className="text-xs text-[var(--muted)]">
                              {formatTanggal(item.dipakai_pada)}
                            </div>
                          </>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        {item.status === "aktif" ? (
                          <button
                            type="button"
                            onClick={() => handleRevoke(item.id)}
                            disabled={revokingId === item.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-60"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>
                              {revokingId === item.id ? "Mencabut…" : "Cabut"}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
