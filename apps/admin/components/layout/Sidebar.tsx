"use client";

import React, { useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Database,
  LayoutDashboard,
  MapPin,
  Settings,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  SIDEBAR_MENU_ITEMS,
  type SidebarMenuId,
  type SidebarMenuItem,
} from "@/lib/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassPopover } from "@/components/ui/GlassPopover";

const MENU_ICONS: Record<
  SidebarMenuId,
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  dashboard: LayoutDashboard,
  pengguna: Users,
  bahan: Database,
  resep: UtensilsCrossed,
  edukasi: BookOpen,
  peta: MapPin,
  tantangan: Award,
  laporan: BarChart3,
  pengaturan: Settings,
};

interface SidebarNavItemProps {
  item: SidebarMenuItem;
  isActive: boolean;
  onSelect: (id: SidebarMenuId) => void;
}

function SidebarNavItem({ item, isActive, onSelect }: SidebarNavItemProps) {
  const Icon = MENU_ICONS[item.id];
  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({
      tone: "light",
    });

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      aria-current={isActive ? "page" : undefined}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } w-full h-[38px] flex items-center gap-[10px] px-3 rounded-[10px] text-left text-[14px] leading-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] transition-colors duration-150 ${
        isActive
          ? "bg-[#DDF7E3] text-[#14532D] font-semibold"
          : "text-[#5F6368] dark:text-[#9EB3A6] font-medium hover:bg-[#F3F7F4] dark:hover:bg-white/5 hover:text-[#14532D] dark:hover:text-[#9BF5A8]"
      }`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <span className="glass-interactive-content relative z-10 flex items-center gap-[10px] w-full">
        <Icon
          className={`h-[18px] w-[18px] shrink-0 ${
            isActive ? "text-[#14532D]" : "text-[#5F6368] dark:text-[#9EB3A6]"
          }`}
          aria-hidden={true}
        />
        <span className="truncate">{item.label}</span>
      </span>
    </button>
  );
}

interface SidebarContentProps {
  activeMenu: string;
  onSelectMenu: (id: SidebarMenuId) => void;
  onCloseMobile?: () => void;
}

function SidebarContent({
  activeMenu,
  onSelectMenu,
  onCloseMobile,
}: SidebarContentProps) {
  const [sdgOpen, setSdgOpen] = useState(false);
  const [sdgAnchor, setSdgAnchor] = useState<DOMRect | null>(null);
  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({ tone: "light" });

  return (
    <div className="theme-transition flex h-full flex-col justify-between bg-bg-inner p-3">
      <div>
        <div className="flex h-[56px] items-center justify-between px-2">
          <div>
            <div className="text-[18px] font-bold leading-tight tracking-[-0.02em] text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap">
              Food Rescue
            </div>
            <p className="mt-0.5 text-[12px] font-medium leading-none text-[#5F6368] dark:text-[#9EB3A6]">
              Admin Panel
            </p>
          </div>
          {onCloseMobile ? (
            <GlassButton
              variant="icon"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="h-11 w-11 lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
          ) : null}
        </div>

        <nav aria-label="Navigasi utama admin" className="mt-2 space-y-0.5">
          {SIDEBAR_MENU_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              isActive={activeMenu === item.id}
              onSelect={onSelectMenu}
            />
          ))}
        </nav>
      </div>

      <div className="border-t border-[var(--border)] pt-3">
        <button
          type="button"
          onClick={(e) => {
            setSdgAnchor(e.currentTarget.getBoundingClientRect());
            setSdgOpen((v) => !v);
          }}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          aria-expanded={sdgOpen}
          className={`glass-interactive ${
            isBlurring ? "glass-interactive--blurring" : ""
          } flex w-full h-[34px] items-center justify-between gap-2 rounded-full bg-[#F1F8F3] dark:bg-bg-card px-3 text-[12px] cursor-pointer hover:bg-[#E6F4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43]`}
        >
          <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
          <span className="glass-interactive-content relative z-10 flex w-full items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#111111] dark:text-ink whitespace-nowrap">
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#1E6B43]"
                aria-hidden="true"
              />
              SDG 12.3 Aktif
            </span>
            <span className="font-bold text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap">
              -48% Limbah
            </span>
          </span>
        </button>

        <GlassPopover
          isOpen={sdgOpen}
          onClose={() => setSdgOpen(false)}
          anchorRect={sdgAnchor}
          align="left"
          title="Target SDG 12.3 — Food Loss & Waste"
          widthClass="w-72"
        >
          <p className="text-xs leading-relaxed text-muted">
            Program Food Rescue mendukung target PBB{" "}
            <strong className="text-ink">SDG 12.3</strong> untuk memangkas
            setidaknya 50% limbah pangan ritel dan konsumen pada 2030. Capaian
            saat ini berada di{" "}
            <strong className="text-[#1E6B43] dark:text-[#9BF5A8]">
              -48% reduksi limbah
            </strong>
            .
          </p>
        </GlassPopover>
      </div>
    </div>
  );
}

interface SidebarProps {
  activeMenu: string;
  onSelectMenu: (id: SidebarMenuId) => void;
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function Sidebar({
  activeMenu,
  onSelectMenu,
  isDrawerOpen,
  onCloseDrawer,
}: SidebarProps) {
  const handleSelect = (id: SidebarMenuId) => {
    onSelectMenu(id);
    if (isDrawerOpen) {
      onCloseDrawer();
    }
  };

  return (
    <>
      <aside className="hidden lg:block lg:w-[232px] lg:shrink-0 border-r border-[var(--border)] bg-bg-inner z-[40]">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent
            activeMenu={activeMenu}
            onSelectMenu={handleSelect}
          />
        </div>
      </aside>

      <GlassDrawer
        isOpen={isDrawerOpen}
        onClose={onCloseDrawer}
        side="left"
        widthClass="w-[232px] max-w-[85vw]"
        hideHeader
      >
        <SidebarContent
          activeMenu={activeMenu}
          onSelectMenu={handleSelect}
          onCloseMobile={onCloseDrawer}
        />
      </GlassDrawer>
    </>
  );
}
