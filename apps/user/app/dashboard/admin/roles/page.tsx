import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { RolesView } from "@/components/admin/features/roles/RolesView";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function RolesPage() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Peran & Hak Akses Admin" />;
  }
  return <RolesView />;
}
