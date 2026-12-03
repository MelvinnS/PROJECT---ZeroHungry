import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { DemoAiMonitoringPage } from "@/components/admin/features/demo/DemoAiMonitoringPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminAiMonitoringRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Monitoring AI & Guardrails" />;
  }
  return <DemoAiMonitoringPage />;
}
