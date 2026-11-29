"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Laptop,
  Loader2,
  Lock,
  Palette,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassButton } from "@/components/ui/GlassButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useAdminStore, type ThemePreference } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";
import {
  evaluatePasswordStrength,
  validatePasswordChange,
  validateProfileForm,
  type ProfileFieldErrors,
  type ProfileFormValues,
} from "@/lib/profile-validation";

type ProfileTab = "profil" | "keamanan" | "preferensi";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const { profile, updateProfile, preferences, updatePreferences } =
    useAdminStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ProfileTab>("profil");
  const [values, setValues] = useState<ProfileFormValues>({
    fullName: profile.fullName,
    displayName: profile.displayName,
    email: profile.email,
    phone: profile.phone,
    unit: profile.unit,
    location: profile.location,
    timezone: profile.timezone,
    language: profile.language,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
  });
  const [initialSnap, setInitialSnap] = useState("");
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [avatarZoom, setAvatarZoom] = useState(1);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [emailConfirmText, setEmailConfirmText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  // Security tab state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwErrors, setPwErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [sessions, setSessions] = useState([
    {
      id: "sess-1",
      device: "Chrome 131 • Windows 11 (Perangkat ini)",
      location: "Jakarta Selatan",
      time: "Aktif sekarang",
      isCurrent: true,
    },
    {
      id: "sess-2",
      device: "Safari • iPhone 15 Pro",
      location: "Jakarta Pusat",
      time: "2 jam lalu",
      isCurrent: false,
    },
  ]);

  const fileRef = useRef<HTMLInputElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(() => {
      const init: ProfileFormValues = {
        fullName: profile.fullName,
        displayName: profile.displayName,
        email: profile.email,
        phone: profile.phone,
        unit: profile.unit,
        location: profile.location,
        timezone: profile.timezone,
        language: profile.language,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
      };
      setValues(init);
      setInitialSnap(JSON.stringify(init));
      setErrors({});
      setAvatarError(null);
      setEmailConfirmText("");
      setActiveTab("profil");
      setIsSaving(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isOpen, profile]);

  const isDirty = initialSnap !== "" && JSON.stringify(values) !== initialSnap;
  const emailChanged = values.email.trim() !== profile.email;
  const pwStrength = evaluatePasswordStrength(newPassword);

  const handleRequestClose = () => {
    if (isSaving) return;
    if (isDirty) {
      setDiscardOpen(true);
    } else {
      onClose();
    }
  };

  const handleAvatarFile = (file: File | undefined) => {
    if (!file) return;
    setAvatarError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Format foto harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Ukuran foto maksimal 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth < 200 || img.naturalHeight < 200) {
          setAvatarError("Resolusi foto minimal 200×200 px.");
          return;
        }
        setValues((v) => ({ ...v, avatarUrl: dataUrl }));
        setAvatarZoom(1);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProfileForm(values);
    if (emailChanged && emailConfirmText.trim() !== values.email.trim()) {
      errs.email = "Ketik ulang email baru untuk konfirmasi perubahan.";
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      fullNameRef.current?.focus();
      return;
    }
    setIsSaving(true);
    await updateProfile(values);
    setIsSaving(false);
    onClose();
  };

  const handleSavePassword = () => {
    const errs = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast({ message: "Kata sandi berhasil diperbarui.", tone: "success" });
  };

  return (
    <>
      <GlassModal
        isOpen={isOpen}
        onClose={handleRequestClose}
        maxWidthClass="max-w-[580px]"
        showTitleDot
        title="Profil Saya"
        description="Kelola informasi akun, keamanan, dan preferensi tampilan panel admin."
        footer={
          activeTab === "profil" ? (
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <GlassButton
                variant="outline"
                onClick={handleRequestClose}
                disabled={isSaving}
                className="h-[40px] sm:h-[36px] px-4 text-[13px]"
              >
                Batal
              </GlassButton>
              <GlassButton
                type="submit"
                form="profile-editor-form"
                variant="primary"
                disabled={!isDirty || isSaving}
                className="h-[40px] sm:h-[36px] px-4 text-[13px]"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan"}</span>
              </GlassButton>
            </div>
          ) : (
            <div className="flex justify-end">
              <GlassButton
                variant="primary"
                onClick={onClose}
                className="h-[36px] px-5 text-[13px]"
              >
                Selesai
              </GlassButton>
            </div>
          )
        }
      >
        <div className="space-y-5">
          {/* 3-Tab Switcher */}
          <div
            role="tablist"
            aria-label="Tab profil admin"
            className="grid grid-cols-3 rounded-full bg-[var(--bg-soft)] p-[3px]"
          >
            {(
              [
                { id: "profil", label: "Profil", Icon: User },
                { id: "keamanan", label: "Keamanan", Icon: Lock },
                { id: "preferensi", label: "Preferensi", Icon: Palette },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={`flex h-[32px] items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? "bg-[#1E6B43] text-white"
                      : "text-[var(--text-2)] hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "profil" ? (
            <form
              id="profile-editor-form"
              onSubmit={handleSaveProfile}
              className="space-y-4"
            >
              {/* Avatar 80px + Crop Zoom */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleAvatarFile(e.dataTransfer.files[0]);
                }}
                className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#E6F4EA] border border-[var(--border)] flex items-center justify-center">
                    {values.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={values.avatarUrl}
                        alt="Foto profil"
                        style={{ transform: `scale(${avatarZoom})` }}
                        className="h-full w-full object-cover transition-transform"
                      />
                    ) : (
                      <span className="text-xl font-bold text-[#1E6B43]">
                        {profile.initials}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[13px] font-semibold text-ink">
                      Foto Profil Admin
                    </p>
                    <p className="text-[11px] text-muted">
                      JPG/PNG/WebP maks. 2MB (min. 200&times;200 px)
                    </p>
                    {values.avatarUrl ? (
                      <label className="flex items-center gap-2 text-[11px] text-muted">
                        Zoom
                        <input
                          type="range"
                          min="1"
                          max="1.8"
                          step="0.05"
                          value={avatarZoom}
                          onChange={(e) =>
                            setAvatarZoom(Number(e.target.value))
                          }
                          className="w-24 accent-[#1E6B43]"
                        />
                      </label>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => handleAvatarFile(e.target.files?.[0])}
                  />
                  <GlassButton
                    variant="outline"
                    onClick={() => fileRef.current?.click()}
                    className="h-[34px] px-3 text-[12px] text-[#1E6B43] whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    Ganti
                  </GlassButton>
                  {values.avatarUrl ? (
                    <GlassButton
                      variant="icon"
                      onClick={() =>
                        setValues((v) => ({ ...v, avatarUrl: "" }))
                      }
                      aria-label="Hapus foto profil"
                      className="h-[34px] w-[34px] text-[#D92D20]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </GlassButton>
                  ) : null}
                </div>
              </div>
              {avatarError ? (
                <p role="alert" className="text-xs text-[#D92D20]">
                  {avatarError}
                </p>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="prof-fullname"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    ref={fullNameRef}
                    id="prof-fullname"
                    type="text"
                    value={values.fullName}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, fullName: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  />
                  {errors.fullName ? (
                    <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                      {errors.fullName}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="prof-displayname"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Nama Tampilan
                  </label>
                  <input
                    id="prof-displayname"
                    type="text"
                    value={values.displayName}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, displayName: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prof-email"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    value={values.email}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, email: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  />
                  {errors.email ? (
                    <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="prof-phone"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Nomor Telepon (+62)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={values.phone}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, phone: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  />
                  {errors.phone ? (
                    <p role="alert" className="mt-1 text-xs text-[#D92D20]">
                      {errors.phone}
                    </p>
                  ) : null}
                </div>
              </div>

              {emailChanged ? (
                <div>
                  <label
                    htmlFor="prof-email-confirm"
                    className="block text-[12px] font-medium text-[#B45309] mb-1"
                  >
                    Konfirmasi Email Baru
                  </label>
                  <input
                    id="prof-email-confirm"
                    type="email"
                    value={emailConfirmText}
                    onChange={(e) => setEmailConfirmText(e.target.value)}
                    placeholder="Ketik ulang email baru..."
                    className="h-[36px] w-full rounded-[10px] bg-[#FFF1D6]/40 border border-[#B45309]/40 px-3 text-[13px] text-ink"
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Jabatan / Peran
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={profile.role}
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-muted cursor-not-allowed"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-unit"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Organisasi / Unit
                  </label>
                  <input
                    id="prof-unit"
                    type="text"
                    value={values.unit}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, unit: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prof-tz"
                    className="block text-[12px] font-medium text-ink mb-1"
                  >
                    Zona Waktu
                  </label>
                  <select
                    id="prof-tz"
                    value={values.timezone}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, timezone: e.target.value }))
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-2.5 text-[12px] text-ink"
                  >
                    <option value="Asia/Jakarta (WIB)">
                      Asia/Jakarta (WIB)
                    </option>
                    <option value="Asia/Makassar (WITA)">
                      Asia/Makassar (WITA)
                    </option>
                    <option value="Asia/Jayapura (WIT)">
                      Asia/Jayapura (WIT)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="prof-bio"
                    className="text-[12px] font-medium text-ink"
                  >
                    Bio Singkat
                  </label>
                  <span className="text-[11px] text-muted tabular-nums">
                    {values.bio.length}/160
                  </span>
                </div>
                <textarea
                  id="prof-bio"
                  rows={2}
                  maxLength={160}
                  value={values.bio}
                  onChange={(e) =>
                    setValues((v) => ({ ...v, bio: e.target.value }))
                  }
                  className="w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] p-2.5 text-[13px] text-ink"
                />
              </div>
            </form>
          ) : activeTab === "keamanan" ? (
            <div className="space-y-4">
              <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-3">
                <h3 className="text-[13px] font-semibold text-ink">
                  Ubah Kata Sandi
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Sandi lama"
                    aria-label="Kata sandi lama"
                    className="h-[36px] rounded-[10px] bg-bg-inner border border-[var(--border)] px-3 text-[12px] text-ink"
                  />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Sandi baru"
                    aria-label="Kata sandi baru"
                    className="h-[36px] rounded-[10px] bg-bg-inner border border-[var(--border)] px-3 text-[12px] text-ink"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Konfirmasi sandi"
                    aria-label="Konfirmasi kata sandi"
                    className="h-[36px] rounded-[10px] bg-bg-inner border border-[var(--border)] px-3 text-[12px] text-ink"
                  />
                </div>
                {newPassword ? (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">
                      Kekuatan:{" "}
                      <strong className="text-[#1E6B43]">
                        {pwStrength.label}
                      </strong>
                    </span>
                    <span className="text-muted">
                      Min 8 karakter, huruf besar, angka
                    </span>
                  </div>
                ) : null}
                {pwErrors.currentPassword ||
                pwErrors.newPassword ||
                pwErrors.confirmPassword ? (
                  <p role="alert" className="text-xs text-[#D92D20]">
                    {pwErrors.currentPassword ??
                      pwErrors.newPassword ??
                      pwErrors.confirmPassword}
                  </p>
                ) : null}
                <div className="flex justify-end">
                  <GlassButton
                    variant="outline"
                    onClick={handleSavePassword}
                    className="h-[32px] px-3.5 text-[12px]"
                  >
                    Perbarui Kata Sandi
                  </GlassButton>
                </div>
              </div>

              <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#1E6B43]" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">
                      Autentikasi Dua Langkah (2FA)
                    </p>
                    <p className="text-[11px] text-muted">
                      Kode OTP dikirim ke aplikasi authenticator
                    </p>
                  </div>
                </div>
                <GlassButton
                  variant={twoFactorEnabled ? "primary" : "outline"}
                  onClick={() => {
                    setTwoFactorEnabled((v) => !v);
                    showToast({
                      message: !twoFactorEnabled
                        ? "2FA diaktifkan."
                        : "2FA dinonaktifkan.",
                      tone: "info",
                    });
                  }}
                  className="h-[30px] px-3 text-[11px]"
                >
                  {twoFactorEnabled ? "Aktif" : "Nonaktif"}
                </GlassButton>
              </div>

              <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-ink">
                    Sesi &amp; Perangkat Aktif
                  </h3>
                  {sessions.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSessions((s) => s.filter((x) => x.isCurrent));
                        showToast({
                          message: "Semua sesi perangkat lain dikeluarkan.",
                          tone: "info",
                        });
                      }}
                      className="text-[11px] font-semibold text-[#D92D20] hover:underline cursor-pointer"
                    >
                      Keluar dari perangkat lain
                    </button>
                  ) : null}
                </div>
                <ul className="space-y-1.5 text-[12px]">
                  {sessions.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between rounded-lg bg-bg-inner px-3 py-2 border border-[var(--border)]"
                    >
                      <span className="flex items-center gap-2">
                        {s.isCurrent ? (
                          <Laptop className="h-3.5 w-3.5 text-[#1E6B43]" />
                        ) : (
                          <Smartphone className="h-3.5 w-3.5 text-muted" />
                        )}
                        <span className="font-medium text-ink">{s.device}</span>
                      </span>
                      <span className="text-[11px] text-muted">{s.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Tema Tampilan
                  </label>
                  <select
                    value={preferences.themePreference}
                    onChange={(e) =>
                      updatePreferences({
                        themePreference: e.target.value as ThemePreference,
                      })
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  >
                    <option value="light">Terang</option>
                    <option value="dark">Gelap</option>
                    <option value="system">Ikuti Sistem</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Kepadatan Tampilan
                  </label>
                  <select
                    value={preferences.density}
                    onChange={(e) =>
                      updatePreferences({
                        density: e.target.value as "comfortable" | "compact",
                      })
                    }
                    className="h-[36px] w-full rounded-[10px] bg-[var(--bg-soft)] border border-[var(--border)] px-3 text-[13px] text-ink"
                  >
                    <option value="compact">Ringkas (Standar)</option>
                    <option value="comfortable">Nyaman</option>
                  </select>
                </div>
              </div>

              <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-2 text-[12px]">
                <p className="font-semibold text-ink">Preferensi Notifikasi</p>
                {[
                  { key: "notifEmail" as const, label: "Notifikasi Email" },
                  { key: "notifPush" as const, label: "Notifikasi Push Browser" },
                  {
                    key: "notifDailyDigest" as const,
                    label: "Ringkasan Harian (18:00 WIB)",
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between py-1 cursor-pointer"
                  >
                    <span className="text-[var(--text-2)]">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={preferences[item.key]}
                      onChange={(e) =>
                        updatePreferences({ [item.key]: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1E6B43]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </GlassModal>

      <ConfirmDialog
        isOpen={discardOpen}
        onCancel={() => setDiscardOpen(false)}
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
        title="Buang perubahan?"
        description="Perubahan pada profil Anda belum disimpan."
        confirmLabel="Buang Perubahan"
        variant="danger"
      />
    </>
  );
}
