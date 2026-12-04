import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { DemoLandingEditorPage } from "@/components/admin/features/demo/DemoLandingEditorPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminLandingEditorRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Editor Konten Halaman Depan" />;
  }
  return <DemoLandingEditorPage />;
}
