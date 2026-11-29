"use client";

import React from "react";
import {
  BadgeCheck,
  Bell,
  Leaf,
  Menu,
  Search,
  Sun,
} from "lucide-react";
import { ADMIN_PROFILE, formatNumberID } from "@/lib/dashboard-data";
import { GlassButton } from "@/components/ui/GlassButton";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

interface TopbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileMenu: () => void;
  onOpenMobileSearch: () => void;
  onOpenNotifications: () => void;
  onToggleThemeNotice: () => void;
}

export function Topbar({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenMobileSearch,
  onOpenNotifications,
  onToggleThemeNotice,
}: TopbarProps) {
  const {
    ripples: profileRipples,
    isBlurring: isProfileBlurring,
    onPointerDown: onProfilePointerDown,
    onKeyDown: onProfileKeyDown,
  } = useGlassRipple({ tone: "light" });

  return (
    <header className="sticky top-0 z-30 h-[72px] w-full border-b border-[#EAEAEA] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Hamburger (<1024px) + Search Input (>=768px) */}
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <GlassButton
            variant="icon"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="h-11 w-11 shrink-0 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </GlassButton>

          <div className="hidden md:flex relative w-full max-w-[380px] items-center">
            <Search
              className="pointer-events-none absolute left-4 h-4 w-4 text-[#6B6B6B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari bahan, resep, pengguna, atau laporan..."
              aria-label="Cari bahan, resep, pengguna, atau laporan"
              className="h-11 w-full rounded-full bg-[#F2F2F2] pl-10 pr-4 text-sm text-[#111111] placeholder:text-[#6B6B6B] border border-transparent focus:border-[#1E6B43]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E6B43]/20 transition-colors"
            />
          </div>
        </div>

        {/* Right: Actions + Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile Search Button (<768px) */}
          <GlassButton
            variant="icon"
            onClick={onOpenMobileSearch}
            aria-label="Cari data"
            className="h-11 w-11 md:hidden"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </GlassButton>

          {/* Chip Penyelamatan */}
          <div className="hidden xl:inline-flex items-center gap-2 rounded-full bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#111111]">
            <Leaf className="h-3.5 w-3.5 text-[#2E8B57]" aria-hidden="true" />
            <span>
              Penyelamatan:{" "}
              <strong className="font-semibold">
                {formatNumberID(ADMIN_PROFILE.dailyRescueKg)} kg
              </strong>
            </span>
          </div>

          <div className="hidden md:inline-flex xl:hidden items-center gap-1.5 rounded-full bg-[#F2F2F2] px-3 py-2 text-xs font-semibold text-[#111111]">
            <Leaf className="h-3.5 w-3.5 text-[#2E8B57]" aria-hidden="true" />
            <span>{formatNumberID(ADMIN_PROFILE.dailyRescueKg)} kg</span>
          </div>

          {/* Theme Button */}
          <GlassButton
            variant="icon"
            onClick={onToggleThemeNotice}
            aria-label="Pengaturan tema tampilan"
            className="h-11 w-11"
          >
            <Sun className="h-4 w-4 text-[#111111]" aria-hidden="true" />
          </GlassButton>

          {/* Notification Button with pulsing green dot */}
          <GlassButton
            variant="icon"
            onClick={onOpenNotifications}
            aria-label="Lihat notifikasi terbaru"
            className="h-11 w-11 relative"
          >
            <Bell className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            <span
              className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#2E8B57] animate-pulse ring-2 ring-white"
              aria-hidden="true"
            />
          </GlassButton>

          <div
            className="hidden sm:block h-6 w-px bg-[#EAEAEA] mx-0.5"
            aria-hidden="true"
          />

          {/* Profile Pill */}
          <button
            type="button"
            onPointerDown={onProfilePointerDown}
            onKeyDown={onProfileKeyDown}
            aria-label={`Profil ${ADMIN_PROFILE.name}, ${ADMIN_PROFILE.role}`}
            className={`glass-interactive ${
              isProfileBlurring ? "glass-interactive--blurring" : ""
            } inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#F2F2F2] p-1.5 md:pr-3.5 cursor-pointer hover:bg-[#EAEAEA]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43]`}
          >
            <GlassRippleLayer ripples={profileRipples} />
            <span className="glass-interactive-content relative z-10 inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6F4EA] text-xs font-bold text-[#1E6B43]">
                {ADMIN_PROFILE.initials}
              </span>
              <span className="hidden md:flex flex-col items-start text-left leading-tight">
                <span className="text-xs font-semibold text-[#111111]">
                  {ADMIN_PROFILE.name}
                </span>
                <span className="text-[11px] text-[#6B6B6B]">
                  {ADMIN_PROFILE.role}
                </span>
              </span>
              <BadgeCheck
                className="hidden md:block h-4 w-4 text-[#2E8B57]"
                aria-hidden="true"
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
