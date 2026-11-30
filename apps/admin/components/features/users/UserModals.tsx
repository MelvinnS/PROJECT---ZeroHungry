"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Mail,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { WilayahPicker } from "@/components/ui/WilayahPicker";
import {
  formatWilayahLabel,
  resolveLegacyWilayahText,
  type WilayahSelection,
} from "@/lib/data/wilayah";
import { useToast } from "@/components/ui/ToastProvider";
import { evaluatePasswordStrength } from "@/lib/profile-validation";
import {
  USER_NOTIFICATION_TEMPLATES,
  generateTemporaryPassword,
  type ManagedUserRecord,
  type UserAccountStatus,
  type UserRoleLabel,
} from "@/lib/users-data";

const ROLE_OPTIONS: { value: UserRoleLabel; label: string }[] = [
  { value: "Relawan", label: "Relawan" },
  { value: "Mitra Usaha", label: "Mitra Usaha" },
  { value: "Kurator", label: "Kurator" },
  { value: "Editor", label: "Editor" },
  { value: "Admin", label: "Admin" },
];

const STATUS_OPTIONS: { value: UserAccountStatus; label: string }[] = [
  { value: "Aktif", label: "Aktif" },
  { value: "Nonaktif", label: "Nonaktif" },
  { value: "Ditangguhkan", label: "Ditangguhkan" },
  { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
];

/* ─── 1. Tambah Akun ────────────────────────────────────────────────────────── */

export function AddUserModal({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (
    payload: Omit<ManagedUserRecord, "id" | "resepDikirim" | "resepDisetujui" | "terakhirAktif" | "tanggalDaftar" | "riwayatPerubahan">,
    mode: "invite" | "temp_password"
  ) => void;
}) {
  const { showToast } = useToast();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [telepon, setTelepon] = useState("+62812");
  const [peran, setPeran] = useState<UserRoleLabel>("Relawan");
  const [organisasi, setOrganisasi] = useState("");
  const [wilayahSel, setWilayahSel] = useState<WilayahSelection>({
    provinceCode: "31",
    regencyCode: "31.74",
    districtCode: "",
  });
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [authMode, setAuthMode] = useState<"invite" | "temp_password">("invite");
  const [generatedPass, setGeneratedPass] = useState<string | null>(null);

  const inviteTemplate = USER_NOTIFICATION_TEMPLATES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nama.trim().length < 3 || !email.includes("@")) {
      showToast({
        message: "Nama minimal 3 karakter dan email harus valid.",
        tone: "warning",
      });
      return;
    }
    if (!/^\+62[0-9]{8,13}$/.test(telepon.replace(/[\s-]/g, ""))) {
      showToast({
        message: "Format telepon wajib diawali +62 (8–13 digit).",
        tone: "warning",
      });
      return;
    }

    if (authMode === "temp_password" && !generatedPass) {
      setGeneratedPass(generateTemporaryPassword(14));
      return;
    }

    onCreated(
      {
        nama: nama.trim(),
        email: email.trim(),
        telepon: telepon.trim(),
        peran,
        organisasi: organisasi.trim() || "Komunitas Food Rescue",
        wilayah: formatWilayahLabel(wilayahSel),
        provinceCode: wilayahSel.provinceCode,
        regencyCode: wilayahSel.regencyCode,
        districtCode: wilayahSel.districtCode,
        avatarUrl,
        status: authMode === "invite" ? "Menunggu Verifikasi" : "Aktif",
        wajibGantiSandi: authMode === "temp_password",
        pdpStatus: "none",
      },
      authMode
    );
    setNama("");
    setEmail("");
    setOrganisasi("");
    setAvatarUrl(undefined);
    setGeneratedPass(null);
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={() => {
        setGeneratedPass(null);
        onClose();
      }}
      maxWidthClass="max-w-lg"
      title="Tambah Akun Pengguna"
      description="Buat akun baru dengan undangan email aman atau sandi sementara acak."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[var(--mint-100)] flex items-center justify-center text-[13px] font-bold text-[#1E6B43]">
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={avatarUrl} alt="Foto profil" className="h-full w-full object-cover" />
            ) : (
              (nama.trim()[0] ?? "U").toUpperCase()
            )}
          </div>
          <label className="inline-flex h-[30px] items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-bg-inner px-3 text-[11px] font-semibold text-ink cursor-pointer hover:bg-[var(--mint-50)]">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Unggah Foto
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = () => setAvatarUrl(String(r.result ?? ""));
                r.readAsDataURL(f);
              }}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Siti Rahmawati"
              className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@organisasi.id"
              className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Telepon (+62)
            </label>
            <input
              type="text"
              required
              value={telepon}
              onChange={(e) => setTelepon(e.target.value)}
              placeholder="+6281234567890"
              className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Peran Akun
            </label>
            <GlassSelect
              ariaLabel="Peran akun baru"
              value={peran}
              onChange={(val) => setPeran(val as UserRoleLabel)}
              options={ROLE_OPTIONS}
              className="w-full h-[36px]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Organisasi / Komunitas
            </label>
            <input
              type="text"
              value={organisasi}
              onChange={(e) => setOrganisasi(e.target.value)}
              placeholder="Dapur Berkah Nusantara"
              className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Wilayah (Kode Kemendagri)
            </label>
            <WilayahPicker
              mode="single"
              value={wilayahSel}
              onChange={setWilayahSel}
              showRegency
              compact
            />
          </div>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-2">
          <p className="text-[11px] font-semibold text-ink">
            Metode Aktivasi Aman
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthMode("invite");
                setGeneratedPass(null);
              }}
              className={`h-[32px] rounded-[8px] border px-2 text-[11px] font-semibold cursor-pointer ${
                authMode === "invite"
                  ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#1E6B43]"
                  : "border-[var(--border)] bg-bg-inner text-muted"
              }`}
            >
              Kirim Undangan Email
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("temp_password");
                setGeneratedPass(generateTemporaryPassword(14));
              }}
              className={`h-[32px] rounded-[8px] border px-2 text-[11px] font-semibold cursor-pointer ${
                authMode === "temp_password"
                  ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#1E6B43]"
                  : "border-[var(--border)] bg-bg-inner text-muted"
              }`}
            >
              Sandi Sementara Acak
            </button>
          </div>

          {authMode === "invite" ? (
            <div className="rounded-[8px] bg-bg-inner p-2.5 text-[11px] text-muted border border-[var(--border)]">
              <p className="font-semibold text-ink">
                Pratinjau Templat (Simulasi): {inviteTemplate.subjek.replace("{{peran}}", peran)}
              </p>
              <p className="mt-1">
                {inviteTemplate.isi
                  .replace("{{nama}}", nama || "Pengguna")
                  .replace("{{organisasi}}", organisasi || "Komunitas Food Rescue")}
              </p>
            </div>
          ) : generatedPass ? (
            <div className="rounded-[8px] bg-bg-inner p-2.5 text-[11px] border border-[var(--border)] space-y-1.5">
              <p className="font-semibold text-[#92400E] dark:text-[#FDE68A]">
                Tampil sekali &bull; Wajib ganti saat login pertama &bull; Kedaluwarsa 24 jam
              </p>
              <div className="flex items-center gap-1.5">
                <code className="flex-1 rounded bg-[var(--bg-soft)] px-2 py-1 font-mono text-[12px] text-ink">
                  {generatedPass}
                </code>
                <GlassButton
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard?.writeText(generatedPass);
                    showToast({ message: "Sandi sementara disalin.", tone: "info" });
                  }}
                  className="h-[28px] px-2 text-[11px]"
                >
                  <Copy className="h-3 w-3" />
                  Salin
                </GlassButton>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <GlassButton type="button" variant="outline" onClick={onClose} className="h-[34px] px-3 text-[12px]">
            Batal
          </GlassButton>
          <GlassButton type="submit" variant="primary" className="h-[34px] px-4 text-[12px]">
            Simpan Akun
          </GlassButton>
        </div>
      </form>
    </GlassModal>
  );
}

