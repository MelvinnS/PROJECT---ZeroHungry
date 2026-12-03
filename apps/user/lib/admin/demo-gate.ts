import { isSupabaseConfigured } from "@/lib/supabase/config";

export function isDemoModuleDisabled(): boolean {
  return process.env.NODE_ENV === "production" || isSupabaseConfigured();
}
