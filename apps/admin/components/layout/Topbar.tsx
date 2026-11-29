"use client";

import React, { useState } from "react";
import {
  BadgeCheck,
  Bell,
  CheckCheck,
  Leaf,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { ADMIN_PROFILE, formatNumberID } from "@/lib/dashboard-data";
import { useAdminStore } from "@/lib/admin-store";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPopover } from "@/components/ui/GlassPopover";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

interface TopbarProps {
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
  onRequestLogout: () => void;
}

export function Topbar({
  onOpenMobileMenu,
  onOpenCommandPalette,
  onRequestLogout,
}: TopbarProps) {
  const {
    theme,
    toggleTheme,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    markNotificationRead,
    navigate,
  } = useAdminStore();

  const [rescuePopoverOpen, setRescuePopoverOpen] = useState(false);
  const [rescueAnchor, setRescueAnchor] = useState<DOMRect | null>(null);

  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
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

  return (
    <header className="theme-transition sticky top-0 z-[50] h-[56px] w-full border-b border-[var(--border)] bg-bg-inner/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1180px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Hamburger (<1024px) + Search Input (>=768px) */}
        <div className="flex flex-1 items-center gap-2.5 min-w-0">
          <GlassButton
            variant="icon"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="h-11 w-11 shrink-0 lg:hidden"
          >
            <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          </GlassButton>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Buka pencarian cepat (Ctrl+K)"
            className="hidden md:flex relative h-[38px] w-full max-w-[340px] items-center justify-between gap-2 rounded-full bg-bg-input pl-3.5 pr-2.5 text-[13px] text-muted border border-transparent hover:border-[#1E6B43]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] cursor-pointer transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Cari bahan, resep, pengguna, atau laporan...
              </span>
            </span>
            <kbd className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-bg-inner px-2 py-0.5 text-[11px] font-semibold leading-none text-muted border border-[var(--border)]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Actions + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile Search Button (<768px) */}
          <GlassButton
            variant="icon"
            onClick={onOpenCommandPalette}
            aria-label="Cari data"
            className="h-11 w-11 md:hidden"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </GlassButton>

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
            aria-label={`Penyelamatan hari ini: ${formatNumberID(
              ADMIN_PROFILE.dailyRescueKg
            )} kg`}
            className={`glass-interactive ${
              isChipBlurring ? "glass-interactive--blurring" : ""
            } hidden md:inline-flex h-[34px] items-center gap-1.5 rounded-full bg-bg-input px-3 text-[13px] font-medium text-ink cursor-pointer hover:bg-[#E6F4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43]`}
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
              <span className="hidden xl:inline">
                Penyelamatan:{" "}
                <strong className="font-semibold">
                  {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} kg
                </strong>
              </span>
              <span className="xl:hidden font-semibold">
                {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} kg
              </span>
            </span>
          </button>

          {/* Theme Toggle Button */}
          <GlassButton
            variant="icon"
            onClick={toggleTheme}
            aria-label={
              theme === "dark"
                ? "Aktifkan mode terang"
                : "Aktifkan mode gelap"
            }
            className="h-11 w-11 md:h-[34px] md:w-[34px]"
          >
            <span className="relative flex h-[18px] w-[18px] items-center justify-center">
              <Sun
                className={`h-[18px] w-[18px] transition-all duration-300 ${
                  theme === "dark"
                    ? "rotate-90 scale-0 opacity-0 absolute"
                    : "rotate-0 scale-100 opacity-100"
                }`}
                aria-hidden="true"
              />
              <Moon
                className={`h-[18px] w-[18px] transition-all duration-300 ${
                  theme === "dark"
                    ? "rotate-0 scale-100 opacity-100"
                    : "-rotate-90 scale-0 opacity-0 absolute"
                }`}
                aria-hidden="true"
              />
            </span>
          </GlassButton>

          {/* Notification Button */}
          <GlassButton
            variant="icon"
            onClick={(e) => {
              setNotifAnchor(e.currentTarget.getBoundingClientRect());
              setNotifPopoverOpen((v) => !v);
            }}
            aria-expanded={notifPopoverOpen}
            aria-label={`Notifikasi (${unreadNotificationsCount} belum dibaca)`}
            className="h-11 w-11 md:h-[34px] md:w-[34px] relative"
          >
            <Bell className="h-[18px] w-[18px] text-ink" aria-hidden="true" />
            {unreadNotificationsCount > 0 ? (
              <span
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1E6B43] animate-pulse ring-2 ring-bg-inner"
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
            aria-expanded={profilePopoverOpen}
            aria-label={`Menu profil ${ADMIN_PROFILE.name}, ${ADMIN_PROFILE.role}`}
            className={`glass-interactive ${
              isProfileBlurring ? "glass-interactive--blurring" : ""
            } inline-flex h-[44px] md:h-[38px] items-center gap-2 rounded-full bg-bg-input pl-1.5 pr-1.5 md:pr-3 cursor-pointer hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43]`}
          >
            <GlassRippleLayer
              ripples={profileRipples}
              onRemoveRipple={removeProfileRipple}
            />
            <span className="glass-interactive-content relative z-10 inline-flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E6F4EA] text-[11px] font-bold text-[#1E6B43]">
                {ADMIN_PROFILE.initials}
              </span>
              <span className="hidden md:flex flex-col items-start text-left leading-none">
                <span className="text-[13px] font-semibold text-ink">
                  {ADMIN_PROFILE.name}
                </span>
                <span className="mt-0.5 text-[12px] text-muted">
                  {ADMIN_PROFILE.role}
                </span>
              </span>
              <BadgeCheck
                className="hidden md:block h-4 w-4 text-[#1E6B43] dark:text-[#9BF5A8]"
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
        <div className="space-y-3">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-muted">Capaian harian</span>
            <span className="font-bold text-[#1E6B43] dark:text-[#9BF5A8]">
              {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} /{" "}
              {formatNumberID(ADMIN_PROFILE.dailyTargetKg)} kg ({rescuePercent}
              %)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg-card">
            <div
              className="h-full rounded-full bg-[#1E6B43] dark:bg-[#9BF5A8] transition-all duration-500"
              style={{ width: `${Math.min(rescuePercent, 100)}%` }}
            />
          </div>
          <GlassButton
            variant="primary"
            onClick={() => {
              setRescuePopoverOpen(false);
              navigate("laporan");
            }}
            className="h-[38px] w-full text-xs"
          >
            Lihat detail laporan
          </GlassButton>
        </div>
      </GlassPopover>

      {/* Popover: Notifikasi */}
      <GlassPopover
        isOpen={notifPopoverOpen}
        onClose={() => setNotifPopoverOpen(false)}
        anchorRect={notifAnchor}
        align="right"
        widthClass="w-80"
        title="Notifikasi"
      >
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">
              {unreadNotificationsCount} belum dibaca
            </span>
            {unreadNotificationsCount > 0 ? (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai semua dibaca
              </button>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">
              Belum ada notifikasi baru.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-72 overflow-y-auto">
              {notifications.map((n) => (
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
                        ? "hover:bg-bg-card"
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

      {/* Popover: Profil */}
      <GlassPopover
        isOpen={profilePopoverOpen}
        onClose={() => setProfilePopoverOpen(false)}
        anchorRect={profileAnchor}
        align="right"
        widthClass="w-56"
      >
        <div className="space-y-1">
          <div className="border-b border-[var(--border)] pb-2 mb-1 px-2">
            <p className="text-[13px] font-semibold text-ink">
              {ADMIN_PROFILE.name}
            </p>
            <p className="text-xs text-muted">{ADMIN_PROFILE.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setProfilePopoverOpen(false);
              navigate("pengaturan");
            }}
            className="flex w-full h-[36px] items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-ink hover:bg-bg-card cursor-pointer"
          >
            <User className="h-4 w-4 text-muted" aria-hidden="true" />
            Profil Saya
          </button>
          <button
            type="button"
            onClick={() => {
              setProfilePopoverOpen(false);
              navigate("pengaturan");
            }}
            className="flex w-full h-[36px] items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-ink hover:bg-bg-card cursor-pointer"
          >
            <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
            Pengaturan
          </button>
          <button
            type="button"
            onClick={() => {
              setProfilePopoverOpen(false);
              onRequestLogout();
            }}
            className="flex w-full h-[36px] items-center gap-2 rounded-lg px-2.5 text-xs font-semibold text-[#D92D20] hover:bg-[#FEE4E2]/60 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </GlassPopover>
    </header>
  );
}