/* ─── 2. Ubah Profil & Peran ────────────────────────────────────────────────── */

export function EditUserModal({
  user,
  onClose,
  onSave,
}: {
  user: ManagedUserRecord | null;
  onClose: () => void;
  onSave: (
    updated: {
      nama: string;
      email: string;
      telepon: string;
      organisasi: string;
      wilayah: string;
      provinceCode?: string;
      regencyCode?: string;
      peran: UserRoleLabel;
      status: UserAccountStatus;
    },
    roleChangeReason?: string
  ) => void;
}) {
  const [prevId, setPrevId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [telepon, setTelepon] = useState("");
  const [organisasi, setOrganisasi] = useState("");
  const [wilayahSel, setWilayahSel] = useState<WilayahSelection>({
    provinceCode: "",
    regencyCode: "",
    districtCode: "",
  });
  const [peran, setPeran] = useState<UserRoleLabel>("Relawan");
  const [status, setStatus] = useState<UserAccountStatus>("Aktif");
  const [roleReason, setRoleReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  if (user && user.id !== prevId) {
    setPrevId(user.id);
    setNama(user.nama);
    setEmail(user.email);
    setTelepon(user.telepon);
    setOrganisasi(user.organisasi);
    setWilayahSel(
      user.provinceCode
        ? {
            provinceCode: user.provinceCode,
            regencyCode: user.regencyCode ?? "",
            districtCode: user.districtCode ?? "",
          }
        : resolveLegacyWilayahText(user.wilayah)
    );
    setPeran(user.peran);
    setStatus(user.status);
    setRoleReason("");
    setErr(null);
  }
  if (!user && prevId !== null) {
    setPrevId(null);
  }

  const roleChanged = Boolean(user && peran !== user.peran);

  return (
    <GlassModal
      isOpen={Boolean(user)}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      title={`Ubah Profil: ${user?.nama ?? ""}`}
      description="Perubahan peran wajib menyertakan alasan dan verifikasi ulang (step-up)."
    >
      {user ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1">Nama</label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">Telepon</label>
            <input
              type="text"
              value={telepon}
              onChange={(e) => setTelepon(e.target.value)}
              className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Wilayah (Kode Kemendagri)
            </label>
            <WilayahPicker
              mode="single"
              value={wilayahSel}
              onChange={setWilayahSel}
              showRegency
              compact
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1">Peran</label>
              <GlassSelect
                ariaLabel="Ubah peran pengguna"
                value={peran}
                onChange={(v) => setPeran(v as UserRoleLabel)}
                options={ROLE_OPTIONS}
                className="w-full h-[36px]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-ink mb-1">Status</label>
              <GlassSelect
                ariaLabel="Ubah status akun"
                value={status}
                onChange={(v) => setStatus(v as UserAccountStatus)}
                options={STATUS_OPTIONS}
                className="w-full h-[36px]"
              />
            </div>
          </div>

          {roleChanged ? (
            <div>
              <label className="block text-[11px] font-semibold text-[#92400E] dark:text-[#FDE68A] mb-1">
                Alasan Perubahan Peran (Wajib + Step-Up)
              </label>
              <input
                type="text"
                value={roleReason}
                onChange={(e) => setRoleReason(e.target.value)}
                placeholder="Contoh: Diangkat menjadi Kurator wilayah Jawa Barat"
                className="h-[36px] w-full rounded-[10px] border border-[#F59E0B]/50 bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
              />
            </div>
          ) : null}

          {user.riwayatPerubahan.length > 0 ? (
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 space-y-1 max-h-28 overflow-y-auto">
              <p className="text-[11px] font-semibold text-ink">Riwayat Perubahan</p>
              {user.riwayatPerubahan.slice(-4).reverse().map((h, i) => (
                <p key={i} className="text-[11px] text-muted">
                  <strong className="text-ink">{h.waktu}</strong> &bull; {h.oleh}: {h.keterangan}
                </p>
              ))}
            </div>
          ) : null}

          {err ? <p className="text-xs text-[#D92D20]">{err}</p> : null}

          <div className="flex justify-end gap-2 pt-1">
            <GlassButton variant="outline" onClick={onClose} className="h-[34px] px-3 text-[12px]">
              Batal
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => {
                if (roleChanged && roleReason.trim().length < 5) {
                  setErr("Isi alasan perubahan peran minimal 5 karakter.");
                  return;
                }
                setErr(null);
                onSave(
                  {
                    nama,
                    email,
                    telepon,
                    organisasi,
                    wilayah: formatWilayahLabel(wilayahSel),
                    provinceCode: wilayahSel.provinceCode,
                    regencyCode: wilayahSel.regencyCode,
                    peran,
                    status,
                  },
                  roleChanged ? roleReason.trim() : undefined
                );
              }}
              className="h-[34px] px-4 text-[12px]"
            >
              Simpan Perubahan
            </GlassButton>
          </div>
        </div>
      ) : null}
    </GlassModal>
  );
}

