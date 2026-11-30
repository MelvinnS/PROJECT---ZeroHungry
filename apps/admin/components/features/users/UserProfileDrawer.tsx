"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Award,
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  History,
  KeyRound,
  LogOut,
  Mail,
  MoreHorizontal,
  Send,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPopover } from "@/components/ui/GlassPopover";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { WilayahPicker } from "@/components/ui/WilayahPicker";
import { useToast } from "@/components/ui/ToastProvider";
import {
  formatWilayahLabel,
  resolveLegacyWilayahText,
  type WilayahSelection,
} from "@/lib/data/wilayah";
import { formatInternationalDisplay } from "@/lib/phone-utils";
import { maskEmail, maskPhone } from "@/lib/rbac";
import { useRbac } from "@/lib/rbac/use-rbac";
import {
  formatWibTimeNow,
  type ImmutableUserAuditEntry,
  type ManagedUserRecord,
  type UserAccountStatus,
  type UserRoleLabel,
} from "@/lib/users-data";

type DrawerTab =
  | "identitas"
  | "akses"
  | "kontribusi"
  | "keamanan"
  | "catatan";

const ROLE_EFFECTIVE_PERMS: Record<UserRoleLabel, string[]> = {
  Admin: [
    "Kelola seluruh pengguna & peran",
    "Lihat kontak penuh & ekspor data",
    "Moderasi resep, bahan & peta kuliner",
    "Kelola log audit & permintaan UU PDP",
  ],
  Kurator: [
    "Kurasi & setujui resep komunitas",
    "Verifikasi dokumen mitra usaha",
    "Kelola database bahan & peta kuliner",
  ],
  Editor: [
    "Sunting artikel & video edukasi",
    "Kelola peta kuliner & olahan khas",
  ],
  "Mitra Usaha": [
    "Unggah stok pangan surplus",
    "Kirim resep olahan & laporan penyelamatan",
  ],
  Relawan: [
    "Kirim resep penyelamatan pangan",
    "Ikut tantangan & kumpulkan lencana",
  ],
};

const STATUS_BADGE: Record<UserAccountStatus, string> = {
  Aktif: "bg-[var(--mint-100)] text-[#1E6B43]",
  "Menunggu Verifikasi":
    "bg-[#FEF3C7] text-[#92400E] dark:bg-[#78350F]/40 dark:text-[#FDE68A]",
  Ditangguhkan:
    "bg-[#FEE4E2] text-[#B42318] dark:bg-[#7F1D1D]/40 dark:text-[#FCA5A5]",
  Nonaktif: "bg-[var(--bg-soft)] text-muted border border-[var(--border)]",
};

interface UserProfileDrawerProps {
  user: ManagedUserRecord | null;
  auditEntries: ImmutableUserAuditEntry[];
  actorName: string;
  onClose: () => void;
  onUpdateUser: (
    userId: string,
    patch: Partial<ManagedUserRecord>,
    auditAction: string,
    beforeVal: string,
    afterVal: string
  ) => void;
  onOpenEditModal: (user: ManagedUserRecord) => void;
  onOpenResetPassword: (user: ManagedUserRecord) => void;
  onOpenVerifyPartner: (user: ManagedUserRecord) => void;
  onOpenDeleteUser: (user: ManagedUserRecord) => void;
  onOpenPdpDelete: (user: ManagedUserRecord) => void;
  onLogSensitiveReveal: (user: ManagedUserRecord) => void;
}

