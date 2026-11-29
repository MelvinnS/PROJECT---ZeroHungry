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
import { useAdminStore } from "@/lib/admin-store";
import type { IngredientItem } from "@/lib/dashboard-data";

export default function AdminHomePage() {
  const { activeRoute, navigate, stats } = useAdminStore();
  const [exportOpen, setExportOpen] = useState(false);
  const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] =
    useState<IngredientItem | null>(null);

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
                  onClick={(s) => navigate(s.targetRoute)}
                />
              ))}
            </div>
          </section>

          <ImpactBanner onViewReport={() => navigate("laporan")} />

          <div
            className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] gap-[14px] items-start"
            style={{ "--enter-index": 3 } as React.CSSProperties}
          >
            <UserGrowthChart />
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
