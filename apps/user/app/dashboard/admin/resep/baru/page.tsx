import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { RecipeCreatePage } from "@/components/admin/features/recipes/RecipeCreatePage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminRecipeCreateRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Tambah Resep Baru" />;
  }
  return <RecipeCreatePage />;
}