/* ─── 3. Reset Sandi Pengguna ───────────────────────────────────────────────── */

export function ResetPasswordModal({
  user,
  onClose,
  onConfirm,
}: {
  user: ManagedUserRecord | null;
  onClose: () => void;
  onConfirm: (mode: "link" | "temp_password", requireChange: boolean) => void;
}) {
  const [mode, setMode] = useState<"link" | "temp_password">("link");
  const [tempPass, setTempPass] = useState(() => generateTemporaryPassword(14));
  const [showPass, setShowPass] = useState(false);
  const [requireChange, setRequireChange] = useState(true);

  const strength = evaluatePasswordStrength(tempPass, {
    fullName: user?.nama,
    email: user?.email,
  });

  return (
    <GlassModal
      isOpen={Boolean(user)}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title={`Reset Sandi: ${user?.nama ?? ""}`}
      description="Admin tidak pernah dapat melihat sandi pengguna yang ada. Aksi ini memerlukan Step-Up dan dicatat di Log Audit."
    >
      {user ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("link")}
              className={`h-[34px] rounded-[10px] border px-2 text-[11px] font-semibold cursor-pointer ${
                mode === "link"
                  ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#1E6B43]"
                  : "border-[var(--border)] bg-[var(--bg-soft)] text-muted"
              }`}
            >
              <Mail className="inline h-3.5 w-3.5 mr-1" />
              Kirim Tautan Email
            </button>
            <button
              type="button"
              onClick={() => setMode("temp_password")}
              className={`h-[34px] rounded-[10px] border px-2 text-[11px] font-semibold cursor-pointer ${
                mode === "temp_password"
                  ? "border-[#1E6B43] bg-[var(--mint-100)] text-[#1E6B43]"
                  : "border-[var(--border)] bg-[var(--bg-soft)] text-muted"
              }`}
            >
              <KeyRound className="inline h-3.5 w-3.5 mr-1" />
              Sandi Sementara
            </button>
          </div>

          {mode === "link" ? (
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 text-[12px] text-[var(--text-2)]">
              Tautan reset satu kali (berlaku 1 jam) akan dikirim ke{" "}
              <strong className="text-ink">{user.email}</strong> (simulasi).
            </div>
          ) : (
            <div className="space-y-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-3">
              <label className="block text-[11px] font-semibold text-ink">
                Sandi Sementara Baru
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  value={tempPass}
                  onChange={(e) => setTempPass(e.target.value)}
                  className="h-[36px] w-full rounded-[10px] border border-[var(--border)] bg-bg-inner pl-3 pr-9 text-[12px] font-mono text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Sembunyikan sandi" : "Lihat sandi"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted cursor-pointer"
                >
                  {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-muted">
                  Kekuatan: <strong className="text-[#1E6B43]">{strength.label}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setTempPass(generateTemporaryPassword(14))}
                  className="font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                >
                  Acak ulang
                </button>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireChange}
                  onChange={(e) => setRequireChange(e.target.checked)}
                  className="accent-[#1E6B43]"
                />
                Wajib ganti sandi saat masuk berikutnya
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <GlassButton variant="outline" onClick={onClose} className="h-[34px] px-3 text-[12px]">
              Batal
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => onConfirm(mode, requireChange)}
              className="h-[34px] px-4 text-[12px]"
            >
              Lanjut Verifikasi Step-Up
            </GlassButton>
          </div>
        </div>
      ) : null}
    </GlassModal>
  );
}

