"use client";

import React, { useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Database,
  LayoutDashboard,
  Leaf,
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
import { useRbac } from "@/lib/rbac/use-rbac";
import type { RbacPermission } from "@/lib/rbac";

const MENU_PERMISSION: Partial<Record<SidebarMenuId, RbacPermission[]>> = {
  dashboard: ["dasbor:lihat"],
  pengguna: ["pengguna:lihat"],
  resep: ["resep:moderasi", "resep:buat"],
  edukasi: ["edukasi:kelola"],
  peta: ["peta:kelola"],
  pengaturan: ["peran:kelola"],
};

const MENU_ICONS: Record<
  SidebarMenuId,
  React.ComponentType<{
    className?: string;
    strokeWidth?: number;
    "aria-hidden"?: boolean;
  }>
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
      className={`admin-nav-item glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } relative z-10 w-full h-[var(--menu-h)] flex items-center gap-2.5 px-2.5 rounded-[10px] text-left text-[13px] leading-none cursor-pointer transition-colors duration-150 ${
        isActive
          ? "text-[#14532D] font-semibold"
          : "text-[var(--text-2)] font-medium hover:bg-[var(--mint-50)] hover:text-[#14532D]"
      }`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <span className="glass-interactive-content relative z-10 flex items-center gap-2.5 w-full">
        <Icon
          strokeWidth={1.75}
          className={`admin-nav-icon h-4 w-4 shrink-0 ${
            isActive ? "text-[#14532D]" : "text-[var(--text-2)]"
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
  const { can } = useRbac();
  const visibleItems = SIDEBAR_MENU_ITEMS.filter((item) => {
    const reqs = MENU_PERMISSION[item.id];
    if (!reqs) return true;
    return reqs.some((p) => can(p));
  });

  const normalizedActiveMenu =
    activeMenu === "resep-baru" ? "resep" : activeMenu;
  const activeIndex = SIDEBAR_MENU_ITEMS.findIndex(
    (item) => item.id === normalizedActiveMenu
  );

  return (
    <div className="theme-transition flex h-full flex-col justify-between bg-bg-inner p-3">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-[52px] shrink-0 items-center justify-between px-1.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#DDF7E3] text-[#14532D] border border-[#1E6B43]/15">
              <Leaf className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <div className="text-[15px] font-bold tracking-[-0.01em] text-[#14532D] dark:text-[#9BF5A8] whitespace-nowrap">
                Sirkula
              </div>
              <p className="text-[10.5px] font-medium leading-none text-muted">
                Panel Admin
              </p>
            </div>
          </div>
          {onCloseMobile ? (
            <GlassButton
              variant="icon"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="h-10 w-10 lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
          ) : null}
        </div>

        <nav
          aria-label="Navigasi utama admin"
          className="relative mt-2 flex-1 overflow-y-auto space-y-[2px] admin-thin-scroll"
        >
          {activeIndex >= 0 ? (
            <span
              aria-hidden="true"
              style={{
                transform: `translateY(calc(${activeIndex} * (var(--menu-h) + 2px)))`,
              }}
              className="admin-nav-indicator pointer-events-none absolute top-0 left-0 right-0 h-[var(--menu-h)] rounded-[10px] bg-[var(--mint-100)]"
            />
          ) : null}

          {visibleItems.map((item) => (
            <SidebarNavItem
              key={item.id}
              item={item}
              isActive={normalizedActiveMenu === item.id}
              onSelect={onSelectMenu}
            />
          ))}
        </nav>
      </div>

      <div className="sticky bottom-0 shrink-0 border-t border-[var(--border)] bg-bg-inner pt-3">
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
          } flex w-full h-[32px] items-center justify-between gap-2 rounded-full bg-[var(--mint-50)] px-3 text-[11px] cursor-pointer hover:bg-[var(--mint-100)]`}
        >
          <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
          <span className="glass-interactive-content relative z-10 flex w-full items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink whitespace-nowrap">
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1E6B43]"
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
            Program Sirkula mendukung target PBB{" "}
            <strong className="text-ink">SDG 12.3</strong> untuk memangkas
            setidaknya 50% limbah pangan ritel &amp; konsumen pada 2030. Capaian
            saat ini:{" "}
            <strong className="text-[#1E6B43] dark:text-[#9BF5A8]">
              -48% limbah vs baseline 2024
            </strong>{" "}
            <span className="text-[11px]">(Data contoh • Mode demo)</span>.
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
      <aside className="hidden lg:block lg:w-[var(--sidebar-w)] lg:shrink-0 border-r border-[var(--border)] bg-bg-inner z-[40]">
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
        widthClass="w-[var(--sidebar-w)] max-w-[85vw]"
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
