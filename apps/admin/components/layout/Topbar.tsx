"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Bell,
  CheckCheck,
  ChevronRight,
  History,
  Leaf,
  LogOut,
  Menu,
  Moon,
  Sun,
  User,
} from "lucide-react";
import { ADMIN_PROFILE, formatNumberID, type AdminRoute } from "@/lib/dashboard-data";
import { isSupabaseDataMode } from "@/lib/data";
import { useAdminStore } from "@/lib/admin-store";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPopover } from "@/components/ui/GlassPopover";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

const ROUTE_BREADCRUMB_LABELS: Record<AdminRoute, string> = {
  dashboard: "Dasbor",
  pengguna: "Manajemen Pengguna",
  bahan: "Database Bahan",
  resep: "Moderasi Resep",
  "resep-baru": "Tambah Resep",
  edukasi: "Konten Edukasi",
  peta: "Peta Kuliner",
  pengaturan: "Pengaturan",
  login: "Masuk",
};

interface TopbarProps {
  onOpenMobileMenu: () => void;
  onOpenProfileModal: () => void;
  onOpenAuditLog: () => void;
  onRequestLogout: () => void;
}

export function Topbar({
  onOpenMobileMenu,
  onOpenProfileModal,
  onOpenAuditLog,
  onRequestLogout,
}: TopbarProps) {
  const {
    activeRoute,
    theme,
    toggleTheme,
    profile,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    navigate,
  } = useAdminStore();

  const currentPageLabel = ROUTE_BREADCRUMB_LABELS[activeRoute] ?? "Dasbor";

  const [rescuePopoverOpen, setRescuePopoverOpen] = useState(false);
  const [rescueAnchor, setRescueAnchor] = useState<DOMRect | null>(null);

  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [notifTab, setNotifTab] = useState<"all" | "unread">("all");
  const [notifAnchor, setNotifAnchor] = useState<DOMRect | null>(null);

  const [profilePopoverOpen, setProfilePopoverOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState<DOMRect | null>(null);

  const {
    ripples: profileRipples,
    isBlurring: isProfileBlurring,
    removeRipple: removeProfileRipple,
    onPointerDown: onProfilePointerDown,
    onKeyDown: onProfileKeyDown,
  } = useGlassRipple({ tone: "light" });

  const {
    ripples: chipRipples,
    isBlurring: isChipBlurring,
    removeRipple: removeChipRipple,
    onPointerDown: onChipPointerDown,
    onKeyDown: onChipKeyDown,
  } = useGlassRipple({ tone: "light" });

  const rescuePercent = Math.round(
    (ADMIN_PROFILE.dailyRescueKg / ADMIN_PROFILE.dailyTargetKg) * 100
  );

  const displayedNotifs =
    notifTab === "unread"
      ? notifications.filter((n) => !n.read)
      : notifications;

  return (
    <header className="theme-transition sticky top-0 z-[50] h-[var(--topbar-h)] w-full border-b border-[var(--border)] bg-bg-inner/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[var(--content-max)] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Hamburger (mobile) + Breadcrumb Ringkas */}
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <GlassButton
            variant="icon"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="h-10 w-10 md:h-9 md:w-9 shrink-0 lg:hidden"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </GlassButton>

          <nav
            aria-label="Lokasi halaman"
            className="flex items-center gap-1.5 min-w-0 text-[13px]"
          >
            <span className="hidden sm:inline text-muted font-medium whitespace-nowrap">
              Panel Admin
            </span>
            <ChevronRight
              className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-muted/70"
              aria-hidden="true"
            />
            <span className="font-semibold text-ink truncate">
              {currentPageLabel}
            </span>
          </nav>
        </div>

        {/* Right: Mode Demo + Chip Dampak + Actions + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {!isSupabaseDataMode() ? (
            <span
              title="Mode demo: data tersimpan di peramban ini dan belum tersambung ke server."
              className="hidden md:inline-flex h-[26px] items-center gap-1.5 rounded-full bg-[var(--mint-50)] border border-[var(--border)] px-2.5 text-[11px] font-semibold text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap cursor-help"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#1E6B43] dark:bg-[#9BF5A8]" aria-hidden="true" />
              Mode demo
            </span>
          ) : null}

          {/* Chip Penyelamatan */}
          <button
            type="button"
            onClick={(e) => {
              setRescueAnchor(e.currentTarget.getBoundingClientRect());
              setRescuePopoverOpen((v) => !v);
            }}
            onPointerDown={onChipPointerDown}
            onKeyDown={onChipKeyDown}
            aria-expanded={rescuePopoverOpen}
            title={`Total bahan surplus diselamatkan hari ini: ${formatNumberID(
              ADMIN_PROFILE.dailyRescueKg
            )} kg dari target ${formatNumberID(
              ADMIN_PROFILE.dailyTargetKg
            )} kg/hari (Data contoh)`}
            aria-label={`Penyelamatan hari ini: ${formatNumberID(
              ADMIN_PROFILE.dailyRescueKg
            )} kg (Data contoh)`}
            className={`glass-interactive ${
              isChipBlurring ? "glass-interactive--blurring" : ""
            } hidden lg:inline-flex h-[30px] items-center gap-1.5 rounded-full bg-[var(--bg-soft)] px-3 text-[12px] font-medium text-ink cursor-pointer hover:bg-[#E6F4EA]`}
          >
            <GlassRippleLayer
              ripples={chipRipples}
              onRemoveRipple={removeChipRipple}
            />
            <span className="glass-interactive-content relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
              <Leaf
                className="h-3.5 w-3.5 text-[#1E6B43] dark:text-[#9BF5A8]"
                aria-hidden="true"
              />
              <span>
                Hari ini:{" "}
                <strong className="font-semibold tabular-nums">
                  {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} kg
                </strong>
              </span>
            </span>
          </button>

          {/* Audit Log & Theme Toggle (desktop/tablet) */}
          <div className="hidden sm:flex items-center gap-2">
            <GlassButton
              variant="icon"
              onClick={onOpenAuditLog}
              aria-label="Log Aktivitas Admin"
              title="Log Aktivitas Admin"
              className="h-9 w-9 md:h-8 md:w-8"
            >
              <History className="h-4 w-4 text-ink" aria-hidden="true" />
            </GlassButton>

            <GlassButton
              variant="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Aktifkan mode terang"
                  : "Aktifkan mode gelap"
              }
              className="h-9 w-9 md:h-8 md:w-8"
            >
              <span className="relative flex h-4 w-4 items-center justify-center">
                <Sun
                  className={`h-4 w-4 transition-all duration-300 ${
                    theme === "dark"
                      ? "rotate-90 scale-0 opacity-0 absolute"
                      : "rotate-0 scale-100 opacity-100"
                  }`}
                  aria-hidden="true"
                />
                <Moon
                  className={`h-4 w-4 transition-all duration-300 ${
                    theme === "dark"
                      ? "rotate-0 scale-100 opacity-100"
                      : "-rotate-90 scale-0 opacity-0 absolute"
                  }`}
                  aria-hidden="true"
                />
              </span>
            </GlassButton>
          </div>

          {/* Notification Button */}
          <GlassButton
            variant="icon"
            onClick={(e) => {
              setNotifAnchor(e.currentTarget.getBoundingClientRect());
              setNotifPopoverOpen((v) => !v);
            }}
            aria-expanded={notifPopoverOpen}
            aria-label={`Notifikasi (${unreadNotificationsCount} belum dibaca)`}
            className="h-10 w-10 md:h-8 md:w-8 relative"
          >
            <Bell className="h-4 w-4 text-ink" aria-hidden="true" />
            {unreadNotificationsCount > 0 ? (
              <span
                className="admin-pulse absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1E6B43] ring-2 ring-bg-inner"
                aria-hidden="true"
              />
            ) : null}
          </GlassButton>

          <div
            className="hidden sm:block h-5 w-px bg-[var(--border)] mx-0.5"
            aria-hidden="true"
          />

          {/* Profile Pill */}
          <button
            type="button"
            onClick={(e) => {
              setProfileAnchor(e.currentTarget.getBoundingClientRect());
              setProfilePopoverOpen((v) => !v);
            }}
            onPointerDown={onProfilePointerDown}
            onKeyDown={onProfileKeyDown}
            aria-haspopup="menu"
            aria-expanded={profilePopoverOpen}
            aria-label={`Menu profil ${profile.displayName}, ${profile.role}`}
            className={`glass-interactive ${
              isProfileBlurring ? "glass-interactive--blurring" : ""
            } inline-flex h-[40px] md:h-[34px] items-center gap-2 rounded-full bg-[var(--bg-soft)] pl-1 pr-1 md:pr-2.5 cursor-pointer hover:opacity-90`}
          >
            <GlassRippleLayer
              ripples={profileRipples}
              onRemoveRipple={removeProfileRipple}
            />
            <span className="glass-interactive-content relative z-10 inline-flex items-center gap-2">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-[26px] w-[26px] rounded-full object-cover"
                />
              ) : (
                <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#E6F4EA] text-[11px] font-bold text-[#1E6B43]">
                  {profile.initials}
                </span>
              )}
              <span className="hidden md:flex flex-col items-start text-left leading-none">
                <span className="text-[12px] font-semibold text-ink max-w-[130px] truncate">
                  {profile.displayName}
                </span>
                <span className="mt-0.5 text-[10px] text-muted">
                  {profile.role}
                </span>
              </span>
              <BadgeCheck
                className="hidden md:block h-3.5 w-3.5 text-[#1E6B43] dark:text-[#9BF5A8]"
                aria-hidden="true"
              />
            </span>
          </button>
        </div>
      </div>

      {/* Popover: Penyelamatan Hari Ini */}
      <GlassPopover
        isOpen={rescuePopoverOpen}
        onClose={() => setRescuePopoverOpen(false)}
        anchorRect={rescueAnchor}
        align="right"
        title="Ringkasan Penyelamatan Hari Ini"
      >
        <div className="space-y-3 p-1">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-muted">Capaian harian</span>
            <span className="font-bold text-[#1E6B43] dark:text-[#9BF5A8]">
              {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} /{" "}
              {formatNumberID(ADMIN_PROFILE.dailyTargetKg)} kg ({rescuePercent}
              %)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-soft)]">
            <div
              className="h-full rounded-full bg-[#1E6B43] dark:bg-[#9BF5A8] transition-all duration-500"
              style={{ width: `${Math.min(rescuePercent, 100)}%` }}
            />
          </div>
          <GlassButton
            variant="primary"
            onClick={() => {
              setRescuePopoverOpen(false);
              navigate("dashboard");
            }}
            className="h-[34px] w-full text-xs"
          >
            Buka Dasbor Ringkasan
          </GlassButton>
        </div>
      </GlassPopover>

      {/* Popover: Notification Center */}
      <GlassPopover
        isOpen={notifPopoverOpen}
        onClose={() => setNotifPopoverOpen(false)}
        anchorRect={notifAnchor}
        align="right"
        widthClass="w-[320px]"
        title="Pusat Notifikasi"
      >
        <div className="space-y-2.5 p-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-full bg-[var(--bg-soft)] p-0.5">
              {(["all", "unread"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setNotifTab(tab)}
                  className={`h-[24px] rounded-full px-2.5 text-[11px] font-semibold cursor-pointer ${
                    notifTab === tab
                      ? "bg-[#1E6B43] text-white"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {tab === "all" ? "Semua" : `Belum dibaca (${unreadNotificationsCount})`}
                </button>
              ))}
            </div>
            {unreadNotificationsCount > 0 ? (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E6B43] dark:text-[#9BF5A8] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai dibaca
              </button>
            ) : null}
          </div>

          {displayedNotifs.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">
              Tidak ada notifikasi pada filter ini.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-72 overflow-y-auto admin-thin-scroll">
              {displayedNotifs.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifPopoverOpen(false);
                      navigate(n.targetRoute);
                    }}
                    className={`w-full rounded-xl p-2.5 text-left transition-colors cursor-pointer ${
                      n.read
                        ? "hover:bg-[var(--bg-soft)]"
                        : "bg-[#E6F4EA]/60 hover:bg-[#E6F4EA]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {n.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-muted">
                        {n.timeAgo}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted leading-snug">
                      {n.description}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </GlassPopover>

      {/* Solid Profile Popover (ONLY Profil Saya & Keluar; NO Pengaturan) */}
      <GlassPopover
        isOpen={profilePopoverOpen}
        onClose={() => setProfilePopoverOpen(false)}
        anchorRect={profileAnchor}
        align="right"
        widthClass="w-[280px]"
        roleType="menu"
      >
        <div className="space-y-1">
          <div className="border-b border-[var(--border)] px-2.5 pt-1.5 pb-2.5 mb-1">
            <p className="text-[13px] font-semibold text-ink truncate">
              {profile.displayName}
            </p>
            <p className="text-[11px] text-muted truncate">{profile.email}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setProfilePopoverOpen(false);
              onOpenProfileModal();
            }}
            className="flex w-full h-[36px] items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] font-medium text-ink hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <User className="h-4 w-4 text-muted" aria-hidden="true" />
            <span>Profil Saya</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setProfilePopoverOpen(false);
              onRequestLogout();
            }}
            className="flex w-full h-[36px] items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] font-semibold text-[#D92D20] hover:bg-[#FEE4E2]/60 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </GlassPopover>
    </header>
  );
}