/* ─── 4. Nonaktifkan / Hapus Permanen ───────────────────────────────────────── */

export function DeleteUserModal({
  user,
  onClose,
  onDeactivate,
  onDeletePermanent,
}: {
  user: ManagedUserRecord | null;
  onClose: () => void;
  onDeactivate: () => void;
  onDeletePermanent: () => void;
}) {
  const [confirmText, setConfirmText] = useState("");
  const canDelete = Boolean(user && confirmText.trim() === user.nama.trim());

  return (
    <GlassModal
      isOpen={Boolean(user)}
      onClose={() => {
        setConfirmText("");
        onClose();
      }}
      maxWidthClass="max-w-md"
      title={`Nonaktifkan atau Hapus: ${user?.nama ?? ""}`}
      description="Disarankan menonaktifkan akun agar jejak kontribusi dan audit tetap terjaga."
    >
      {user ? (
        <div className="space-y-3">
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--mint-50)] p-3 text-[12px] space-y-1.5">
            <p className="font-semibold text-[#1E6B43]">
              Dampak Nyata pada Data Sistem:
            </p>
            <p className="text-ink">
              &bull; <strong>{user.resepDikirim}</strong> resep dikirim (
              <strong>{user.resepDisetujui}</strong> disetujui)
            </p>
            <p className="text-ink">
              &bull; Organisasi: <strong>{user.organisasi}</strong> ({user.wilayah})
            </p>
          </div>

          <GlassButton
            variant="primary"
            onClick={() => {
              setConfirmText("");
              onDeactivate();
            }}
            className="h-[36px] w-full text-[12px]"
          >
            Rekomendasi: Nonaktifkan Akun (Data Dipertahankan)
          </GlassButton>

          <div className="rounded-[10px] border border-[#F04438]/40 bg-[#FEE4E2]/40 p-3 space-y-2 dark:bg-[#7F1D1D]/25">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#B42318] dark:text-[#FCA5A5]">
              <ShieldAlert className="h-4 w-4" />
              Hapus Permanen (Memerlukan Step-Up)
            </div>
            <p className="text-[11px] text-muted">
              Ketik nama persis <strong className="text-ink">{user.nama}</strong>{" "}
              untuk mengaktifkan penghapusan permanen:
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={user.nama}
              className="h-[34px] w-full rounded-[8px] border border-[var(--border)] bg-bg-inner px-3 text-[12px] text-ink"
            />
            <GlassButton
              variant="outline"
              disabled={!canDelete}
              onClick={() => {
                setConfirmText("");
                onDeletePermanent();
              }}
              className="h-[32px] w-full text-[12px] text-[#D92D20] border-[#F04438]/50"
            >
              Hapus Permanen Akun Ini
            </GlassButton>
          </div>
        </div>
      ) : null}
    </GlassModal>
  );
}

