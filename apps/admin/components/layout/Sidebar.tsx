"use client";

import React, { useEffect, useRef } from "react";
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
  const { ripples, isBlurring, onPointerDown, onKeyDown } = useGlassRipple({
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
      } w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-[16px] text-left text-[14px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] ${
        isActive
          ? "bg-[#9BF5A8] text-[#1E6B43] font-semibold"
          : "text-[#4A4A4A] hover:bg-[#E6F4EA]/70 hover:text-[#1E6B43]"
      }`}
    >
      <GlassRippleLayer ripples={ripples} />
      <span className="glass-interactive-content relative z-10 flex items-center gap-3 w-full">
        <Icon
          className={`h-[18px] w-[18px] shrink-0 ${
            isActive ? "text-[#1E6B43]" : "text-[#6B6B6B]"
          }`}
          aria-hidden={true}
        />
        <span className="truncate">{item.label}</span>
      </span>
    </button>
  );
}

interface SidebarContentProps {
  activeMenu: SidebarMenuId;
  onSelectMenu: (id: SidebarMenuId) => void;
  onCloseMobile?: () => void;
  closeButtonRef?: React.Ref<HTMLButtonElement>;
}

function SidebarContent({
  activeMenu,
  onSelectMenu,
  onCloseMobile,
  closeButtonRef,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-start justify-between px-6 pt-6 pb-5">
          <div>
            <div className="text-[22px] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#1E6B43]">
              Food
              <br />
              Rescue
            </div>
            <p className="mt-1 text-xs font-medium text-[#6B6B6B]">
              Admin Panel
            </p>
          </div>
          {onCloseMobile ? (
            <GlassButton
              ref={closeButtonRef}
              variant="icon"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="h-11 w-11 lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
          ) : null}
        </div>

        <nav aria-label="Navigasi utama admin" className="px-4 space-y-1">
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

      <div className="border-t border-[#EAEAEA] px-4 py-4">
        <div className="flex items-center justify-between gap-2 rounded-full bg-[#F5F5F5] px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#4A4A4A]">
            <span
              className="h-2 w-2 rounded-full bg-[#2E8B57]"
              aria-hidden="true"
            />
            SDG 12.3 Aktif
          </span>
          <span className="font-bold text-[#1E6B43]">-48% Limbah</span>
        </div>
      </div>
    </div>
  );
}

interface SidebarProps {
  activeMenu: SidebarMenuId;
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
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;

    closeButtonRef.current?.focus();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseDrawer();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isDrawerOpen, onCloseDrawer]);

  const handleSelect = (id: SidebarMenuId) => {
    onSelectMenu(id);
    if (isDrawerOpen) {
      onCloseDrawer();
    }
  };

  return (
    <>
      {/* Desktop Fixed Sidebar (>=1024px) */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 border-r border-[#EAEAEA] bg-white">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent
            activeMenu={activeMenu}
            onSelectMenu={handleSelect}
          />
        </div>
      </aside>

      {/* Mobile & Tablet Off-Canvas Drawer (<1024px) */}
      {isDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi admin"
        >
          <div
            className="glass-overlay animate-overlay-enter fixed inset-0"
            onClick={onCloseDrawer}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            className="relative z-10 h-full w-[260px] max-w-[85vw] border-r border-[#EAEAEA] bg-white shadow-2xl transition-transform duration-300 ease-out"
          >
            <SidebarContent
              activeMenu={activeMenu}
              onSelectMenu={handleSelect}
              onCloseMobile={onCloseDrawer}
              closeButtonRef={closeButtonRef}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}