export function UserProfileDrawer({
  user,
  auditEntries,
  actorName,
  onClose,
  onUpdateUser,
  onOpenEditModal,
  onOpenResetPassword,
  onOpenVerifyPartner,
  onOpenDeleteUser,
  onOpenPdpDelete,
  onLogSensitiveReveal,
}: UserProfileDrawerProps) {
  const { showToast } = useToast();
  const { can } = useRbac();

  const [tab, setTab] = useState<DrawerTab>("identitas");
  const [revealed, setRevealed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreAnchor, setMoreAnchor] = useState<DOMRect | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendDuration, setSuspendDuration] = useState("7 hari");

  // Identity inline edit state
  const [prevUserId, setPrevUserId] = useState<string | null>(null);
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [nama, setNama] = useState("");
  const [namaTampilan, setNamaTampilan] = useState("");
  const [email, setEmail] = useState("");
  const [telepon, setTelepon] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState<
    "Laki-laki" | "Perempuan" | "Tidak disebutkan"
  >("Tidak disebutkan");
  const [organisasi, setOrganisasi] = useState("");
  const [bio, setBio] = useState("");
  const [wilayahSel, setWilayahSel] = useState<WilayahSelection>({
    provinceCode: "",
    regencyCode: "",
    districtCode: "",
  });

  // Security sessions simulation
  const [sessionsCleared, setSessionsCleared] = useState(false);

  // Admin notes & audit filter
  const [noteInput, setNoteInput] = useState("");
  const [auditQuery, setAuditQuery] = useState("");

  if (user && user.id !== prevUserId) {
    setPrevUserId(user.id);
    setTab("identitas");
    setRevealed(false);
    setEditingIdentity(false);
    setSuspendOpen(false);
    setSessionsCleared(false);
    setNama(user.nama);
    setNamaTampilan(user.namaTampilan ?? user.nama.split(" ")[0] ?? "");
    setEmail(user.email);
    setTelepon(user.telepon);
    setTanggalLahir(user.tanggalLahir ?? "");
    setJenisKelamin(user.jenisKelamin ?? "Tidak disebutkan");
    setOrganisasi(user.organisasi);
    setBio(user.bio ?? "");
    setWilayahSel(
      user.provinceCode
        ? {
            provinceCode: user.provinceCode,
            regencyCode: user.regencyCode ?? "",
            districtCode: user.districtCode ?? "",
          }
        : resolveLegacyWilayahText(user.wilayah)
    );
  }
  if (!user && prevUserId !== null) {
    setPrevUserId(null);
  }

  const userAudits = useMemo(() => {
    if (!user) return [];
    const q = auditQuery.trim().toLowerCase();
    return auditEntries.filter((a) => {
      const matchUser =
        a.target.includes(user.id) ||
        a.target.toLowerCase().includes(user.nama.toLowerCase());
      if (!matchUser) return false;
      if (!q) return true;
      return `${a.aksi} ${a.siapa} ${a.sebelum} ${a.sesudah}`
        .toLowerCase()
        .includes(q);
    });
  }, [auditEntries, user, auditQuery]);

  if (!user) return null;

  const canReveal = can("pengguna:lihat_kontak_penuh");
  const shownEmail = revealed && canReveal ? user.email : maskEmail(user.email);
  const shownPhone =
    revealed && canReveal
      ? formatInternationalDisplay(user.telepon)
      : maskPhone(user.telepon);

  const initials = user.nama
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const resepDitolak = Math.max(0, user.resepDikirim - user.resepDisetujui);

  const exportPersonalData = (fmt: "json" | "csv") => {
    const payload = {
      id: user.id,
      nama: user.nama,
      namaTampilan: user.namaTampilan ?? "",
      email: shownEmail,
      telepon: shownPhone,
      peran: user.peran,
      status: user.status,
      organisasi: user.organisasi,
      wilayah: user.wilayah,
      provinceCode: user.provinceCode ?? "",
      regencyCode: user.regencyCode ?? "",
      tanggalDaftar: user.tanggalDaftar,
      terakhirAktif: user.terakhirAktif,
      resepDikirim: user.resepDikirim,
      resepDisetujui: user.resepDisetujui,
      penyelamatanKg: user.penyelamatanKg ?? 0,
      pdpStatus: user.pdpStatus ?? "none",
    };

    const content =
      fmt === "json"
        ? JSON.stringify(payload, null, 2)
        : [
            Object.keys(payload).join(","),
            Object.values(payload)
              .map((v) => `"${String(v).replace(/"/g, '""')}"`)
              .join(","),
          ].join("\n");

    const blob = new Blob([content], {
      type:
        fmt === "json"
          ? "application/json;charset=utf-8;"
          : "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-pribadi-${user.id.toLowerCase()}.${fmt}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({
      message: `Data pribadi ${user.nama} diekspor (${fmt.toUpperCase()}).`,
      tone: "success",
    });
  };

  const exportUserAuditCsv = () => {
    const header = ["Waktu", "Aktor", "Aksi", "Sebelum", "Sesudah"];
    const rows = userAudits.map((a) => [
      a.waktu,
      a.siapa,
      a.aksi,
      a.sebelum,
      a.sesudah,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `log-audit-${user.id.toLowerCase()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({ message: "Log audit pengguna diekspor ke CSV.", tone: "success" });
  };

  const handleSaveIdentity = () => {
    const label = formatWilayahLabel(wilayahSel);
    onUpdateUser(
      user.id,
      {
        nama: nama.trim() || user.nama,
        namaTampilan: namaTampilan.trim(),
        email: email.trim() || user.email,
        telepon: telepon || user.telepon,
        tanggalLahir: tanggalLahir || undefined,
        jenisKelamin,
        organisasi: organisasi.trim() || user.organisasi,
        bio: bio.trim(),
        wilayah: wilayahSel.provinceCode ? label : user.wilayah,
        provinceCode: wilayahSel.provinceCode || user.provinceCode,
        regencyCode: wilayahSel.regencyCode || user.regencyCode,
        districtCode: wilayahSel.districtCode || user.districtCode,
      },
      "Memperbarui profil identitas pengguna",
      user.wilayah,
      wilayahSel.provinceCode ? label : user.wilayah
    );
    setEditingIdentity(false);
    showToast({ message: "Perubahan identitas disimpan.", tone: "success" });
  };

  const handleAddNote = () => {
    const text = noteInput.trim();
    if (text.length < 3) return;
    const nextNotes = [
      {
        id: `NOTE-${Date.now()}`,
        waktu: formatWibTimeNow(),
        oleh: actorName,
        isi: text,
      },
      ...(user.catatanAdmin ?? []),
    ];
    onUpdateUser(
      user.id,
      { catatanAdmin: nextNotes },
      "Menambah catatan internal admin",
      "-",
      text.slice(0, 60)
    );
    setNoteInput("");
    showToast({ message: "Catatan internal ditambahkan.", tone: "success" });
  };

  return (
    <GlassDrawer
      isOpen={Boolean(user)}
      onClose={onClose}
      side="right"
      widthClass="w-full sm:w-[560px] max-w-full"
      title={`Profil Pengguna • ${user.id}`}
      subtitle={`Bergabung ${user.tanggalDaftar} • Terakhir aktif ${user.terakhirAktif}`}
    >
      <div className="flex h-full flex-col">
        {/* Header Profil */}
        <div className="border-b border-[var(--border)] bg-[var(--bg-soft)]/50 px-4 py-3.5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[var(--mint-100)] flex items-center justify-center text-[15px] font-bold text-[#14532D]">
              {user.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.avatarUrl}
                  alt={user.nama}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-[15px] font-bold text-ink truncate">
                  {user.nama}
                </h3>
                <span className="inline-flex h-[22px] items-center rounded-full bg-[var(--bg-card)] border border-[var(--border)] px-2 text-[11px] font-semibold text-ink">
                  {user.peran}
                </span>
                <span
                  className={`inline-flex h-[22px] items-center rounded-full px-2 text-[11px] font-semibold ${STATUS_BADGE[user.status]}`}
                >
                  {user.status}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-muted truncate">
                {user.organisasi} &bull; {user.wilayah}
              </p>
            </div>
          </div>

          {/* Aksi Cepat */}
          <div className="flex flex-wrap items-center gap-1.5">
            {can("pengguna:ubah") ? (
              <GlassButton
                variant="outline"
                onClick={() => onOpenEditModal(user)}
                className="h-[30px] px-2.5 text-[11.5px]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Ubah
              </GlassButton>
            ) : null}
            {can("pengguna:reset_sandi") ? (
              <GlassButton
                variant="outline"
                onClick={() => onOpenResetPassword(user)}
                className="h-[30px] px-2.5 text-[11.5px]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Reset Sandi
              </GlassButton>
            ) : null}
            {can("pengguna:nonaktifkan") ? (
              <GlassButton
                variant="outline"
                onClick={() => {
                  const nextStatus: UserAccountStatus =
                    user.status === "Nonaktif" ? "Aktif" : "Nonaktif";
                  onUpdateUser(
                    user.id,
                    { status: nextStatus },
                    nextStatus === "Nonaktif"
                      ? "Menonaktifkan akun"
                      : "Mengaktifkan akun",
                    user.status,
                    nextStatus
                  );
                  showToast({
                    message: `Status ${user.nama} diubah menjadi ${nextStatus}.`,
                    tone: "info",
                  });
                }}
                className="h-[30px] px-2.5 text-[11.5px]"
              >
                <Ban className="h-3.5 w-3.5" />
                {user.status === "Nonaktif" ? "Aktifkan" : "Nonaktifkan"}
              </GlassButton>
            ) : null}
            <GlassButton
              variant="icon"
              aria-label="Aksi lainnya"
              onClick={(e) => {
                setMoreAnchor(e.currentTarget.getBoundingClientRect());
                setMoreOpen((v) => !v);
              }}
              className="h-[30px] w-[30px]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </GlassButton>
          </div>

          {suspendOpen ? (
            <div className="rounded-[10px] border border-[#F59E0B]/40 bg-[var(--bg-card)] p-2.5 space-y-2 text-[12px]">
              <p className="font-semibold text-[#92400E] dark:text-[#FDE68A]">
                Tangguhkan Akun (Mode Demo)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Alasan penangguhan..."
                  className="sm:col-span-2 h-[32px] rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                />
                <select
                  value={suspendDuration}
                  onChange={(e) => setSuspendDuration(e.target.value)}
                  className="h-[32px] rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2 text-[12px] text-ink"
                >
                  <option value="3 hari">3 hari</option>
                  <option value="7 hari">7 hari</option>
                  <option value="30 hari">30 hari</option>
                  <option value="Permanen">Hingga ditinjau</option>
                </select>
              </div>
              <div className="flex justify-end gap-1.5">
                <GlassButton
                  variant="outline"
                  onClick={() => setSuspendOpen(false)}
                  className="h-[28px] px-2.5 text-[11px]"
                >
                  Batal
                </GlassButton>
                <GlassButton
                  variant="primary"
                  onClick={() => {
                    if (suspendReason.trim().length < 4) {
                      showToast({
                        message: "Isi alasan penangguhan minimal 4 karakter.",
                        tone: "warning",
                      });
                      return;
                    }
                    onUpdateUser(
                      user.id,
                      { status: "Ditangguhkan" },
                      `Menangguhkan akun (${suspendDuration}): ${suspendReason.trim()}`,
                      user.status,
                      "Ditangguhkan"
                    );
                    setSuspendOpen(false);
                    setSuspendReason("");
                    showToast({
                      message: `Akun ${user.nama} ditangguhkan (${suspendDuration}).`,
                      tone: "warning",
                    });
                  }}
                  className="h-[28px] px-2.5 text-[11px]"
                >
                  Konfirmasi Tangguhkan
                </GlassButton>
              </div>
            </div>
          ) : null}
        </div>

        {/* 5 Tab */}
        <div
          role="tablist"
          aria-label="Tab profil pengguna"
          className="flex gap-1 overflow-x-auto border-b border-[var(--border)] px-4 pt-2 admin-thin-scroll"
        >
          {(
            [
              { id: "identitas", label: "Identitas", icon: User },
              { id: "akses", label: "Peran & Akses", icon: Shield },
              { id: "kontribusi", label: "Kontribusi", icon: Award },
              { id: "keamanan", label: "Aktivitas", icon: Activity },
              { id: "catatan", label: "Catatan", icon: History },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex h-[34px] shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? "border-[#1E6B43] text-[#1E6B43] dark:text-[#9BF5A8]"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Konten Tab */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 admin-thin-scroll">
          {tab === "identitas" ? (
            <div className="space-y-3">
              {/* Avatar besar + tombol unmask */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[var(--mint-100)] flex items-center justify-center text-[16px] font-bold text-[#14532D]">
                    {user.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={user.avatarUrl}
                        alt={user.nama}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <label className="inline-flex h-[30px] items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-[11.5px] font-semibold text-ink cursor-pointer hover:bg-[var(--mint-50)]">
                    <Upload className="h-3.5 w-3.5" />
                    Unggah Avatar
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => {
                          onUpdateUser(
                            user.id,
                            { avatarUrl: String(r.result ?? "") },
                            "Memperbarui avatar pengguna",
                            "-",
                            "Foto baru"
                          );
                          showToast({
                            message: "Avatar pengguna diperbarui.",
                            tone: "success",
                          });
                        };
                        r.readAsDataURL(f);
                      }}
                    />
                  </label>
                </div>

                {canReveal ? (
                  <GlassButton
                    variant="outline"
                    onClick={() => {
                      if (!revealed) {
                        onLogSensitiveReveal(user);
                      }
                      setRevealed((v) => !v);
                    }}
                    className="h-[30px] px-2.5 text-[11.5px]"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Sembunyikan
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Tampilkan Data Sensitif
                      </>
                    )}
                  </GlassButton>
                ) : (
                  <span className="text-[11px] text-muted">
                    Data sensitif dimasking
                  </span>
                )}
              </div>

              {editingIdentity ? (
                <div className="space-y-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Nama Tampilan
                      </label>
                      <input
                        type="text"
                        value={namaTampilan}
                        onChange={(e) => setNamaTampilan(e.target.value)}
                        className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Email
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Telepon
                      </label>
                      <PhoneInput
                        value={telepon}
                        onChange={(e164) => setTelepon(e164)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Tanggal Lahir (Opsional)
                      </label>
                      <input
                        type="date"
                        value={tanggalLahir}
                        onChange={(e) => setTanggalLahir(e.target.value)}
                        className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-ink">
                        Jenis Kelamin (Opsional)
                      </label>
                      <select
                        value={jenisKelamin}
                        onChange={(e) =>
                          setJenisKelamin(
                            e.target.value as
                              | "Laki-laki"
                              | "Perempuan"
                              | "Tidak disebutkan"
                          )
                        }
                        className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                      >
                        <option value="Tidak disebutkan">Tidak disebutkan</option>
                        <option value="Perempuan">Perempuan</option>
                        <option value="Laki-laki">Laki-laki</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">
                      Alamat Wilayah (Kode Kemendagri)
                    </label>
                    <WilayahPicker
                      mode="single"
                      value={wilayahSel}
                      onChange={setWilayahSel}
                      showRegency
                      showDistrict
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">
                      Organisasi / Komunitas
                    </label>
                    <input
                      type="text"
                      value={organisasi}
                      onChange={(e) => setOrganisasi(e.target.value)}
                      className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-ink">
                      Bio
                    </label>
                    <textarea
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] p-2 text-[12px] text-ink"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <GlassButton
                      variant="outline"
                      onClick={() => setEditingIdentity(false)}
                      className="h-[32px] px-3 text-[12px]"
                    >
                      Batal
                    </GlassButton>
                    <GlassButton
                      variant="primary"
                      onClick={handleSaveIdentity}
                      className="h-[32px] px-3 text-[12px]"
                    >
                      Simpan Perubahan
                    </GlassButton>
                  </div>
                </div>
              ) : (
                <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-ink">Detail Identitas</p>
                    {can("pengguna:ubah") ? (
                      <button
                        type="button"
                        onClick={() => setEditingIdentity(true)}
                        className="text-[11.5px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                      >
                        Sunting Identitas
                      </button>
                    ) : null}
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <dt className="text-[11px] text-muted">Nama Lengkap</dt>
                      <dd className="font-medium text-ink">{user.nama}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">Nama Tampilan</dt>
                      <dd className="font-medium text-ink">
                        {user.namaTampilan || "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">Email</dt>
                      <dd className="flex items-center gap-1.5 font-medium text-ink break-all">
                        <span>{shownEmail}</span>
                        {user.emailTerverifikasi ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]"
                            aria-label="Email terverifikasi"
                          />
                        ) : null}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">Telepon</dt>
                      <dd className="font-medium text-ink tabular-nums">
                        {shownPhone}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">Wilayah</dt>
                      <dd className="font-medium text-ink">
                        {user.wilayah}
                        {user.provinceCode ? (
                          <span className="ml-1 text-[10.5px] text-muted">
                            (Kode {user.regencyCode || user.provinceCode})
                          </span>
                        ) : null}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">
                        Organisasi / Komunitas
                      </dt>
                      <dd className="font-medium text-ink">{user.organisasi}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">
                        Tanggal Lahir / Gender
                      </dt>
                      <dd className="font-medium text-ink">
                        {user.tanggalLahir || "-"} &bull;{" "}
                        {user.jenisKelamin || "Tidak disebutkan"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-muted">Bio</dt>
                      <dd className="text-[var(--text-2)]">
                        {user.bio || "-"}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          ) : tab === "akses" ? (
            <div className="space-y-3 text-[12px]">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-muted">Peran Aktif</p>
                    <p className="text-[14px] font-bold text-ink">{user.peran}</p>
                  </div>
                  <span
                    className={`inline-flex h-[24px] items-center rounded-full px-2.5 text-[11px] font-semibold ${
                      user.twoFaAktif
                        ? "bg-[var(--mint-100)] text-[#1E6B43]"
                        : "bg-[#FEF3C7] text-[#92400E]"
                    }`}
                  >
                    2FA: {user.twoFaAktif ? "Aktif (TOTP)" : "Belum Aktif"}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-muted mb-1.5">
                    Izin Efektif
                  </p>
                  <ul className="space-y-1">
                    {ROLE_EFFECTIVE_PERMS[user.peran].map((perm) => (
                      <li
                        key={perm}
                        className="flex items-center gap-1.5 text-[12px] text-ink"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]" />
                        {perm}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <p className="font-semibold text-ink">Riwayat Perubahan Peran</p>
                {user.riwayatPerubahan.length === 0 ? (
                  <p className="text-muted">Belum ada perubahan peran.</p>
                ) : (
                  <ul className="space-y-2">
                    {user.riwayatPerubahan
                      .slice()
                      .reverse()
                      .map((h, i) => (
                        <li
                          key={i}
                          className="rounded-[8px] bg-[var(--bg-soft)] p-2.5 text-[11.5px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ink">
                              {h.oleh}
                            </span>
                            <span className="text-[10.5px] text-muted">
                              {h.waktu}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[var(--text-2)]">
                            {h.keterangan}
                          </p>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            </div>
          ) : tab === "kontribusi" ? (
            <div className="space-y-3 text-[12px]">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
                  <p className="text-[11px] text-muted">Resep Dikirim</p>
                  <p className="mt-0.5 text-[19px] font-bold text-ink tabular-nums">
                    {user.resepDikirim}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
                  <p className="text-[11px] text-muted">Disetujui / Ditolak</p>
                  <p className="mt-0.5 text-[19px] font-bold text-[#1E6B43] tabular-nums">
                    {user.resepDisetujui} / {resepDitolak}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3">
                  <p className="text-[11px] text-muted">Penyelamatan</p>
                  <p className="mt-0.5 text-[19px] font-bold text-ink tabular-nums">
                    {(user.penyelamatanKg ?? 24.5).toLocaleString("id-ID")} kg
                  </p>
                </div>
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <p className="font-semibold text-ink">Lencana Aktif</p>
                <div className="flex flex-wrap gap-1.5">
                  {(user.lencana ?? ["Sahabat Pangan"]).map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex h-[24px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2.5 text-[11px] font-semibold text-[#14532D] dark:text-[#9BF5A8]"
                    >
                      <Award className="h-3 w-3" />
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              {user.peran === "Mitra Usaha" || user.nib ? (
                <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink">
                      Dokumen Legalitas Mitra
                    </p>
                    <GlassButton
                      variant="outline"
                      onClick={() => onOpenVerifyPartner(user)}
                      className="h-[28px] px-2.5 text-[11px]"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Tinjau & Verifikasi
                    </GlassButton>
                  </div>
                  <div className="rounded-[8px] bg-[var(--bg-soft)] p-2.5 space-y-1 text-[11.5px]">
                    <p>
                      <span className="text-muted">NIB:</span>{" "}
                      <strong className="text-ink tabular-nums">
                        {user.nib || "-"}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted">Sertifikat:</span>{" "}
                      <strong className="text-ink">
                        {user.sertifikat || "-"}
                      </strong>
                    </p>
                    <p className="text-muted">
                      {user.dokumenCatatan || "Belum ada catatan verifikasi."}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : tab === "keamanan" ? (
            <div className="space-y-3 text-[12px]">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">
                      Sesi Aktif{" "}
                      <span className="ml-1 rounded-full bg-[var(--mint-100)] px-2 py-0.5 text-[10px] font-semibold text-[#1E6B43]">
                        Simulasi
                      </span>
                    </p>
                    <p className="text-[11px] text-muted">
                      Data sesi disimulasikan di Mode Demo tanpa server.
                    </p>
                  </div>
                  <GlassButton
                    variant="outline"
                    disabled={sessionsCleared}
                    onClick={() => {
                      setSessionsCleared(true);
                      onUpdateUser(
                        user.id,
                        {},
                        "Mengeluarkan semua sesi aktif (Simulasi)",
                        "2 sesi aktif",
                        "0 sesi aktif"
                      );
                      showToast({
                        message: `Semua sesi ${user.nama} dikeluarkan (Simulasi).`,
                        tone: "info",
                      });
                    }}
                    className="h-[30px] px-2.5 text-[11px] text-[#D92D20]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluarkan semua sesi
                  </GlassButton>
                </div>

                {sessionsCleared ? (
                  <p className="rounded-[8px] bg-[var(--bg-soft)] p-3 text-center text-muted">
                    Tidak ada sesi aktif. Pengguna harus masuk ulang.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    <li className="rounded-[8px] bg-[var(--bg-soft)] p-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-ink">
                          Chrome 131 &bull; Windows 11
                        </p>
                        <p className="text-[11px] text-muted">
                          {user.wilayah} &bull; Aktif {user.terakhirAktif}
                        </p>
                      </div>
                      <span className="text-[10.5px] font-semibold text-[#1E6B43]">
                        Aktif
                      </span>
                    </li>
                    <li className="rounded-[8px] bg-[var(--bg-soft)] p-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-ink">
                          Aplikasi Mobile Android
                        </p>
                        <p className="text-[11px] text-muted">
                          {user.wilayah} &bull; 1 hari lalu
                        </p>
                      </div>
                      <span className="text-[10.5px] text-muted">Simulasi</span>
                    </li>
                  </ul>
                )}
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-1.5">
                <p className="font-semibold text-ink">
                  Riwayat Masuk & Percobaan Gagal (Simulasi)
                </p>
                <p className="text-[11.5px] text-muted">
                  Percobaan gagal 30 hari terakhir:{" "}
                  <strong className="text-ink">1 kali</strong> (sandi salah •
                  terblokir otomatis).
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-[12px]">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <p className="font-semibold text-ink">Catatan Internal Admin</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Tulis catatan internal (hanya terlihat oleh admin)..."
                    className="h-[34px] flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                  />
                  <GlassButton
                    variant="primary"
                    onClick={handleAddNote}
                    className="h-[34px] px-3 text-[12px]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Tambah
                  </GlassButton>
                </div>
                {(user.catatanAdmin ?? []).length === 0 ? (
                  <p className="text-[11.5px] text-muted">
                    Belum ada catatan internal untuk pengguna ini.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {(user.catatanAdmin ?? []).map((n) => (
                      <li
                        key={n.id}
                        className="rounded-[8px] bg-[var(--bg-soft)] p-2.5 text-[11.5px]"
                      >
                        <div className="flex justify-between text-[10.5px] text-muted">
                          <span className="font-semibold text-ink">
                            {n.oleh}
                          </span>
                          <span>{n.waktu}</span>
                        </div>
                        <p className="mt-0.5 text-ink">{n.isi}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-ink">Log Audit Pengguna</p>
                  <GlassButton
                    variant="outline"
                    onClick={exportUserAuditCsv}
                    className="h-[28px] px-2.5 text-[11px]"
                  >
                    <Download className="h-3 w-3" />
                    Ekspor CSV
                  </GlassButton>
                </div>
                <input
                  type="text"
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder="Filter aksi atau aktor..."
                  className="h-[32px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg-soft)] px-2.5 text-[12px] text-ink"
                />
                {userAudits.length === 0 ? (
                  <p className="text-[11.5px] text-muted">
                    Belum ada catatan audit khusus pengguna ini.
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto admin-thin-scroll">
                    {userAudits.map((a) => (
                      <li
                        key={a.id}
                        className="rounded-[8px] bg-[var(--bg-soft)] p-2 text-[11px]"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-ink">
                            {a.aksi}
                          </span>
                          <span className="text-muted shrink-0">{a.waktu}</span>
                        </div>
                        <p className="text-muted">
                          Oleh {a.siapa} &bull; {a.sebelum} &rarr; {a.sesudah}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Popover Aksi Lainnya (⋯) */}
      <GlassPopover
        isOpen={moreOpen}
        onClose={() => setMoreOpen(false)}
        anchorRect={moreAnchor}
        align="right"
        widthClass="w-60"
      >
        <div className="space-y-1 text-[12px]">
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              showToast({
                message: `Undangan aktivasi dikirim ulang ke ${shownEmail} (Simulasi).`,
                tone: "info",
              });
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5 text-muted" />
            Kirim Ulang Undangan
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setSuspendOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[#B45309] hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Tangguhkan Akun
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              exportPersonalData("json");
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-muted" />
            Ekspor Data Pribadi (JSON)
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              exportPersonalData("csv");
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-muted" />
            Ekspor Data Pribadi (CSV)
          </button>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onOpenPdpDelete(user);
            }}
            className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <Shield className="h-3.5 w-3.5 text-muted" />
            Permintaan Hapus (UU PDP)
          </button>
          {can("pengguna:hapus_permanen") ? (
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onOpenDeleteUser(user);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left font-semibold text-[#D92D20] hover:bg-[#FEE4E2]/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Permanen
            </button>
          ) : null}
        </div>
      </GlassPopover>
    </GlassDrawer>
  );
}
