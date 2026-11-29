"use client";

import React, { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { HeroSection } from "@/components/features/dashboard/HeroSection";
import { StatCard } from "@/components/features/dashboard/StatCard";
import { ImpactBanner } from "@/components/features/dashboard/ImpactBanner";
import { UserGrowthChart } from "@/components/features/dashboard/UserGrowthChart";
import { ActivityFeed } from "@/components/features/dashboard/ActivityFeed";
import {
  DashboardModals,
  type ActiveModalType,
} from "@/components/features/dashboard/DashboardModals";
import { STAT_CARDS } from "@/lib/dashboard-data";

export default function AdminDashboardPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);

  return (
    <AdminLayout
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onOpenMobileSearch={() => setActiveModal("mobile-search")}
      onOpenNotifications={() => setActiveModal("notifications")}
      onToggleThemeNotice={() => setActiveModal("theme-notice")}
    >
      <div className="flex flex-col gap-6">
        {/* Hero Section */}
        <HeroSection
          onDownloadRecap={() => setActiveModal("download-recap")}
          onAddBatch={() => setActiveModal("add-batch")}
        />

        {/* Stat Cards Grid (4 cols desktop, 2 cols tablet/mobile, 1 col <400px) */}
        <section aria-label="Ringkasan statistik utama">
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {STAT_CARDS.map((stat) => (
              <StatCard
                key={stat.id}
                stat={stat}
                onClick={() => setActiveModal("view-report")}
              />
            ))}
          </div>
        </section>

        {/* Full-Width Impact Banner */}
        <ImpactBanner onViewReport={() => setActiveModal("view-report")} />

        {/* Bottom 2-Column Grid (~65% / ~35%) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] gap-6 items-start">
          <UserGrowthChart />
          <ActivityFeed
            onOpenHistory={() => setActiveModal("notifications")}
            onSelectActivity={() => setActiveModal("notifications")}
          />
        </div>
      </div>

      <DashboardModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
    </AdminLayout>
  );
}
