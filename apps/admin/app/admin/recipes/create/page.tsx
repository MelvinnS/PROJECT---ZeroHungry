import React, { Suspense } from "react";
import { RecipeCreateView } from "@/components/features/recipes/RecipeCreateView";

export default function AdminRecipeCreatePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#64748B]">Memuat form resep...</div>}>
      <RecipeCreateView />
    </Suspense>
  );
}
