import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { STEP_UP_COOKIE_NAME } from "@/server/auth/crypto";
import { apiOk, withAdminHandler } from "@/server/http";

export const POST = withAdminHandler(async () => {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete(STEP_UP_COOKIE_NAME);

  return apiOk({ signedOut: true });
});
