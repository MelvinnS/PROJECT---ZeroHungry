"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  History,
  KeyRound,
  Mail,
  MoreHorizontal,
  MoreVertical,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { GlassDrawer } from "@/components/admin/ui/GlassDrawer";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { GlassPopover } from "@/components/admin/ui/GlassPopover";
import { AdminEmptyState, FloatingBulkBar } from "@/components/admin/ui/AdminSystem";
import { WilayahPicker } from "@/components/admin/ui/WilayahPicker";
import { getProvinceByCode, resolveLegacyWilayahText } from "@/lib/admin/data/wilayah";
import { formatInternationalDisplay } from "@/lib/admin/phone-utils";
import { UserProfileDrawer } from "@/components/admin/features/users/UserProfileDrawer";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import { authAdapter, isStepUpValid } from "@/lib/admin/auth";
import { StepUpModal } from "@/components/admin/features/auth/StepUpModal";
import { maskEmail, maskPhone } from "@/lib/admin/rbac";
import { useRbac } from "@/lib/admin/rbac/use-rbac";
import {
  INITIAL_MANAGED_USERS,
  INITIAL_USER_AUDIT_LOGS,
  USER_NOTIFICATION_TEMPLATES,
  formatWibTimeNow,
  guardUserAction,
  managedUsersAdapter,
  userAuditAdapter,
  type ImmutableUserAuditEntry,
  type ManagedUserRecord,
  type UserAccountStatus,
  type UserRoleLabel,
} from "@/lib/admin/users-data";
import {
  AddUserModal,
  DeleteUserModal,
  EditUserModal,
  PartnerVerifyModal,
  ResetPasswordModal,
} from "@/components/admin/features/users/UserModals";

type MainTab = "users" | "audit" | "templates";
type SortField = "nama" | "kontribusi" | "tanggal";

const ITEMS_PER_PAGE = 25;

type DateRangePreset = "all" | "today" | "7d" | "30d" | "year" | "custom";

const ROLE_BADGE_STYLE: Record<UserRoleLabel, string> = {
  Admin: "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[#4C1D95]/40 dark:text-[#DDD6FE]",
  Kurator: "bg-[#DCEBFF] text-[#1D4ED8] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]",
  Editor: "bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]",
  "Mitra Usaha": "bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]",
  Relawan: "bg-[var(--mint-100)] text-[#14532D] dark:text-[#9BF5A8]",
};

const STATUS_BADGE_STYLE: Record<UserAccountStatus, string> = {
  Aktif: "bg-[var(--mint-100)] text-[#1E6B43]",
  "Menunggu Verifikasi":
    "bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]",
  Ditangguhkan:
    "bg-[#FEE4E2] text-[#B42318] dark:bg-[#7F1D1D]/40 dark:text-[#FCA5A5]",
  Nonaktif: "bg-[var(--bg-soft)] text-muted border border-[var(--border)]",
};

