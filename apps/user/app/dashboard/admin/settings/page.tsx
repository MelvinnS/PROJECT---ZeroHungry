import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { DemoSettingsPage } from "@/components/admin/features/demo/DemoSettingsPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminSettingsRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Pengaturan Sistem" />;
  }
  return <DemoSettingsPage />;
}
