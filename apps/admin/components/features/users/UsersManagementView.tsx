"use client";

import React, { useMemo, useState } from "react";
import { StepUpModal } from "@/components/features/auth/StepUpModal";
import { demoAuthAdapter, isStepUpValid } from "@/lib/auth/demo-adapter";
import {
  Users,
  Clock,
  ShieldCheck,
  Store,
  Search,
  Download,
  UserPlus,
  MapPin,
  FileText,
  CheckCircle2,
  XCircle,
  Ban,
  Unlock,
  X,
  Bike,
  ShieldAlert,
  HeartHandshake,
  SlidersHorizontal,
  Leaf,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { INITIAL_USERS } from "@/lib/mock-core";
import type { AdminUser, RolePengguna, StatusAkun } from "@/lib/types";

type TabFilter = "semua" | "umkm" | "rumah_tangga" | "menunggu";

const ITEMS_PER_PAGE = 6;

const getRoleBadgeLabel = (u: AdminUser) => {
  if (u.tipeUsaha.includes("Katering & Dapur")) return "Mitra Restoran";
  if (u.tipeUsaha.includes("Toko Roti")) return "Mitra Toko Roti";
  if (u.tipeUsaha.includes("Supermarket")) return "Supermarket Retail";
  if (u.tipeUsaha.includes("Katering Usaha")) return "Katering Usaha";
  if (u.tipeUsaha.includes("Koordinator Dapur")) return "Relawan Dapur Olah";
  if (u.tipeUsaha.includes("Penyelamat Aktif")) return "Relawan Kurir Kilat";
  if (u.role === "petani") return "Kelompok Tani";
  if (u.role === "umkm") return "Mitra Usaha";
  return "Relawan Penyelamat";
};

const getModerationLabel = (status: StatusAkun) => {
  if (status === "aktif") return "Terverifikasi";
  if (status === "diblokir") return "Ditangguhkan";
  if (status === "butuh_klarifikasi") return "Butuh Klarifikasi";
  return "Menunggu Verifikasi";
};

export const UsersManagementView: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>(INITIAL_USERS);
  const [activeTab, setActiveTab] = useState<TabFilter>("semua");
  const [statusFilter, setStatusFilter] = useState<"semua" | StatusAkun>("semua");
  const [kategoriFilter, setKategoriFilter] = useState<"semua" | RolePengguna>("semua");
  const [wilayahFilter, setWilayahFilter] = useState<string>("semua");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState<string | null>("USR-001");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({
    nama: "",
    pic: "",
    email: "",
    role: "umkm" as RolePengguna,
    tipeUsaha: "UMKM - Kuliner & Katering",
    daerah: "Jakarta Selatan",
    whatsapp: "+62 812-",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const pendingCount = users.filter((u) => u.status === "menunggu").length;

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (activeTab === "menunggu" && u.status !== "menunggu") return false;
      if (activeTab === "umkm" && u.role !== "umkm" && u.role !== "petani") return false;
      if (activeTab === "rumah_tangga" && u.role !== "rumah_tangga") return false;
      if (statusFilter !== "semua" && u.status !== statusFilter) return false;
      if (kategoriFilter !== "semua" && u.role !== kategoriFilter) return false;
      if (
        wilayahFilter !== "semua" &&
        !u.daerah.toLowerCase().includes(wilayahFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.nama.toLowerCase().includes(q) ||
        u.pic.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.daerah.toLowerCase().includes(q) ||
        (u.nib?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [users, activeTab, statusFilter, kategoriFilter, wilayahFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = filteredUsers.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;
  const priorityPending = users.find((u) => u.status === "menunggu") ?? null;

  const updateUserStatus = (id: string, nextStatus: StatusAkun, label: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              status: nextStatus,
              diajukanLabel: nextStatus === "aktif" ? "Terverifikasi" : "Diperbarui",
            }
          : u
      )
    );
    notify(label);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.nama.trim() || !newUser.email.trim()) return;
    const created: AdminUser = {
      id: `USR-00${users.length + 1}`,
      nama: newUser.nama.trim(),
      pic: newUser.pic.trim() || newUser.nama.trim(),
      email: newUser.email.trim(),
      role: newUser.role,
      tipeUsaha: newUser.tipeUsaha,
      daerah: newUser.daerah,
      alamatLengkap: `${newUser.daerah}, Indonesia`,
      whatsapp: newUser.whatsapp,
      kapasitasProduksi: newUser.role === "rumah_tangga" ? "Rumah Tangga" : "80 porsi / hari",
      potensiKgHari: newUser.role === "rumah_tangga" ? 3 : 20,
      status: newUser.role === "rumah_tangga" ? "aktif" : "menunggu",
      statusDokumen: newUser.role === "rumah_tangga" ? "Profil Terdaftar" : "Berkas Baru",
      catatanDokumen: "Ditambahkan via Panel Admin",
      tanggalDaftar: "27 Nov 2026",
      diajukanLabel: "Baru saja",
    };
    setUsers((prev) => [created, ...prev]);
    setAddModalOpen(false);
    setNewUser({
      nama: "",
      pic: "",
      email: "",
      role: "umkm",
      tipeUsaha: "UMKM - Kuliner & Katering",
      daerah: "Jakarta Selatan",
      whatsapp: "+62 812-",
    });
    notify(`Akun ${created.nama} berhasil ditambahkan.`);
  };

  const [stepUpOpen, setStepUpOpen] = useState(false);

  const performExport = () => {
    const csv = [
      "ID,Nama,PIC,Email,Peran,Daerah,Tanggal Daftar,Status",
      ...filteredUsers.map(
        (u) =>
          `${u.id},"${u.nama}","${u.pic}",${u.email},${u.role},"${u.daerah}",${u.tanggalDaftar},${u.status}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pengguna-sirkula.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Data pengguna berhasil diekspor (CSV).");
  };

  const handleExport = async () => {
    const snap = await demoAuthAdapter.sesi();
    if (isStepUpValid(snap)) {
      performExport();
      return;
    }
    setStepUpOpen(true);
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
              Moderasi & Validasi Komunitas
            </span>
            <span className="text-[#64748B] dark:text-emerald-200/70">SDG 12.3: Zero Food Waste</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Manajemen Pengguna
          </h1>
          <p className="text-sm text-[#64748B] dark:text-emerald-200/75 max-w-2xl">
            Kelola, verifikasi, dan moderasi akun relawan penyelamat serta mitra usaha pangan sisa secara transparan dan higienis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 text-[#14532D] dark:text-emerald-300" />
            Ekspor Data
          </Button>
          <Button variant="primary" onClick={() => setAddModalOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Tambah Pengguna
          </Button>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Pengguna Terdaftar"
          value="12.694"
          unit="akun"
          trend="+14.2%"
          subtitle="Relawan: 12.480 · Mitra: 214"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="Menunggu Moderasi"
          value={String(36 + pendingCount)}
          unit="pengajuan"
          trend="Butuh Tinjauan"
          trendType="warning"
          highlightWarning
          subtitle="26 verifikasi mitra · 12 relawan utama"
          icon={<Clock className="w-5 h-5 text-amber-600 dark:text-amber-300" />}
        />
        <StatCard
          title="Relawan Terverifikasi"
          value="9.840"
          unit="aktif bulan ini"
          trend="78.8% Aktif"
          subtitle="Siap penjemputan logistik sisa pangan"
          icon={<HeartHandshake className="w-5 h-5" />}
        />
        <StatCard
          title="Mitra Usaha Pangan Sah"
          value="188"
          unit="resto & retail"
          trend="+8 Toko Baru"
          subtitle="Tersertifikasi higiene sanitasi Dinas"
          icon={<Store className="w-5 h-5" />}
        />
      </section>

      {/* Spotlight Inspection Alert (Warung Lestari Sejahtera) */}
      {priorityPending && (
        <Card className="p-5 sm:p-6 bg-[#F0FDF4]/70 dark:bg-[#112419] border-[#DCFCE7] dark:border-emerald-800/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white dark:bg-emerald-950 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white">
                    Prioritas Verifikasi: {priorityPending.nama}
                  </h2>
                  <StatusBadge status="menunggu" labelOverride="Pengajuan Mitra Restoran" />
                </div>
                <p className="text-xs sm:text-sm text-[#64748B] dark:text-emerald-200/80">
                  NIB: <strong className="text-[#111827] dark:text-white">{priorityPending.nib ?? "-"}</strong> ·
                  Lokasi: <strong className="text-[#111827] dark:text-white">{priorityPending.daerah}</strong> ·
                  Lampiran: {priorityPending.dokumenNama ?? "Sertifikat Higiene Sanitasi Dinkes & Foto Unit Pendingin."}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D] dark:text-emerald-300">
                    <Leaf className="w-3.5 h-3.5 shrink-0" />
                    Potensi Penyelamatan: ~{priorityPending.potensiKgHari ?? 35} kg surplus layak makan/hari
                  </span>
                  <span className="text-[#64748B] dark:text-emerald-200/70">
                    • Diajukan: {priorityPending.diajukanLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedUserId(priorityPending.id);
                  setDrawerOpen(true);
                }}
              >
                <FileText className="w-4 h-4" />
                Lihat Berkas (PDF)
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  updateUserStatus(
                    priorityPending.id,
                    "aktif",
                    `${priorityPending.nama} berhasil diverifikasi & disetujui!`
                  )
                }
              >
                <CheckCircle2 className="w-4 h-4" />
                Terima & Terbitkan Lencana
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Role Tabs + Search & Status/Kategori/Wilayah Filters */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
            {(
              [
                { id: "semua", label: "Semua Pengguna", count: "12.694" },
                { id: "umkm", label: "Mitra Usaha & Resto", count: "214" },
                { id: "rumah_tangga", label: "Relawan Penyelamat", count: "12.480" },
                { id: "menunggu", label: "Pengajuan Pending", count: String(36 + pendingCount) },
              ] as { id: TabFilter; label: string; count: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#14532D] text-white shadow-xs dark:bg-[#15803D]"
                      : "text-[#64748B] dark:text-emerald-200/75 hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : tab.id === "menunggu"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-slate-200/70 text-slate-700 dark:bg-emerald-950 dark:text-emerald-200"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-emerald-200/70">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
            Menampilkan <strong className="text-[#111827] dark:text-white">{paginatedUsers.length}</strong> dari{" "}
            <strong className="text-[#111827] dark:text-white">{filteredUsers.length}</strong> entitas
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama usaha, PIC, email, atau NIK/NIB..."
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "semua" | StatusAkun);
                setCurrentPage(1);
              }}
              aria-label="Filter status akun"
              className="w-full h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            >
              <option value="semua">Status: Semua</option>
              <option value="aktif">Terverifikasi</option>
              <option value="menunggu">Menunggu Verifikasi</option>
              <option value="butuh_klarifikasi">Butuh Klarifikasi</option>
              <option value="diblokir">Ditangguhkan</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={kategoriFilter}
              onChange={(e) => {
                setKategoriFilter(e.target.value as "semua" | RolePengguna);
                setCurrentPage(1);
              }}
              aria-label="Filter kategori peran"
              className="w-full h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            >
              <option value="semua">Kategori: Semua</option>
              <option value="umkm">Mitra UMKM</option>
              <option value="petani">Kelompok Tani</option>
              <option value="rumah_tangga">Relawan</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={wilayahFilter}
              onChange={(e) => {
                setWilayahFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter wilayah operasional"
              className="w-full h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            >
              <option value="semua">Wilayah: Semua Daerah</option>
              <option value="Jakarta">Jakarta</option>
              <option value="Bandung">Bandung</option>
              <option value="Surabaya">Surabaya</option>
              <option value="Yogyakarta">Yogyakarta</option>
              <option value="Batu">Kota Batu</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Main Table + Optional Side Verification Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={drawerOpen && selectedUser ? "xl:col-span-7" : "xl:col-span-12"}>
          <DataTable
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            footerText={
              <span>
                Menampilkan{" "}
                <strong>
                  {filteredUsers.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1} –{" "}
                  {Math.min(safePage * ITEMS_PER_PAGE, filteredUsers.length)}
                </strong>{" "}
                dari <strong>{filteredUsers.length}</strong> total entitas
              </span>
            }
          >
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] text-xs font-semibold text-[#64748B] dark:text-emerald-200/70">
                  <th className="py-3.5 px-5">Pengguna &amp; Entitas</th>
                  <th className="py-3.5 px-4">Peran / Kategori</th>
                  <th className="py-3.5 px-4">Status Dokumen</th>
                  <th className="py-3.5 px-4">Wilayah Operasional</th>
                  <th className="py-3.5 px-4">Status Moderasi</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 text-sm">
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                      Tidak ada pengguna yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => {
                    const isSelected = drawerOpen && selectedUserId === u.id;
                    return (
                      <tr
                        key={u.id}
                        className={`transition-colors ${
                          isSelected
                            ? "bg-[#DCFCE7]/40 dark:bg-emerald-950/60"
                            : "hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/30"
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                                u.status === "menunggu"
                                  ? "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/70 dark:text-amber-300"
                                  : u.status === "diblokir"
                                  ? "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/70 dark:text-rose-300"
                                  : u.status === "butuh_klarifikasi"
                                  ? "bg-[#EFF6FC] text-[#2F6BA6] dark:bg-sky-950/70 dark:text-sky-300"
                                  : "bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950 dark:text-emerald-300"
                              }`}
                            >
                              {u.nama.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111827] dark:text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{u.nama}</span>
                                {u.status === "aktif" && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0" />
                                )}
                              </p>
                              <p className="text-xs text-[#64748B] dark:text-emerald-200/70 truncate">
                                {u.email} · {u.pic}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
                              u.role === "rumah_tangga"
                                ? "bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#14532D] dark:text-emerald-300 border-[#DCFCE7] dark:border-emerald-800/50"
                                : "bg-[#F8FAFC] dark:bg-[#0E1F15] text-[#334155] dark:text-emerald-100 border-[#E2E8F0] dark:border-emerald-900/60"
                            }`}
                          >
                            {getRoleBadgeLabel(u)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-start gap-1.5">
                            {u.status === "aktif" ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : u.status === "diblokir" ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] dark:text-rose-400 shrink-0 mt-0.5" />
                            ) : u.status === "butuh_klarifikasi" ? (
                              <AlertCircle className="w-3.5 h-3.5 text-[#2F6BA6] dark:text-sky-400 shrink-0 mt-0.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-[#B87A00] dark:text-amber-400 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-semibold leading-snug ${
                                  u.status === "diblokir"
                                    ? "text-[#DC2626] dark:text-rose-400"
                                    : u.status === "butuh_klarifikasi"
                                    ? "text-[#2F6BA6] dark:text-sky-300"
                                    : "text-[#111827] dark:text-white"
                                }`}
                              >
                                {u.statusDokumen}
                              </p>
                              <p className="text-[11px] text-[#64748B] dark:text-emerald-200/60 leading-snug">
                                {u.catatanDokumen}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#64748B] dark:text-emerald-200/75">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400 shrink-0" />
                            {u.daerah}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge
                            status={u.status}
                            labelOverride={getModerationLabel(u.status)}
                          />
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant={u.status === "menunggu" ? "primary" : "outline"}
                              onClick={() => {
                                setSelectedUserId(u.id);
                                setDrawerOpen(true);
                              }}
                            >
                              {u.status === "menunggu" ? "Verifikasi Usaha" : "Detail"}
                            </Button>
                            {u.status === "diblokir" ? (
                              <button
                                type="button"
                                title="Aktifkan kembali akun"
                                onClick={() =>
                                  updateUserStatus(u.id, "aktif", `Akun ${u.nama} diaktifkan kembali.`)
                                }
                                className="w-8 h-8 rounded-full border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 flex items-center justify-center cursor-pointer hover:bg-emerald-100"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                title="Blokir akun"
                                onClick={() =>
                                  updateUserStatus(u.id, "diblokir", `Akun ${u.nama} diblokir sementara.`)
                                }
                                className="w-8 h-8 rounded-full border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer hover:bg-rose-100"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </DataTable>
        </div>

        {/* Docked Side Verification Drawer (Figma 379:1577) */}
        {drawerOpen && selectedUser && (
          <Card className="xl:col-span-5 overflow-hidden sticky top-24 shadow-lg">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    selectedUser.status === "aktif"
                      ? "bg-[#15803D]"
                      : selectedUser.status === "diblokir"
                      ? "bg-rose-500"
                      : "bg-amber-500"
                  }`}
                />
                <h2 className="text-base font-bold text-[#111827] dark:text-white">
                  Verifikasi Akun & Detail Profil
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup panel detail"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-emerald-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="rounded-2xl bg-[#FEF6E7] dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#B87A00] dark:text-amber-300">
                  Status: {selectedUser.status.replace("_", " ").toUpperCase()}
                </span>
                <span className="text-[#B87A00]/80 dark:text-amber-200/70">
                  {selectedUser.diajukanLabel}
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                    NAMA USAHA / AKUN
                  </p>
                  <p className="font-bold text-[#111827] dark:text-white mt-0.5">
                    {selectedUser.nama}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                      PERAN / TIPE USAHA
                    </p>
                    <p className="font-medium text-[#111827] dark:text-emerald-100 mt-0.5 text-xs">
                      {selectedUser.tipeUsaha}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                      KAPASITAS PRODUKSI
                    </p>
                    <p className="font-medium text-[#111827] dark:text-emerald-100 mt-0.5 text-xs">
                      {selectedUser.kapasitasProduksi ?? "Skala Rumah Tangga"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                    LOKASI USAHA
                  </p>
                  <p className="text-xs text-[#111827] dark:text-emerald-100 mt-0.5 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{selectedUser.alamatLengkap}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-emerald-900/50">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                      PENANGGUNG JAWAB (PIC)
                    </p>
                    <p className="font-semibold text-xs text-[#111827] dark:text-white mt-0.5">
                      {selectedUser.pic}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                      KONTAK WHATSAPP
                    </p>
                    <p className="font-semibold text-xs text-[#15803D] dark:text-emerald-300 mt-0.5">
                      {selectedUser.whatsapp}
                    </p>
                  </div>
                </div>
              </div>

              {/* Document Preview Card */}
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-emerald-900/50 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#64748B] dark:text-emerald-300/60">
                    BERKAS DOKUMEN LEGALITAS
                  </span>
                  <span className="text-[#15803D] dark:text-emerald-300 font-semibold">
                    {selectedUser.nib ? `NIB: ${selectedUser.nib}` : "Non-NIB"}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                          {selectedUser.dokumenNama ?? `${selectedUser.statusDokumen}.pdf`}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-emerald-200/60">
                          {selectedUser.catatanDokumen}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                  </div>

                  <div className="rounded-xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/50 p-3 text-center">
                    <p className="text-[11px] font-bold text-[#111827] dark:text-white">
                      SERTIFIKAT KELAYAKAN HIGIENE & LEGALITAS
                    </p>
                    <p className="text-[10px] text-[#64748B] dark:text-emerald-200/70 mt-0.5">
                      Terverifikasi untuk operasional pengolahan pangan SIRKULA
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] grid grid-cols-2 gap-3">
              <Button
                variant="danger"
                onClick={() =>
                  updateUserStatus(
                    selectedUser.id,
                    "butuh_klarifikasi",
                    `Permintaan revisi berkas dikirim ke ${selectedUser.nama}.`
                  )
                }
              >
                <XCircle className="w-4 h-4" />
                Tolak / Revisi
              </Button>
              <Button
                variant="primary"
                onClick={() =>
                  updateUserStatus(
                    selectedUser.id,
                    "aktif",
                    `Usaha ${selectedUser.nama} resmi disetujui!`
                  )
                }
              >
                <CheckCircle2 className="w-4 h-4" />
                Setujui Usaha
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Bottom Contextual Protocol Row (Figma) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card muted className="p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center text-[#14532D] dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] dark:text-white">
              Standar Keamanan Pangan (SDG 12.3)
            </h3>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-1 leading-relaxed">
              Setiap mitra restoran wajib melampirkan sertifikat kelayakan higiene dan foto fasilitas
              penyimpanan suhu terkontrol sebelum diizinkan menyalurkan surplus makanan.
            </p>
          </div>
        </Card>

        <Card muted className="p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center text-[#14532D] dark:text-emerald-300 shrink-0">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] dark:text-white">
              Kualifikasi Relawan Kurir
            </h3>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-1 leading-relaxed">
              Relawan kurir diverifikasi dengan identitas resmi (KTP &amp; SIM) serta wajib
              menyelesaikan modul pelatihan penanganan pangan steril dalam 30 menit perjalanan.
            </p>
          </div>
        </Card>

        <Card muted className="p-5 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#111827] dark:text-white">
              Kebijakan Moderasi Cepat
            </h3>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-1 leading-relaxed">
              Maksimal waktu respons peninjauan dokumen pengajuan baru adalah 1×24 jam demi
              menjamin kepastian operasional distribusi bahan pangan berlebih.
            </p>
          </div>
        </Card>
      </section>

      {/* Modal Tambah Pengguna Baru */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah Pengguna atau Mitra Baru"
        subtitle="Daftarkan akun rumah tangga, UMKM kuliner, atau kelompok tani secara langsung."
        footer={
          <>
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="create-user-form" variant="primary">
              Simpan Akun
            </Button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Nama Usaha / Pengguna *</label>
              <input
                type="text"
                required
                value={newUser.nama}
                onChange={(e) => setNewUser({ ...newUser, nama: e.target.value })}
                placeholder="Contoh: Dapur Sehat Nusantara"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Penanggung Jawab (PIC)</label>
              <input
                type="text"
                value={newUser.pic}
                onChange={(e) => setNewUser({ ...newUser, pic: e.target.value })}
                placeholder="Nama lengkap PIC"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Email *</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="email@usaha.id"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Peran Akun</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as RolePengguna })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              >
                <option value="umkm">UMKM</option>
                <option value="petani">Petani</option>
                <option value="rumah_tangga">Rumah Tangga</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Lokasi Daerah</label>
              <input
                type="text"
                value={newUser.daerah}
                onChange={(e) => setNewUser({ ...newUser, daerah: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Nomor WhatsApp</label>
              <input
                type="text"
                value={newUser.whatsapp}
                onChange={(e) => setNewUser({ ...newUser, whatsapp: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
          </div>
        </form>
      </Modal>

      <StepUpModal
        isOpen={stepUpOpen}
        actionLabel="Ekspor Data Pengguna"
        onCancel={() => setStepUpOpen(false)}
        onVerified={() => {
          setStepUpOpen(false);
          performExport();
        }}
      />
    </div>
  );
};
