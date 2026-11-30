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
  MoreVertical,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { GlassPopover } from "@/components/ui/GlassPopover";
import { WilayahPicker } from "@/components/ui/WilayahPicker";
import { resolveLegacyWilayahText } from "@/lib/data/wilayah";
import { formatInternationalDisplay } from "@/lib/phone-utils";
import { UserProfileDrawer } from "@/components/features/users/UserProfileDrawer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin-store";
import { demoAuthAdapter, isStepUpValid } from "@/lib/auth/demo-adapter";
import { StepUpModal } from "@/components/features/auth/StepUpModal";
import { maskEmail, maskPhone } from "@/lib/rbac";
import { useRbac } from "@/lib/rbac/use-rbac";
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
} from "@/lib/users-data";
import {
  AddUserModal,
  DeleteUserModal,
  EditUserModal,
  PartnerVerifyModal,
  ResetPasswordModal,
} from "@/components/features/users/UserModals";

type MainTab = "users" | "audit" | "templates";
type SortField = "nama" | "kontribusi" | "tanggal";

const ITEMS_PER_PAGE = 8;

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
  const [dateFrom, setDateFrom] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("tanggal");
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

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
      if (dateFrom && u.tanggalDaftar < dateFrom) return false;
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
  }, [users, search, roleFilter, statusFilter, twoFaFilter, provinceFilterCodes, dateFrom, sortBy, sortAsc]);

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
        siapa: profile.displayName || "Admin ZeroHungry",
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
    const snap = await demoAuthAdapter.sesi();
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
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Pengguna › Manajemen Akun, Verifikasi & Privasi"
        sdgBadge={`Peran RBAC Aktif: ${role}`}
        title="Manajemen Pengguna"
        description="Kelola akun relawan, mitra usaha, kurator, editor, dan admin dengan kontrol akses RBAC, jejak audit immutable, dan kepatuhan privasi UU PDP."
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {can("pengguna:lihat_kontak_penuh") ? (
              <GlassButton
                variant="outline"
                onClick={() => setRevealContacts((v) => !v)}
                className="h-[34px] px-3 text-[12px] whitespace-nowrap"
              >
                {revealContacts ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{revealContacts ? "Samarkan Kontak" : "Tampilkan Kontak"}</span>
              </GlassButton>
            ) : null}
            {can("pengguna:ekspor") ? (
              <GlassButton
                variant="outline"
                onClick={() =>
                  void runWithStepUp("Ekspor Data Pengguna", () =>
                    exportCsv(filteredUsers, "pengguna-zerohungry.csv")
                  )
                }
                className="h-[34px] px-3 text-[12px] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Ekspor CSV</span>
              </GlassButton>
            ) : null}
            {can("pengguna:tambah") ? (
              <GlassButton
                variant="primary"
                onClick={() => setAddOpen(true)}
                className="h-[34px] px-3.5 text-[12px] whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Tambah Akun</span>
              </GlassButton>
            ) : null}
          </div>
        }
      />

      {/* Tabs Utama */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: "users" as const, label: `Daftar Pengguna (${users.length})` },
          ...(can("audit:lihat")
            ? [{ id: "audit" as const, label: `Log Audit (${auditEntries.length})` }]
            : []),
          { id: "templates" as const, label: "Templat Notifikasi" },
        ].map((t) => (
          <GlassButton
            key={t.id}
            variant={tab === t.id ? "primary" : "outline"}
            onClick={() => setTab(t.id)}
            className="h-[32px] px-3.5 text-[12px] whitespace-nowrap"
          >
            {t.label}
          </GlassButton>
        ))}
      </div>

      {tab === "users" ? (
        <div className="space-y-3">
          {/* Bar Filter & Urut */}
          <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari nama, email, organisasi, ID..."
                aria-label="Cari pengguna"
                className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[12px] text-ink"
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
                { value: "all", label: "Semua Peran" },
                { value: "Relawan", label: "Relawan" },
                { value: "Mitra Usaha", label: "Mitra Usaha" },
                { value: "Kurator", label: "Kurator" },
                { value: "Editor", label: "Editor" },
                { value: "Admin", label: "Admin" },
              ]}
            />

            <GlassSelect
              ariaLabel="Filter status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v as "all" | UserAccountStatus);
                setCurrentPage(1);
              }}
              options={[
                { value: "all", label: "Semua Status" },
                { value: "Aktif", label: "Aktif" },
                { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
                { value: "Ditangguhkan", label: "Ditangguhkan" },
                { value: "Nonaktif", label: "Nonaktif" },
              ]}
            />

            <WilayahPicker
              mode="multi"
              selectedProvinceCodes={provinceFilterCodes}
              onChangeProvinces={(codes) => {
                setProvinceFilterCodes(codes);
                setCurrentPage(1);
              }}
              placeholder="Semua Wilayah (38 Provinsi)"
            />

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter tanggal daftar mulai"
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex flex-wrap items-center gap-1.5">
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
                  { value: "inactive", label: "2FA: Belum Aktif" },
                ]}
                className="h-[30px]"
              />
              <GlassButton
                variant="outline"
                onClick={(e) => {
                  setColAnchor(e.currentTarget.getBoundingClientRect());
                  setColOpen((v) => !v);
                }}
                className="h-[30px] px-2.5 text-[11.5px]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Kolom
              </GlassButton>
              {can("pengguna:tambah") ? (
                <GlassButton
                  variant="outline"
                  onClick={() => {
                    setImportRows([]);
                    setImportOpen(true);
                  }}
                  className="h-[30px] px-2.5 text-[11.5px]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Impor CSV
                </GlassButton>
              ) : null}
            </div>
            <span className="text-[11.5px] text-muted tabular-nums">
              Menampilkan {filteredUsers.length} dari {users.length} pengguna
            </span>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#1E6B43] bg-[var(--mint-50)] px-3.5 py-2 text-[12px]">
              <span className="font-semibold text-[#1E6B43]">
                {selectedIds.length} pengguna dipilih
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {can("pengguna:ubah") ? (
                  <div className="inline-flex items-center gap-1">
                    <select
                      aria-label="Pilih peran massal"
                      value={bulkRole}
                      onChange={(e) => setBulkRole(e.target.value as UserRoleLabel)}
                      className="h-[28px] rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] px-2 text-[11px] text-ink"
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
                <GlassButton
                  variant="outline"
                  onClick={() => {
                    showToast({
                      message: `Notifikasi terkirim ke ${selectedIds.length} pengguna (Mode demo).`,
                      tone: "info",
                    });
                  }}
                  className="h-[28px] px-2.5 text-[11px]"
                >
                  Kirim Notifikasi
                </GlassButton>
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
                    Ekspor Terpilih
                  </GlassButton>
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
              </div>
            </div>
          ) : null}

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
            <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center text-[13px] text-muted">
              Tidak ada pengguna yang cocok dengan filter pencarian.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-muted">
                        <th className="py-2.5 px-3 w-8">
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
                            className="accent-[#1E6B43]"
                          />
                        </th>
                        <th className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSortBy("nama");
                              setSortAsc((v) => !v);
                            }}
                            className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                          >
                            Pengguna <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="py-2 px-3">Peran</th>
                        {visibleCols.wilayah ? <th className="py-2 px-3">Wilayah</th> : null}
                        {visibleCols.kontribusi ? (
                          <th className="py-2 px-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSortBy("kontribusi");
                                setSortAsc((v) => !v);
                              }}
                              className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                            >
                              Kontribusi <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </th>
                        ) : null}
                        {visibleCols.twoFa ? <th className="py-2 px-3">2FA</th> : null}
                        <th className="py-2 px-3">Status</th>
                        {visibleCols.terakhirAktif ? <th className="py-2 px-3">Terakhir Aktif</th> : null}
                        <th className="py-2 px-3 text-right">Aksi</th>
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
                        return (
                          <tr key={u.id} className="hover:bg-[var(--bg-soft)]/60">
                            <td className="py-2.5 px-3">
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
                                className="accent-[#1E6B43]"
                              />
                            </td>
                            <td className="py-1.5 px-3">
                              <button
                                type="button"
                                onClick={() => setProfileUserId(u.id)}
                                className="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--mint-100)] text-[10.5px] font-bold text-[#1E6B43]">
                                  {u.nama
                                    .split(" ")
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join("")}
                                </span>
                                <div className="min-w-0 max-w-[230px]">
                                  <p
                                    className="font-semibold text-ink group-hover:text-[#1E6B43] group-hover:underline truncate leading-tight"
                                    title={u.nama}
                                  >
                                    {u.nama}
                                  </p>
                                  <p
                                    className="text-[10.5px] text-muted truncate leading-tight"
                                    title={`${displayEmail} • ${displayPhone}`}
                                  >
                                    {displayEmail} &bull; {displayPhone}
                                  </p>
                                </div>
                              </button>
                            </td>
                            <td className="py-1.5 px-3 font-medium text-ink whitespace-nowrap">
                              {u.peran}
                            </td>
                            {visibleCols.wilayah ? (
                              <td className="py-1.5 px-3 text-muted max-w-[160px] truncate" title={u.wilayah}>
                                {u.wilayah}
                              </td>
                            ) : null}
                            {visibleCols.kontribusi ? (
                              <td className="py-1.5 px-3 tabular-nums text-ink whitespace-nowrap">
                                {u.resepDikirim} / {u.resepDisetujui} disetujui
                              </td>
                            ) : null}
                            {visibleCols.twoFa ? (
                              <td className="py-1.5 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    u.twoFaAktif
                                      ? "bg-[var(--mint-100)] text-[#1E6B43]"
                                      : "bg-[var(--bg-soft)] text-muted"
                                  }`}
                                >
                                  {u.twoFaAktif ? "Aktif" : "Nonaktif"}
                                </span>
                              </td>
                            ) : null}
                            <td className="py-1.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  STATUS_BADGE_STYLE[u.status]
                                }`}
                              >
                                {u.status}
                              </span>
                            </td>
                            {visibleCols.terakhirAktif ? (
                              <td className="py-1.5 px-3 text-muted whitespace-nowrap">
                                {u.terakhirAktif}
                              </td>
                            ) : null}
                            <td className="py-1.5 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <GlassButton
                                  variant="outline"
                                  onClick={() => setProfileUserId(u.id)}
                                  className="h-[28px] px-2.5 text-[11px]"
                                >
                                  Profil
                                </GlassButton>
                                <GlassButton
                                  variant="icon"
                                  aria-label={`Opsi ${u.nama}`}
                                  onClick={(e) => {
                                    setMenuTarget(u);
                                    setMenuAnchor(e.currentTarget.getBoundingClientRect());
                                  }}
                                  className="h-[28px] w-[28px]"
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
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
                      <span>
                        {u.resepDikirim}/{u.resepDisetujui} resep
                      </span>
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      {can("pengguna:ubah") ? (
                        <GlassButton
                          variant="outline"
                          onClick={() => setEditTarget(u)}
                          className="h-[30px] px-3 text-[11px]"
                        >
                          Ubah
                        </GlassButton>
                      ) : null}
                      <GlassButton
                        variant="outline"
                        onClick={(e) => {
                          setMenuTarget(u);
                          setMenuAnchor(e.currentTarget.getBoundingClientRect());
                        }}
                        className="h-[30px] px-2.5 text-[11px]"
                      >
                        Opsi &hellip;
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
