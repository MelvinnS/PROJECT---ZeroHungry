import { AdminComingSoon } from "@/components/admin/layout/AdminComingSoon";
import { EducationManagerPage } from "@/components/admin/features/education/EducationManagerPage";
import { isDemoModuleDisabled } from "@/lib/admin/demo-gate";

export default function AdminEducationRoute() {
  if (isDemoModuleDisabled()) {
    return <AdminComingSoon title="Konten Edukasi" />;
  }
  return <EducationManagerPage />;
}
