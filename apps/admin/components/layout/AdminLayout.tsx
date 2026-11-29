"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import type { SidebarMenuId } from "@/lib/dashboard-data";

interface AdminLayoutProps {
  children: React.ReactNode;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenMobileSearch: () => void;
  onOpenNotifications: () => void;
  onToggleThemeNotice: () => void;
}

export function AdminLayout({
  children,
  searchQuery,
  onSearchChange,
  onOpenMobileSearch,
  onOpenNotifications,
  onToggleThemeNotice,
}: AdminLayoutProps) {
  const [activeMenu, setActiveMenu] = useState<SidebarMenuId>("dashboard");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-white text-[#111111]">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        isDrawerOpen={isDrawerOpen}
        onCloseDrawer={() => setIsDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onOpenMobileMenu={() => setIsDrawerOpen(true)}
          onOpenMobileSearch={onOpenMobileSearch}
          onOpenNotifications={onOpenNotifications}
          onToggleThemeNotice={onToggleThemeNotice}
        />

        <main className="flex-1 w-full">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
