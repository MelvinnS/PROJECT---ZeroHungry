import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { DemoReportsPage } from "@/components/admin/features/demo/DemoReportsPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminReportsRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Laporan Pengguna & Keamanan" />;
  }
  return <DemoReportsPage />;
}
