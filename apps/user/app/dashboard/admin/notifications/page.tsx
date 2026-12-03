import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { DemoNotificationsPage } from "@/components/admin/features/demo/DemoNotificationsPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminNotificationsRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Notifikasi & Siaran" />;
  }
  return <DemoNotificationsPage />;
}