export function UsersManagementView() {
  const { showToast } = useToast();
  const { profile, addAuditLog } = useAdminStore();
  const { role, can } = useRbac();

  const [tab, setTab] = useState<MainTab>("users");
  const [users, setUsers] = useState<ManagedUserRecord[]>(INITIAL_MANAGED_USERS);
  const [auditEntries, setAuditEntries] = useState<ImmutableUserAuditEntry[]>(
    INITIAL_USER_AUDIT_LOGS
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Filter, Sort & Paginasi
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRoleLabel>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserAccountStatus>("all");
  const [twoFaFilter, setTwoFaFilter] = useState<"all" | "active" | "inactive">("all");
  const [provinceFilterCodes, setProvinceFilterCodes] = useState<string[]>([]);
  const [datePreset, setDatePreset] = useState<DateRangePreset>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("tanggal");
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Menu header ⋯ & mobile filter sheet
  const [headerMoreOpen, setHeaderMoreOpen] = useState(false);
  const [headerMoreAnchor, setHeaderMoreAnchor] = useState<DOMRect | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Kolom dapat diatur & Impor CSV
  const [visibleCols, setVisibleCols] = useState({
    wilayah: true,
    kontribusi: true,
    twoFa: true,
    terakhirAktif: true,
  });
  const [colOpen, setColOpen] = useState(false);
  const [colAnchor, setColAnchor] = useState<DOMRect | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<
    { line: number; nama: string; email: string; telepon: string; peran: UserRoleLabel; error?: string }[]
  >([]);
  const [bulkRole, setBulkRole] = useState<UserRoleLabel>("Relawan");

  // Drawer Profil Detail
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const profileUser = useMemo(
    () => (profileUserId ? users.find((u) => u.id === profileUserId) ?? null : null),
    [users, profileUserId]
  );

  // Bulk & Privacy
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [revealContacts, setRevealContacts] = useState(false);
  const [auditSearch, setAuditSearch] = useState("");

  // Modals & Popovers
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ManagedUserRecord | null>(null);
  const [resetTarget, setResetTarget] = useState<ManagedUserRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ManagedUserRecord | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<ManagedUserRecord | null>(null);
  const [pdpTarget, setPdpTarget] = useState<ManagedUserRecord | null>(null);
  const [menuTarget, setMenuTarget] = useState<ManagedUserRecord | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<DOMRect | null>(null);

  const [pendingStepUp, setPendingStepUp] = useState<{
    label: string;
    run: () => void;
  } | null>(null);

  const loadData = () => {
    setLoading(true);
    setLoadError(false);
    Promise.all([managedUsersAdapter.list(), userAuditAdapter.list()])
      .then(([uList, aList]) => {
        setUsers(uList);
        setAuditEntries(aList);
        setLoading(false);
      })
      .catch(() => {
        setLoadError(true);
        setLoading(false);
      });
  };

  useEffect(() => {
    let active = true;
    Promise.all([managedUsersAdapter.list(), userAuditAdapter.list()])
      .then(([uList, aList]) => {
        if (!active) return;
        setUsers(uList);
        setAuditEntries(aList);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter !== "all" && u.peran !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (twoFaFilter === "active" && !u.twoFaAktif) return false;
      if (twoFaFilter === "inactive" && u.twoFaAktif) return false;
      if (provinceFilterCodes.length > 0) {
        const uProvCode =
          u.provinceCode || resolveLegacyWilayahText(u.wilayah).provinceCode;
        if (!uProvCode || !provinceFilterCodes.includes(uProvCode)) return false;
      }
      if (datePreset === "custom" && dateFrom && u.tanggalDaftar < dateFrom) {
        return false;
      } else if (datePreset !== "all" && datePreset !== "custom") {
        const refDate = new Date("2026-11-30T00:00:00Z");
        const uDate = new Date(`${u.tanggalDaftar}T00:00:00Z`);
        const diffDays = Math.floor((refDate.getTime() - uDate.getTime()) / 86400000);
        if (datePreset === "today" && diffDays > 0) return false;
        if (datePreset === "7d" && diffDays > 7) return false;
        if (datePreset === "30d" && diffDays > 30) return false;
        if (datePreset === "year" && uDate.getUTCFullYear() < 2026) return false;
      }
      if (q) {
        const hay = `${u.nama} ${u.email} ${u.telepon} ${u.organisasi} ${u.wilayah} ${u.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "nama") cmp = a.nama.localeCompare(b.nama);
      else if (sortBy === "kontribusi") cmp = a.resepDikirim - b.resepDikirim;
      else cmp = a.tanggalDaftar.localeCompare(b.tanggalDaftar);
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [users, search, roleFilter, statusFilter, twoFaFilter, provinceFilterCodes, datePreset, dateFrom, sortBy, sortAsc]);

  const activeFilterCount =
    (roleFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (twoFaFilter !== "all" ? 1 : 0) +
    provinceFilterCodes.length +
    (datePreset !== "all" ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
    setTwoFaFilter("all");
    setProvinceFilterCodes([]);
    setDatePreset("all");
    setDateFrom("");
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedUsers = filteredUsers.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const persistUsersAndAudit = (
    nextUsers: ManagedUserRecord[],
    audit?: Omit<ImmutableUserAuditEntry, "id" | "waktu" | "siapa">
  ) => {
    setUsers(nextUsers);
    void managedUsersAdapter.save(nextUsers);
    if (audit) {
      const entry: ImmutableUserAuditEntry = {
        id: `AUD-U-${Date.now()}`,
        siapa: profile.displayName || "Admin Sirkula",
        waktu: formatWibTimeNow(),
        ...audit,
      };
      const nextAudit = [entry, ...auditEntries];
      setAuditEntries(nextAudit);
      void userAuditAdapter.save(nextAudit);
      addAuditLog(audit.aksi, audit.target, "system");
    }
  };

  const runWithStepUp = async (label: string, fn: () => void) => {
    const snap = await authAdapter.sesi();
    if (isStepUpValid(snap)) {
      fn();
      return;
    }
    setPendingStepUp({ label, run: fn });
  };

  const exportCsv = (rows: ManagedUserRecord[], filename: string) => {
    try {
      guardUserAction(role, "pengguna:ekspor");
    } catch (e) {
      showToast({ message: (e as Error).message, tone: "warning" });
      return;
    }
    const header = "ID,Nama,Email,Telepon,Peran,Organisasi,Wilayah,ResepDikirim,ResepDisetujui,Status,TerakhirAktif";
    const body = rows.map((u) => {
      const e = can("pengguna:lihat_kontak_penuh") && revealContacts ? u.email : maskEmail(u.email);
      const t = can("pengguna:lihat_kontak_penuh") && revealContacts ? u.telepon : maskPhone(u.telepon);
      return `${u.id},"${u.nama}",${e},${t},${u.peran},"${u.organisasi}","${u.wilayah}",${u.resepDikirim},${u.resepDisetujui},${u.status},"${u.terakhirAktif}"`;
    });
    const blob = new Blob([[header, ...body].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: `${rows.length} data pengguna diekspor.`, tone: "success" });
  };

  const exportSingleUserPdp = (u: ManagedUserRecord) => {
    const blob = new Blob([JSON.stringify(u, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pribadi-${u.id.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    persistUsersAndAudit(users, {
      aksi: "Ekspor data pribadi satu pengguna (UU PDP)",
      target: `${u.nama} (${u.id})`,
      sebelum: "-",
      sesudah: "Diekspor JSON",
    });
    showToast({ message: `Data pribadi ${u.nama} diekspor (JSON).`, tone: "success" });
  };

  const filteredAudit = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditEntries;
    return auditEntries.filter((a) =>
      `${a.siapa} ${a.aksi} ${a.target} ${a.sebelum} ${a.sesudah}`.toLowerCase().includes(q)
    );
  }, [auditEntries, auditSearch]);

  const exportAuditCsv = () => {
    const header = "ID,Waktu,Siapa,Aksi,Target,Sebelum,Sesudah";
    const body = filteredAudit.map(
      (a) => `${a.id},"${a.waktu}","${a.siapa}","${a.aksi}","${a.target}","${a.sebelum}","${a.sesudah}"`
    );
    const blob = new Blob([[header, ...body].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "log-audit-pengguna.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast({ message: "Log audit diekspor ke CSV.", tone: "success" });
  };

  return (
    <div className="space-y-3.5">
      <PageHeader
        breadcrumb="Pengguna"
        title="Manajemen Pengguna"
        description="Kelola akun relawan, mitra usaha, kurator, editor, dan admin Sirkula."
        rightSlot={
          <div className="flex items-center gap-2">
            <GlassButton
              variant="outline"
              onClick={(e) => {
                setHeaderMoreAnchor(e.currentTarget.getBoundingClientRect());
                setHeaderMoreOpen((v) => !v);
              }}
              aria-label="Menu lainnya manajemen pengguna"
              className="h-[34px] px-3 text-[12.5px] whitespace-nowrap"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Lainnya</span>
            </GlassButton>
            {can("pengguna:tambah") ? (
              <GlassButton
                variant="primary"
                onClick={() => setAddOpen(true)}
                className="hidden md:inline-flex h-[34px] px-3.5 text-[12.5px] whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Akun</span>
              </GlassButton>
            ) : null}
          </div>
        }
      />

      {/* Tabs Utama — Gaya Garis-Bawah */}
      <div
        role="tablist"
        aria-label="Tab manajemen pengguna"
        className="flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto admin-thin-scroll"
      >
        {[
          { id: "users" as const, label: `Pengguna (${users.length})` },
          ...(can("audit:lihat")
            ? [{ id: "audit" as const, label: `Log Audit (${auditEntries.length})` }]
            : []),
          { id: "templates" as const, label: "Templat Notifikasi" },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`h-[36px] shrink-0 border-b-2 px-3 text-[12.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                active
                  ? "border-[#1E6B43] text-[#1E6B43] dark:text-[#9BF5A8]"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "users" ? (
        <div className="space-y-3">
          {/* Mobile 360 Filter Trigger Bar */}
          <div className="flex md:hidden items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama, email, atau ID..."
                aria-label="Cari pengguna"
                className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] pl-9 pr-3 text-[12.5px] text-ink"
              />
            </div>
            <GlassButton
              variant="outline"
              onClick={() => setMobileFilterOpen(true)}
              className="h-[36px] shrink-0 px-3 text-[12px]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </GlassButton>
          </div>

          {/* Desktop FilterBar Satu Baris — Tinggi Seragam 36px, Jarak 8px */}
          <div className="hidden md:block rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari nama, email, atau ID"
                  aria-label="Cari nama, email, atau ID"
                  className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[12.5px] text-ink placeholder:text-muted focus:border-[#1E6B43] focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20"
                />
              </div>

              <GlassSelect
                ariaLabel="Filter peran"
                value={roleFilter}
                onChange={(v) => {
                  setRoleFilter(v as "all" | UserRoleLabel);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "Semua peran" },
                  { value: "Relawan", label: "Relawan" },
                  { value: "Mitra Usaha", label: "Mitra Usaha" },
                  { value: "Kurator", label: "Kurator" },
                  { value: "Editor", label: "Editor" },
                  { value: "Admin", label: "Admin" },
                ]}
                className="h-[36px] min-w-[140px]"
              />

              <GlassSelect
                ariaLabel="Filter status"
                value={statusFilter}
                onChange={(v) => {
                  setStatusFilter(v as "all" | UserAccountStatus);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "Semua status" },
                  { value: "Aktif", label: "Aktif" },
                  { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
                  { value: "Ditangguhkan", label: "Ditangguhkan" },
                  { value: "Nonaktif", label: "Nonaktif" },
                ]}
                className="h-[36px] min-w-[145px]"
              />

              <WilayahPicker
                mode="multi"
                hideChips
                selectedProvinceCodes={provinceFilterCodes}
                onChangeProvinces={(codes) => {
                  setProvinceFilterCodes(codes);
                  setCurrentPage(1);
                }}
                placeholder="Semua wilayah"
                className="min-w-[155px]"
              />

              <GlassSelect
                ariaLabel="Filter tanggal bergabung"
                value={datePreset}
                onChange={(v) => {
                  setDatePreset(v as DateRangePreset);
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "Bergabung: Semua" },
                  { value: "today", label: "Hari ini" },
                  { value: "7d", label: "7 hari terakhir" },
                  { value: "30d", label: "30 hari terakhir" },
                  { value: "year", label: "Tahun ini" },
                  { value: "custom", label: "Tanggal kustom..." },
                ]}
                className="h-[36px] min-w-[155px]"
              />

              <GlassSelect
                ariaLabel="Filter 2FA"
                value={twoFaFilter}
                onChange={(v) => {
                  setTwoFaFilter(v as "all" | "active" | "inactive");
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "2FA: Semua" },
                  { value: "active", label: "2FA: Aktif" },
                  { value: "inactive", label: "2FA: Nonaktif" },
                ]}
                className="h-[36px] min-w-[125px]"
              />
            </div>

            {datePreset === "custom" ? (
              <div className="flex items-center gap-2 text-[12px]">
                <span className="text-muted">Bergabung mulai tanggal:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Tanggal mulai bergabung"
                  className="h-[32px] rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                />
              </div>
            ) : null}

            {/* Baris Chip Aktif + Satu Tombol Reset Filter */}
            {activeFilterCount > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {roleFilter !== "all" ? (
                  <span className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]">
                    Peran: {roleFilter}
                    <button type="button" onClick={() => setRoleFilter("all")} aria-label="Hapus filter peran" className="cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : null}
                {statusFilter !== "all" ? (
                  <span className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]">
                    Status: {statusFilter}
                    <button type="button" onClick={() => setStatusFilter("all")} aria-label="Hapus filter status" className="cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : null}
                {provinceFilterCodes.map((code) => (
                  <span
                    key={code}
                    className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
                  >
                    Wilayah: {getProvinceByCode(code)?.name ?? code}
                    <button
                      type="button"
                      onClick={() =>
                        setProvinceFilterCodes((prev) => prev.filter((c) => c !== code))
                      }
                      aria-label={`Hapus filter ${code}`}
                      className="cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {twoFaFilter !== "all" ? (
                  <span className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]">
                    2FA: {twoFaFilter === "active" ? "Aktif" : "Nonaktif"}
                    <button type="button" onClick={() => setTwoFaFilter("all")} aria-label="Hapus filter 2FA" className="cursor-pointer">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : null}
                {datePreset !== "all" ? (
                  <span className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]">
                    Bergabung: {datePreset === "custom" ? dateFrom || "Kustom" : datePreset}
                    <button
                      type="button"
                      onClick={() => {
                        setDatePreset("all");
                        setDateFrom("");
                      }}
                      aria-label="Hapus filter tanggal"
                      className="cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex h-[24px] items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-muted hover:text-[#1E6B43] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset filter
                </button>
              </div>
            ) : null}
          </div>

          {/* Floating Bulk Action Bar */}
          <FloatingBulkBar
            count={selectedIds.length}
            label="pengguna dipilih"
            onClear={() => setSelectedIds([])}
          >
            {can("pengguna:ubah") ? (
              <div className="inline-flex items-center gap-1">
                <select
                  aria-label="Pilih peran massal"
                  value={bulkRole}
                  onChange={(e) => setBulkRole(e.target.value as UserRoleLabel)}
                  className="h-[28px] rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2 text-[11px] text-ink"
                >
                  <option value="Relawan">Relawan</option>
                  <option value="Mitra Usaha">Mitra Usaha</option>
                  <option value="Kurator">Kurator</option>
                  <option value="Editor">Editor</option>
                </select>
                <GlassButton
                  variant="outline"
                  onClick={() => {
                    const next = users.map((u) =>
                      selectedIds.includes(u.id) ? { ...u, peran: bulkRole } : u
                    );
                    persistUsersAndAudit(next, {
                      aksi: `Ubah peran massal ke ${bulkRole}`,
                      target: `${selectedIds.length} akun`,
                      sebelum: "Beragam",
                      sesudah: bulkRole,
                    });
                    setSelectedIds([]);
                    showToast({
                      message: `Peran ${selectedIds.length} akun diubah ke ${bulkRole}.`,
                      tone: "success",
                    });
                  }}
                  className="h-[28px] px-2.5 text-[11px]"
                >
                  Ubah Peran
                </GlassButton>
              </div>
            ) : null}
            {can("pengguna:nonaktifkan") ? (
              <GlassButton
                variant="outline"
                onClick={() => {
                  const next = users.map((u) =>
                    selectedIds.includes(u.id)
                      ? { ...u, status: "Ditangguhkan" as const }
                      : u
                  );
                  persistUsersAndAudit(next, {
                    aksi: "Tangguhkan massal pengguna",
                    target: `${selectedIds.length} akun`,
                    sebelum: "Beragam",
                    sesudah: "Ditangguhkan",
                  });
                  setSelectedIds([]);
                  showToast({ message: "Akun terpilih ditangguhkan.", tone: "warning" });
                }}
                className="h-[28px] px-2.5 text-[11px] text-[#D92D20]"
              >
                Tangguhkan
              </GlassButton>
            ) : null}
            {can("pengguna:ekspor") ? (
              <GlassButton
                variant="outline"
                onClick={() =>
                  exportCsv(
                    users.filter((u) => selectedIds.includes(u.id)),
                    "pengguna-terpilih.csv"
                  )
                }
                className="h-[28px] px-2.5 text-[11px]"
              >
                Ekspor
              </GlassButton>
            ) : null}
          </FloatingBulkBar>

          {/* Skeleton / Error / Empty / Data */}
          {loading ? (
            <div className="admin-skeleton h-64 rounded-[16px]" />
          ) : loadError ? (
            <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center space-y-2">
              <p className="text-[13px] font-semibold text-ink">
                Gagal memuat daftar pengguna.
              </p>
              <GlassButton variant="outline" onClick={loadData} className="h-[32px] px-3 text-[12px]">
                Coba Lagi
              </GlassButton>
            </div>
          ) : pagedUsers.length === 0 ? (
            <AdminEmptyState
              title="Tidak ada pengguna yang cocok"
              description="Coba ubah kata kunci pencarian atau hapus beberapa filter yang aktif."
              actionLabel={activeFilterCount > 0 ? "Reset filter" : undefined}
              onAction={activeFilterCount > 0 ? resetAllFilters : undefined}
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
                <div className="overflow-x-auto max-h-[620px]">
                  <table className="w-full text-left text-[12px] border-collapse">
                    <thead className="sticky top-0 z-10 bg-[var(--bg-soft)]">
                      <tr className="border-b border-[var(--border)] text-[11px] font-semibold text-muted">
                        <th className="py-2.5 px-3 w-10">
                          <input
                            type="checkbox"
                            aria-label="Pilih semua pengguna di halaman ini"
                            checked={
                              pagedUsers.length > 0 &&
                              pagedUsers.every((u) => selectedIds.includes(u.id))
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIds(pagedUsers.map((u) => u.id));
                              } else {
                                setSelectedIds([]);
                              }
                            }}
                            className="h-4 w-4 accent-[#1E6B43] cursor-pointer"
                          />
                        </th>
                        <th className="py-2.5 px-3 min-w-[230px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSortBy("nama");
                              setSortAsc((v) => !v);
                            }}
                            className="inline-flex items-center gap-1 font-semibold cursor-pointer hover:text-ink"
                          >
                            Pengguna
                            {sortBy === "nama" ? (
                              <ArrowUpDown className="h-3 w-3 text-[#1E6B43]" />
                            ) : null}
                          </button>
                        </th>
                        <th className="py-2.5 px-3 w-[112px]">Peran</th>
                        {visibleCols.wilayah ? (
                          <th className="py-2.5 px-3 min-w-[165px]">Wilayah</th>
                        ) : null}
                        {visibleCols.kontribusi ? (
                          <th className="py-2.5 px-3 min-w-[165px]">
                            <button
                              type="button"
                              onClick={() => {
                                setSortBy("kontribusi");
                                setSortAsc((v) => !v);
                              }}
                              className="inline-flex items-center gap-1 font-semibold cursor-pointer hover:text-ink"
                            >
                              Kontribusi
                              {sortBy === "kontribusi" ? (
                                <ArrowUpDown className="h-3 w-3 text-[#1E6B43]" />
                              ) : null}
                            </button>
                          </th>
                        ) : null}
                        {visibleCols.twoFa ? (
                          <th className="py-2.5 px-3 w-[95px]">2FA</th>
                        ) : null}
                        <th className="py-2.5 px-3 w-[130px]">Status</th>
                        {visibleCols.terakhirAktif ? (
                          <th className="py-2.5 px-3 w-[110px]">Terakhir Aktif</th>
                        ) : null}
                        <th className="py-2.5 px-3 w-[84px] text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {pagedUsers.map((u) => {
                        const displayEmail =
                          can("pengguna:lihat_kontak_penuh") && revealContacts
                            ? u.email
                            : maskEmail(u.email);
                        const displayPhone =
                          can("pengguna:lihat_kontak_penuh") && revealContacts
                            ? formatInternationalDisplay(u.telepon)
                            : maskPhone(u.telepon);
                        const wilayahParts = u.wilayah.split(",").map((s) => s.trim());
                        const regencyLabel = wilayahParts[0] || u.wilayah;
                        const provinceLabel = wilayahParts.slice(1).join(", ");
                        const approvedSafe = Math.min(u.resepDisetujui, u.resepDikirim);

                        return (
                          <tr
                            key={u.id}
                            className="h-[54px] hover:bg-[var(--bg-soft)]/60 transition-colors"
                          >
                            <td className="py-2 px-3 align-middle">
                              <input
                                type="checkbox"
                                aria-label={`Pilih ${u.nama}`}
                                checked={selectedIds.includes(u.id)}
                                onChange={(e) =>
                                  setSelectedIds((prev) =>
                                    e.target.checked
                                      ? [...prev, u.id]
                                      : prev.filter((id) => id !== u.id)
                                  )
                                }
                                className="h-4 w-4 accent-[#1E6B43] cursor-pointer"
                              />
                            </td>
                            <td className="py-2 px-3 align-middle">
                              <button
                                type="button"
                                onClick={() => setProfileUserId(u.id)}
                                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                              >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--mint-100)] text-[11px] font-bold text-[#14532D]">
                                  {u.nama
                                    .split(" ")
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join("")}
                                </span>
                                <div className="min-w-0 max-w-[215px]">
                                  <p
                                    className="font-semibold text-ink group-hover:text-[#1E6B43] group-hover:underline truncate leading-tight"
                                    title={u.nama}
                                  >
                                    {u.nama}
                                  </p>
                                  <p
                                    className="text-[11px] text-muted truncate leading-tight"
                                    title={displayEmail}
                                  >
                                    {displayEmail}
                                  </p>
                                  <p
                                    className="text-[10.5px] text-muted/85 truncate leading-tight tabular-nums"
                                    title={displayPhone}
                                  >
                                    {displayPhone}
                                  </p>
                                </div>
                              </button>
                            </td>
                            <td className="py-2 px-3 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[10.5px] font-semibold ${ROLE_BADGE_STYLE[u.peran]}`}
                              >
                                {u.peran}
                              </span>
                            </td>
                            {visibleCols.wilayah ? (
                              <td className="py-2 px-3 align-middle max-w-[180px]" title={u.wilayah}>
                                <p className="font-medium text-ink truncate leading-tight">
                                  {regencyLabel}
                                </p>
                                {provinceLabel ? (
                                  <p className="text-[11px] text-muted truncate leading-tight">
                                    {provinceLabel}
                                  </p>
                                ) : null}
                              </td>
                            ) : null}
                            {visibleCols.kontribusi ? (
                              <td className="py-2 px-3 align-middle whitespace-nowrap tabular-nums text-[11.5px] text-ink">
                                <strong className="font-semibold text-[#1E6B43]">
                                  {approvedSafe}
                                </strong>{" "}
                                disetujui{" "}
                                <span className="text-muted">
                                  dari {u.resepDikirim} dikirim
                                </span>
                              </td>
                            ) : null}
                            {visibleCols.twoFa ? (
                              <td className="py-2 px-3 align-middle whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    u.twoFaAktif ? "text-[#1E6B43]" : "text-muted"
                                  }`}
                                >
                                  {u.twoFaAktif ? (
                                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <ShieldOff className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  {u.twoFaAktif ? "Aktif" : "Nonaktif"}
                                </span>
                              </td>
                            ) : null}
                            <td className="py-2 px-3 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex h-[22px] items-center rounded-full px-2.5 text-[10.5px] font-semibold ${
                                  STATUS_BADGE_STYLE[u.status]
                                }`}
                              >
                                {u.status}
                              </span>
                            </td>
                            {visibleCols.terakhirAktif ? (
                              <td className="py-2 px-3 align-middle text-[11.5px] text-muted whitespace-nowrap">
                                {u.terakhirAktif}
                              </td>
                            ) : null}
                            <td className="py-2 px-3 align-middle text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <GlassButton
                                  variant="icon"
                                  onClick={() => setProfileUserId(u.id)}
                                  title={`Lihat profil ${u.nama}`}
                                  aria-label={`Lihat profil ${u.nama}`}
                                  className="h-[30px] w-[30px]"
                                >
                                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                                </GlassButton>
                                <GlassButton
                                  variant="icon"
                                  title={`Opsi lainnya ${u.nama}`}
                                  aria-label={`Opsi ${u.nama}`}
                                  onClick={(e) => {
                                    setMenuTarget(u);
                                    setMenuAnchor(e.currentTarget.getBoundingClientRect());
                                  }}
                                  className="h-[30px] w-[30px]"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                                </GlassButton>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Cards */}
              <ul className="md:hidden space-y-2.5">
                {pagedUsers.map((u) => (
                  <li
                    key={u.id}
                    className="rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileUserId(u.id)}
                        className="min-w-0 text-left cursor-pointer"
                      >
                        <p className="text-[13px] font-bold text-ink hover:text-[#1E6B43] truncate">
                          {u.nama}
                        </p>
                        <p className="text-[11px] text-muted truncate">
                          {can("pengguna:lihat_kontak_penuh") && revealContacts
                            ? u.email
                            : maskEmail(u.email)}
                        </p>
                      </button>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                          STATUS_BADGE_STYLE[u.status]
                        }`}
                      >
                        {u.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                      <span>
                        {u.peran} &bull; {u.wilayah}
                      </span>
                      <span className="tabular-nums">
                        <strong className="font-semibold text-ink">
                          {Math.min(u.resepDisetujui, u.resepDikirim)} disetujui
                        </strong>{" "}
                        dari {u.resepDikirim} dikirim
                      </span>
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <GlassButton
                        variant="outline"
                        onClick={() => setProfileUserId(u.id)}
                        className="h-[34px] px-3 text-[11px]"
                      >
                        Lihat profil
                      </GlassButton>
                      <GlassButton
                        variant="outline"
                        onClick={(e) => {
                          setMenuTarget(u);
                          setMenuAnchor(e.currentTarget.getBoundingClientRect());
                        }}
                        aria-label={`Menu opsi ${u.nama}`}
                        className="h-[34px] w-[34px] px-0 justify-center text-[11px]"
                      >
                        <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
                      </GlassButton>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Paginasi */}
              <div className="flex items-center justify-between text-[12px] text-muted pt-1">
                <p>
                  Menampilkan {(safePage - 1) * ITEMS_PER_PAGE + 1}&ndash;
                  {Math.min(safePage * ITEMS_PER_PAGE, filteredUsers.length)} dari{" "}
                  {filteredUsers.length} pengguna
                </p>
                <div className="flex items-center gap-1.5">
                  <GlassButton
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Halaman sebelumnya"
                    className="h-[30px] px-2.5"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </GlassButton>
                  <GlassButton
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Halaman selanjutnya"
                    className="h-[30px] px-2.5"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </GlassButton>
                </div>
              </div>
            </>
          )}
        </div>
      ) : tab === "audit" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <input
                type="search"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter log audit (siapa, aksi, target)..."
                aria-label="Filter log audit"
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[12px] text-ink"
              />
            </div>
            {can("audit:ekspor") ? (
              <GlassButton
                variant="outline"
                onClick={exportAuditCsv}
                className="h-[34px] px-3 text-[12px] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Ekspor Log CSV
              </GlassButton>
            ) : null}
          </div>

          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
            <div className="border-b border-[var(--border)] px-4 py-2.5 flex items-center gap-2 text-[11px] text-muted">
              <History className="h-3.5 w-3.5 text-[#1E6B43]" />
              <span>
                Catatan audit bersifat <strong>immutable</strong> (tidak dapat
                diubah atau dihapus dari UI).
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-muted">
                    <th className="py-2.5 px-3">Waktu</th>
                    <th className="py-2.5 px-3">Siapa</th>
                    <th className="py-2.5 px-3">Aksi</th>
                    <th className="py-2.5 px-3">Target</th>
                    <th className="py-2.5 px-3">Sebelum &rarr; Sesudah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredAudit.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-3 text-muted whitespace-nowrap">{a.waktu}</td>
                      <td className="py-2.5 px-3 font-semibold text-ink whitespace-nowrap">{a.siapa}</td>
                      <td className="py-2.5 px-3 text-ink">{a.aksi}</td>
                      <td className="py-2.5 px-3 text-ink">{a.target}</td>
                      <td className="py-2.5 px-3 text-muted">
                        {a.sebelum} &rarr; <strong className="text-[#1E6B43]">{a.sesudah}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {USER_NOTIFICATION_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <Mail className="h-4 w-4 text-[#1E6B43]" />
                {tpl.judul}
              </div>
              <p className="text-[11px] font-semibold text-[#1E6B43]">
                Subjek: {tpl.subjek}
              </p>
              <p className="rounded-[10px] bg-[var(--bg-soft)] p-3 text-[12px] text-[var(--text-2)] border border-[var(--border)]">
                {tpl.isi}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Three-dot Action Popover */}
      <GlassPopover
        isOpen={Boolean(menuTarget)}
        onClose={() => setMenuTarget(null)}
        anchorRect={menuAnchor}
        align="right"
        widthClass="w-56"
      >
        {menuTarget ? (
          <div className="space-y-1 text-[12px]">
            {can("mitra:verifikasi") ? (
              <button
                type="button"
                onClick={() => {
                  setVerifyTarget(menuTarget);
                  setMenuTarget(null);
                }}
                className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                <FileCheck2 className="h-3.5 w-3.5 text-[#1E6B43]" />
                Verifikasi Mitra (NIB/Berkas)
              </button>
            ) : null}
            {can("pengguna:reset_sandi") ? (
              <button
                type="button"
                onClick={() => {
                  setResetTarget(menuTarget);
                  setMenuTarget(null);
                }}
                className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5 text-muted" />
                Reset Sandi Pengguna
              </button>
            ) : null}
            {can("pengguna:ekspor") ? (
              <button
                type="button"
                onClick={() => {
                  exportSingleUserPdp(menuTarget);
                  setMenuTarget(null);
                }}
                className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-muted" />
                Ekspor Data Pribadi (UU PDP)
              </button>
            ) : null}
            {can("pengguna:pdp_hapus") ? (
              <button
                type="button"
                onClick={() => {
                  setPdpTarget(menuTarget);
                  setMenuTarget(null);
                }}
                className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-[#D97706]" />
                Permintaan Hapus Data (UU PDP)
              </button>
            ) : null}
            {can("pengguna:nonaktifkan") || can("pengguna:hapus_permanen") ? (
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(menuTarget);
                  setMenuTarget(null);
                }}
                className="flex w-full h-[32px] items-center gap-2 rounded-lg px-2.5 font-semibold text-[#D92D20] hover:bg-[#FEE4E2]/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Nonaktifkan / Hapus Akun
              </button>
            ) : null}
          </div>
        ) : null}
      </GlassPopover>

      {/* Modals */}
      <AddUserModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(payload, mode) => {
          const created: ManagedUserRecord = {
            ...payload,
            id: `USR-${String(users.length + 1).padStart(3, "0")}`,
            resepDikirim: 0,
            resepDisetujui: 0,
            terakhirAktif: "Baru dibuat",
            tanggalDaftar: new Date().toISOString().slice(0, 10),
            riwayatPerubahan: [
              {
                waktu: formatWibTimeNow(),
                oleh: profile.displayName || "Admin",
                keterangan:
                  mode === "invite"
                    ? "Akun dibuat dengan undangan email"
                    : "Akun dibuat dengan sandi sementara acak (kedaluwarsa 24 jam)",
              },
            ],
          };
          persistUsersAndAudit([created, ...users], {
            aksi: "Menambah akun pengguna",
            target: `${created.nama} (${created.id})`,
            sebelum: "-",
            sesudah: `${created.peran} (${created.status})`,
          });
          setAddOpen(false);
          showToast({
            message: `Akun ${created.nama} berhasil dibuat.`,
            tone: "success",
          });
        }}
      />

      <EditUserModal
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSave={(updated, roleReason) => {
          if (!editTarget) return;
          const target = editTarget;
          const applyEdit = () => {
            const nextList = users.map((u) =>
              u.id === target.id
                ? {
                    ...u,
                    ...updated,
                    riwayatPerubahan: [
                      ...u.riwayatPerubahan,
                      {
                        waktu: formatWibTimeNow(),
                        oleh: profile.displayName || "Admin",
                        keterangan: roleReason
                          ? `Peran diubah (${target.peran} -> ${updated.peran}): ${roleReason}`
                          : `Profil/status diperbarui (${updated.status})`,
                      },
                    ],
                  }
                : u
            );
            persistUsersAndAudit(nextList, {
              aksi: roleReason ? "Mengubah peran pengguna" : "Mengubah profil pengguna",
              target: `${updated.nama} (${target.id})`,
              sebelum: `${target.peran} (${target.status})`,
              sesudah: `${updated.peran} (${updated.status})`,
            });
            setEditTarget(null);
            showToast({ message: "Profil pengguna diperbarui.", tone: "success" });
          };

          if (roleReason) {
            void runWithStepUp(`Ubah Peran ${target.nama}`, applyEdit);
          } else {
            applyEdit();
          }
        }}
      />

      <ResetPasswordModal
        user={resetTarget}
        onClose={() => setResetTarget(null)}
        onConfirm={(mode, requireChange) => {
          if (!resetTarget) return;
          const target = resetTarget;
          void runWithStepUp(`Reset Sandi ${target.nama}`, () => {
            const nextList = users.map((u) =>
              u.id === target.id
                ? {
                    ...u,
                    wajibGantiSandi: mode === "temp_password" ? requireChange : u.wajibGantiSandi,
                    riwayatPerubahan: [
                      ...u.riwayatPerubahan,
                      {
                        waktu: formatWibTimeNow(),
                        oleh: profile.displayName || "Admin",
                        keterangan:
                          mode === "link"
                            ? "Mengirim tautan reset sandi ke email"
                            : "Menerbitkan sandi sementara (wajib ganti)",
                      },
                    ],
                  }
                : u
            );
            persistUsersAndAudit(nextList, {
              aksi: "Reset sandi pengguna",
              target: `${target.nama} (${target.id})`,
              sebelum: "Sandi sebelumnya",
              sesudah:
                mode === "link"
                  ? "Tautan reset dikirim"
                  : "Sandi sementara diterbitkan",
            });
            setResetTarget(null);
            showToast({
              message:
                mode === "link"
                  ? `Tautan reset sandi dikirim ke ${target.email}.`
                  : "Sandi sementara aktif & tercatat di Log Audit.",
              tone: "success",
            });
          });
        }}
      />

      <DeleteUserModal
        user={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeactivate={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          const nextList = users.map((u) =>
            u.id === target.id ? { ...u, status: "Nonaktif" as const } : u
          );
          persistUsersAndAudit(nextList, {
            aksi: "Menonaktifkan akun pengguna",
            target: `${target.nama} (${target.id})`,
            sebelum: target.status,
            sesudah: "Nonaktif",
          });
          setDeleteTarget(null);
          showToast({ message: `Akun ${target.nama} dinonaktifkan.`, tone: "info" });
        }}
        onDeletePermanent={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          void runWithStepUp(`Hapus Permanen ${target.nama}`, () => {
            persistUsersAndAudit(
              users.filter((u) => u.id !== target.id),
              {
                aksi: "Menghapus akun secara permanen",
                target: `${target.nama} (${target.id})`,
                sebelum: target.status,
                sesudah: "Dihapus Permanen",
              }
            );
            setDeleteTarget(null);
            showToast({
              message: `Akun ${target.nama} dihapus permanen.`,
              tone: "warning",
            });
          });
        }}
      />

      <PartnerVerifyModal
        user={verifyTarget}
        onClose={() => setVerifyTarget(null)}
        onApprove={() => {
          if (!verifyTarget) return;
          const target = verifyTarget;
          const nextList = users.map((u) =>
            u.id === target.id
              ? {
                  ...u,
                  status: "Aktif" as const,
                  dokumenCatatan: "Disetujui oleh verifikator admin.",
                  riwayatPerubahan: [
                    ...u.riwayatPerubahan,
                    {
                      waktu: formatWibTimeNow(),
                      oleh: profile.displayName || "Admin",
                      keterangan: "Verifikasi mitra disetujui",
                    },
                  ],
                }
              : u
          );
          persistUsersAndAudit(nextList, {
            aksi: "Menyetujui verifikasi mitra",
            target: `${target.nama} (${target.id})`,
            sebelum: target.status,
            sesudah: "Aktif",
          });
          setVerifyTarget(null);
          showToast({ message: `${target.nama} resmi terverifikasi.`, tone: "success" });
        }}
        onReject={(reason) => {
          if (!verifyTarget) return;
          const target = verifyTarget;
          const nextList = users.map((u) =>
            u.id === target.id
              ? {
                  ...u,
                  status: "Ditangguhkan" as const,
                  dokumenCatatan: `Ditolak: ${reason}`,
                  riwayatPerubahan: [
                    ...u.riwayatPerubahan,
                    {
                      waktu: formatWibTimeNow(),
                      oleh: profile.displayName || "Admin",
                      keterangan: `Verifikasi mitra ditolak: ${reason}`,
                    },
                  ],
                }
              : u
          );
          persistUsersAndAudit(nextList, {
            aksi: "Menolak verifikasi mitra",
            target: `${target.nama} (${target.id})`,
            sebelum: target.status,
            sesudah: `Ditangguhkan (${reason})`,
          });
          setVerifyTarget(null);
          showToast({ message: `Pengajuan ${target.nama} ditolak.`, tone: "warning" });
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(pdpTarget)}
        onCancel={() => setPdpTarget(null)}
        onConfirm={() => {
          if (!pdpTarget) return;
          const target = pdpTarget;
          const nextList = users.map((u) =>
            u.id === target.id
              ? {
                  ...u,
                  nama: `Pengguna Anonim (${target.id})`,
                  email: `anonim-${target.id.toLowerCase()}@pdp.local`,
                  telepon: "+62000000000",
                  status: "Nonaktif" as const,
                  pdpStatus: "anonymized" as const,
                }
              : u
          );
          persistUsersAndAudit(nextList, {
            aksi: "Memproses penghapusan data pribadi (UU PDP)",
            target: `${target.nama} (${target.id})`,
            sebelum: "Data Pribadi Aktif",
            sesudah: "Dianonimkan sesuai UU PDP",
          });
          setPdpTarget(null);
          showToast({
            message: "Permintaan penghapusan data (UU PDP) telah diproses & dicatat.",
            tone: "success",
          });
        }}
        title="Proses Penghapusan Data (UU PDP)?"
        description={`Data pribadi "${pdpTarget?.nama ?? ""}" akan dianonimkan sesuai UU No. 27 Tahun 2022 dengan tetap menjaga integritas statistik & jejak audit.`}
        confirmLabel="Anonimkan Data (UU PDP)"
        variant="danger"
      />

      <UserProfileDrawer
        user={profileUser}
        auditEntries={auditEntries}
        actorName={profile.displayName || "Admin"}
        onClose={() => setProfileUserId(null)}
        onUpdateUser={(userId, patch, auditAction, beforeVal, afterVal) => {
          const target = users.find((u) => u.id === userId);
          if (!target) return;
          const nextList = users.map((u) =>
            u.id === userId ? { ...u, ...patch } : u
          );
          persistUsersAndAudit(nextList, {
            aksi: auditAction,
            target: `${target.nama} (${target.id})`,
            sebelum: beforeVal,
            sesudah: afterVal,
          });
        }}
        onOpenEditModal={(u) => setEditTarget(u)}
        onOpenResetPassword={(u) => setResetTarget(u)}
        onOpenVerifyPartner={(u) => setVerifyTarget(u)}
        onOpenDeleteUser={(u) => setDeleteTarget(u)}
        onOpenPdpDelete={(u) => setPdpTarget(u)}
        onLogSensitiveReveal={(u) => {
          persistUsersAndAudit(users, {
            aksi: "Membuka data sensitif pengguna (unmask)",
            target: `${u.nama} (${u.id})`,
            sebelum: "Dimasking",
            sesudah: "Ditampilkan sementara",
          });
        }}
      />

      {/* Menu Header ⋯ Lainnya */}
      <GlassPopover
        isOpen={headerMoreOpen}
        onClose={() => setHeaderMoreOpen(false)}
        anchorRect={headerMoreAnchor}
        align="right"
        widthClass="w-56"
      >
        <div className="space-y-1 text-[12px]">
          {can("pengguna:tambah") ? (
            <button
              type="button"
              onClick={() => {
                setHeaderMoreOpen(false);
                setImportRows([]);
                setImportOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-muted" />
              Impor CSV
            </button>
          ) : null}
          {can("pengguna:ekspor") ? (
            <button
              type="button"
              onClick={() => {
                setHeaderMoreOpen(false);
                void runWithStepUp("Ekspor Data Pengguna", () =>
                  exportCsv(filteredUsers, "pengguna-sirkula.csv")
                );
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-muted" />
              Ekspor CSV
            </button>
          ) : null}
          {can("pengguna:lihat_kontak_penuh") ? (
            <button
              type="button"
              onClick={() => {
                setHeaderMoreOpen(false);
                setRevealContacts((v) => !v);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              {revealContacts ? (
                <EyeOff className="h-3.5 w-3.5 text-muted" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-muted" />
              )}
              {revealContacts ? "Sembunyikan Kontak" : "Tampilkan Kontak"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              setHeaderMoreOpen(false);
              setColAnchor(headerMoreAnchor ?? e.currentTarget.getBoundingClientRect());
              setColOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted" />
            Atur Kolom Tabel
          </button>
        </div>
      </GlassPopover>

      {/* Mobile 360 Filter Sheet */}
      <GlassDrawer
        isOpen={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        side="right"
        title="Filter Pengguna"
        widthClass="w-full sm:w-[360px]"
      >
        <div className="p-4 space-y-3 text-[12px]">
          <div>
            <label className="mb-1 block font-medium text-ink">Peran</label>
            <GlassSelect
              ariaLabel="Filter peran mobile"
              value={roleFilter}
              onChange={(v) => {
                setRoleFilter(v as "all" | UserRoleLabel);
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "Semua peran" },
                { value: "Relawan", label: "Relawan" },
                { value: "Mitra Usaha", label: "Mitra Usaha" },
                { value: "Kurator", label: "Kurator" },
                { value: "Editor", label: "Editor" },
                { value: "Admin", label: "Admin" },
              ]}
              className="h-[36px] w-full"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-ink">Status</label>
            <GlassSelect
              ariaLabel="Filter status mobile"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v as "all" | UserAccountStatus);
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "Semua status" },
                { value: "Aktif", label: "Aktif" },
                { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
                { value: "Ditangguhkan", label: "Ditangguhkan" },
                { value: "Nonaktif", label: "Nonaktif" },
              ]}
              className="h-[36px] w-full"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-ink">Wilayah</label>
            <WilayahPicker
              mode="multi"
              selectedProvinceCodes={provinceFilterCodes}
              onChangeProvinces={(codes) => {
                setProvinceFilterCodes(codes);
                setCurrentPage(1);
              }}
              placeholder="Semua wilayah"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium text-ink">2FA</label>
            <GlassSelect
              ariaLabel="Filter 2FA mobile"
              value={twoFaFilter}
              onChange={(v) => {
                setTwoFaFilter(v as "all" | "active" | "inactive");
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "2FA: Semua" },
                { value: "active", label: "2FA: Aktif" },
                { value: "inactive", label: "2FA: Nonaktif" },
              ]}
              className="h-[36px] w-full"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <GlassButton
              variant="outline"
              onClick={resetAllFilters}
              className="h-[38px] flex-1 text-[12px]"
            >
              Reset filter
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => setMobileFilterOpen(false)}
              className="h-[38px] flex-1 text-[12px]"
            >
              Terapkan ({filteredUsers.length})
            </GlassButton>
          </div>
        </div>
      </GlassDrawer>

      {/* Mobile Floating Action Button (44px) */}
      {can("pengguna:tambah") ? (
        <GlassButton
          variant="primary"
          onClick={() => setAddOpen(true)}
          aria-label="Tambah akun pengguna"
          className="fixed bottom-4 right-4 z-30 h-11 rounded-full px-4 shadow-lg md:hidden"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Akun</span>
        </GlassButton>
      ) : null}

      <GlassPopover
        isOpen={colOpen}
        onClose={() => setColOpen(false)}
        anchorRect={colAnchor}
        align="left"
        title="Kolom Tabel Pengguna"
        widthClass="w-52"
      >
        <div className="space-y-1.5 text-[12px]">
          {(
            [
              { key: "wilayah", label: "Wilayah" },
              { key: "kontribusi", label: "Kontribusi" },
              { key: "twoFa", label: "Status 2FA" },
              { key: "terakhirAktif", label: "Terakhir Aktif" },
            ] as const
          ).map((col) => (
            <label
              key={col.key}
              className="flex items-center justify-between py-1 cursor-pointer"
            >
              <span className="text-ink">{col.label}</span>
              <input
                type="checkbox"
                checked={visibleCols[col.key]}
                onChange={() =>
                  setVisibleCols((prev) => ({
                    ...prev,
                    [col.key]: !prev[col.key],
                  }))
                }
                className="h-4 w-4 accent-[#1E6B43]"
              />
            </label>
          ))}
        </div>
      </GlassPopover>

      <GlassModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        maxWidthClass="max-w-lg"
        title="Impor Pengguna dari CSV (Mode Demo)"
        description="Format kolom: nama,email,telepon,peran. Pratinjau dan validasi otomatis sebelum disimpan."
      >
        <div className="space-y-3 text-[12px]">
          <input
            type="file"
            accept=".csv,text/csv"
            aria-label="Pilih berkas CSV pengguna"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = () => {
                const text = String(reader.result ?? "");
                const lines = text
                  .split(/\r?\n/)
                  .map((l) => l.trim())
                  .filter(Boolean);
                const parsed = lines.slice(1).map((line, i) => {
                  const [nama = "", email = "", telepon = "", peranRaw = "Relawan"] =
                    line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
                  const validRoles: UserRoleLabel[] = [
                    "Relawan",
                    "Mitra Usaha",
                    "Kurator",
                    "Editor",
                    "Admin",
                  ];
                  const peran = validRoles.includes(peranRaw as UserRoleLabel)
                    ? (peranRaw as UserRoleLabel)
                    : "Relawan";
                  let error: string | undefined;
                  if (nama.length < 3) error = "Nama minimal 3 karakter";
                  else if (!email.includes("@")) error = "Email tidak valid";
                  return { line: i + 2, nama, email, telepon: telepon || "+6281200000000", peran, error };
                });
                setImportRows(parsed);
              };
              reader.readAsText(f);
            }}
            className="block w-full text-[12px] text-ink file:mr-3 file:rounded-[8px] file:border file:border-[var(--border)] file:bg-[var(--bg-soft)] file:px-3 file:py-1.5 file:text-[11.5px] file:font-semibold"
          />

          {importRows.length > 0 ? (
            <div className="max-h-52 overflow-y-auto rounded-[10px] border border-[var(--border)] p-2 space-y-1">
              {importRows.map((r) => (
                <div
                  key={r.line}
                  className={`flex items-center justify-between gap-2 rounded-[6px] px-2 py-1 text-[11px] ${
                    r.error
                      ? "bg-[#FEE4E2]/60 text-[#B42318]"
                      : "bg-[var(--bg-soft)] text-ink"
                  }`}
                >
                  <span className="truncate">
                    Baris {r.line}: <strong>{r.nama || "-"}</strong> ({r.email || "-"})
                  </span>
                  <span className="shrink-0 font-semibold">
                    {r.error ?? `OK • ${r.peran}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-[10px] bg-[var(--bg-soft)] p-3 text-[11.5px] text-muted">
              Contoh isi CSV: <code>nama,email,telepon,peran</code> diikuti baris data.
            </p>
          )}

          <div className="flex justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => setImportOpen(false)}
              className="h-[32px] px-3 text-[12px]"
            >
              Batal
            </GlassButton>
            <GlassButton
              variant="primary"
              disabled={importRows.filter((r) => !r.error).length === 0}
              onClick={() => {
                const validRows = importRows.filter((r) => !r.error);
                const today = new Date().toISOString().slice(0, 10);
                const created: ManagedUserRecord[] = validRows.map((r, i) => ({
                  id: `USR-${String(users.length + i + 1).padStart(3, "0")}`,
                  nama: r.nama,
                  email: r.email,
                  telepon: r.telepon,
                  peran: r.peran,
                  organisasi: "Impor CSV",
                  wilayah: "Kota Jakarta Selatan, DKI Jakarta",
                  provinceCode: "31",
                  regencyCode: "31.74",
                  resepDikirim: 0,
                  resepDisetujui: 0,
                  status: "Aktif",
                  terakhirAktif: "Baru saja",
                  tanggalDaftar: today,
                  emailTerverifikasi: true,
                  twoFaAktif: false,
                  riwayatPerubahan: [
                    {
                      waktu: formatWibTimeNow(),
                      oleh: profile.displayName || "Admin",
                      keterangan: "Diimpor melalui CSV (Mode Demo)",
                    },
                  ],
                }));
                persistUsersAndAudit([...created, ...users], {
                  aksi: `Impor CSV (${created.length} pengguna)`,
                  target: `${created.length} akun baru`,
                  sebelum: `${users.length} akun`,
                  sesudah: `${users.length + created.length} akun`,
                });
                setImportOpen(false);
                showToast({
                  message: `${created.length} pengguna berhasil diimpor.`,
                  tone: "success",
                });
              }}
              className="h-[32px] px-3 text-[12px]"
            >
              Impor ({importRows.filter((r) => !r.error).length} valid)
            </GlassButton>
          </div>
        </div>
      </GlassModal>

      <StepUpModal
        isOpen={Boolean(pendingStepUp)}
        actionLabel={pendingStepUp?.label ?? ""}
        onCancel={() => setPendingStepUp(null)}
        onVerified={() => {
          const act = pendingStepUp;
          setPendingStepUp(null);
          act?.run();
        }}
      />
    </div>
  );
}
