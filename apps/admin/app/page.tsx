"use client";

import React, { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { HeroSection } from "@/components/features/dashboard/HeroSection";
import { StatCard } from "@/components/features/dashboard/StatCard";
import { ImpactBanner } from "@/components/features/dashboard/ImpactBanner";
import { UserGrowthChart } from "@/components/features/dashboard/UserGrowthChart";
import { ActivityFeed } from "@/components/features/dashboard/ActivityFeed";
import { ExportRecapModal } from "@/components/features/dashboard/ExportRecapModal";
import { IngredientsPage } from "@/components/features/ingredients/IngredientsPage";
import { IngredientFormModal } from "@/components/features/ingredients/IngredientFormModal";
import { RecipeModerationPage } from "@/components/features/recipes/RecipeModerationPage";
import { RecipeCreatePage } from "@/components/features/recipes/RecipeCreatePage";
import { EducationManagerPage } from "@/components/features/education/EducationManagerPage";
import { CulinaryMapPage } from "@/components/features/map/CulinaryMapPage";
import { AdminSectionPlaceholder } from "@/components/features/placeholder/AdminSectionPlaceholder";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassButton } from "@/components/ui/GlassButton";
import { useAdminStore, type GlobalPeriod } from "@/lib/admin-store";
import {
  formatNumberID,
  type GrowthPoint,
  type IngredientItem,
  type StatCardData,
} from "@/lib/dashboard-data";
import { ArrowRight, Calendar } from "lucide-react";

const PERIOD_CHIPS: { id: GlobalPeriod; label: string }[] = [
  { id: "7d", label: "7 Hari" },
  { id: "30d", label: "30 Hari" },
  { id: "quarter", label: "Kuartal Ini" },
  { id: "custom", label: "Kustom" },
];

export default function AdminHomePage() {
  const { activeRoute, navigate, stats, globalPeriod, setGlobalPeriod } =
    useAdminStore();
  const [exportOpen, setExportOpen] = useState(false);
  const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] =
    useState<IngredientItem | null>(null);
  const [drilldownStat, setDrilldownStat] = useState<StatCardData | null>(null);
  const [drilldownPoint, setDrilldownPoint] = useState<{
    point: GrowthPoint;
    period: string;
  } | null>(null);

  const currentRoute = activeRoute;

  const openAddIngredient = () => {
    setEditingIngredient(null);
    setIngredientModalOpen(true);
  };

  const openEditIngredient = (item: IngredientItem) => {
    setEditingIngredient(item);
    setIngredientModalOpen(true);
  };

  return (
    <AdminLayout>
      {currentRoute === "dashboard" ? (
        <div className="flex flex-col gap-[14px]">
          <HeroSection
            onDownloadRecap={() => setExportOpen(true)}
            onAddBatch={openAddIngredient}
          />

          {/* Global Period Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
              <Calendar className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
              Filter Periode Global:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {PERIOD_CHIPS.map((p) => (
                <GlassButton
                  key={p.id}
                  variant={globalPeriod === p.id ? "primary" : "ghost"}
                  onClick={() => setGlobalPeriod(p.id)}
                  className="h-[28px] px-3 text-[11px] whitespace-nowrap"
                >
                  {p.label}
                </GlassButton>
              ))}
            </div>
          </div>

          <section
            aria-label="Ringkasan statistik utama"
            className="admin-enter"
            style={{ "--enter-index": 1 } as React.CSSProperties}
          >
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-[14px]">
              {stats.map((stat) => (
                <StatCard
                  key={stat.id}
                  stat={stat}
                  onClick={(s) => setDrilldownStat(s)}
                />
              ))}
            </div>
          </section>

          <ImpactBanner onViewReport={() => navigate("laporan")} />

          <div
            className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] gap-[14px] items-start"
            style={{ "--enter-index": 3 } as React.CSSProperties}
          >
            <UserGrowthChart
              onSelectPoint={(pt, per) =>
                setDrilldownPoint({ point: pt, period: per })
              }
            />
            <ActivityFeed />
          </div>
        </div>
      ) : currentRoute === "bahan" ? (
        <IngredientsPage
          onOpenAddModal={openAddIngredient}
          onOpenEditModal={openEditIngredient}
        />
      ) : currentRoute === "resep" ? (
        <RecipeModerationPage />
      ) : currentRoute === "resep-baru" ? (
        <RecipeCreatePage />
      ) : currentRoute === "edukasi" ? (
        <EducationManagerPage />
      ) : currentRoute === "peta" ? (
        <CulinaryMapPage />
      ) : (
        <AdminSectionPlaceholder route={currentRoute} />
      )}

      {/* Drill-down Drawer for StatCard or Chart Point */}
      <GlassDrawer
        isOpen={Boolean(drilldownStat || drilldownPoint)}
        onClose={() => {
          setDrilldownStat(null);
          setDrilldownPoint(null);
        }}
        side="right"
        title={
          drilldownStat
            ? `Detail: ${drilldownStat.title}`
            : `Detail Titik: ${drilldownPoint?.point.label ?? ""}`
        }
        subtitle={
          drilldownStat
            ? drilldownStat.description
            : `Periode ${drilldownPoint?.period ?? ""}`
        }
      >
        <div className="p-4 space-y-4">
          {drilldownStat ? (
            <>
              <div className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-4">
                <p className="text-[11px] text-muted">Nilai Terukur</p>
                <p className="mt-1 text-[28px] font-bold text-[#1E6B43] tabular-nums">
                  {formatNumberID(drilldownStat.value)}
                </p>
                <p className="mt-1 text-[12px] text-muted">
                  Tren periode aktif: <strong>{drilldownStat.trend}</strong>
                </p>
              </div>
              <GlassButton
                variant="primary"
                onClick={() => {
                  const target = drilldownStat.targetRoute;
                  setDrilldownStat(null);
                  navigate(target);
                }}
                className="h-[36px] w-full text-[13px]"
              >
                <span>Buka Modul Terkait</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlassButton>
            </>
          ) : drilldownPoint ? (
            <div className="space-y-3">
              <div className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-4 space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-muted">Pertumbuhan Riil</span>
                  <strong>{formatNumberID(drilldownPoint.point.actual)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Tren Proyeksi</span>
                  <strong>
                    {formatNumberID(drilldownPoint.point.projected)}
                  </strong>
                </div>
              </div>
              <GlassButton
                variant="primary"
                onClick={() => {
                  setDrilldownPoint(null);
                  navigate("pengguna");
                }}
                className="h-[36px] w-full text-[13px]"
              >
                Lihat Manajemen Pengguna
              </GlassButton>
            </div>
          ) : null}
        </div>
      </GlassDrawer>

      <ExportRecapModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
      />

      <IngredientFormModal
        isOpen={ingredientModalOpen}
        onClose={() => setIngredientModalOpen(false)}
        editingItem={editingIngredient}
      />
    </AdminLayout>
  );
}
