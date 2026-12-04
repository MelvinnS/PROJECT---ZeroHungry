import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { CulinaryMapPage } from "@/components/admin/features/map/CulinaryMapPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminCulinaryMapRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Peta Kuliner Nusantara" />;
  }
  return <CulinaryMapPage />;
}