/* ─── 5. Verifikasi Mitra & Privasi UU PDP ──────────────────────────────────── */

export function PartnerVerifyModal({
  user,
  onClose,
  onApprove,
  onReject,
}: {
  user: ManagedUserRecord | null;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  return (
    <GlassModal
      isOpen={Boolean(user)}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      title={`Verifikasi Mitra: ${user?.nama ?? ""}`}
      description="Periksa berkas legalitas NIB dan sertifikat laik higiene sebelum menyetujui."
    >
      {user ? (
        <div className="space-y-3">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 space-y-2 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <FileText className="h-4 w-4 text-[#1E6B43]" />
                {user.nib ? `NIB: ${user.nib}` : "NIB Contoh: 12240009981"}
              </span>
              <span className="rounded-full bg-[var(--mint-100)] px-2 py-0.5 text-[10px] font-semibold text-[#1E6B43]">
                Berkas PDF Contoh
              </span>
            </div>
            <p className="text-muted">
              {user.sertifikat ?? "Sertifikat Laik Higiene Jasa Boga (Contoh Terlampir)"}
            </p>
            <p className="text-[11px] text-[var(--text-2)]">{user.dokumenCatatan}</p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink mb-1">
              Alasan (wajib diisi jika menolak)
            </label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Catatan hasil pemeriksaan berkas..."
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-2.5 text-[12px] text-ink"
            />
            {err ? <p className="text-xs text-[#D92D20] mt-1">{err}</p> : null}
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <GlassButton
              variant="outline"
              onClick={() => {
                if (reason.trim().length < 5) {
                  setErr("Isi alasan penolakan minimal 5 karakter.");
                  return;
                }
                setErr(null);
                onReject(reason.trim());
                setReason("");
              }}
              className="h-[34px] px-3.5 text-[12px] text-[#D92D20]"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Tolak &amp; Minta Revisi
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => {
                setErr(null);
                onApprove();
                setReason("");
              }}
              className="h-[34px] px-4 text-[12px]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Setujui Verifikasi
            </GlassButton>
          </div>
        </div>
      ) : null}
    </GlassModal>
  );
}
