import { redirect } from "next/navigation";

export default function OldAdminResepRedirectPage() {
  redirect("/dashboard/admin/resep");
}
