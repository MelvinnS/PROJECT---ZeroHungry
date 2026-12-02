import { redirect } from "next/navigation";

export default function OldAdminRedirectPage() {
  redirect("/dashboard/admin");
}
