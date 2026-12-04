"use client";

import React, { useState } from "react";
import { IngredientsPage } from "@/components/admin/features/ingredients/IngredientsPage";
import { IngredientFormModal } from "@/components/admin/features/ingredients/IngredientFormModal";
import type { IngredientItem } from "@/lib/admin/dashboard-data";

export function DemoBahanPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IngredientItem | null>(null);

  return (
    <>
      <IngredientsPage
        onOpenAddModal={() => {
          setEditing(null);
          setModalOpen(true);
        }}
        onOpenEditModal={(item) => {
          setEditing(item);
          setModalOpen(true);
        }}
      />
      <IngredientFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        editingItem={editing}
      />
    </>
  );
}
