"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/admin/supabase/database.types";
import { getPublicEnv } from "@/lib/admin/env";

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Klien Supabase khusus peramban (HANYA menggunakan ANON KEY publik).
 * Mengembalikan `null` apabila env Supabase belum dikonfigurasi (mode demo).
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const env = getPublicEnv();
  if (!env.isSupabaseReady || !env.supabaseUrl || !env.supabaseAnonKey) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient<Database>(
      env.supabaseUrl,
      env.supabaseAnonKey
    );
  }
  return browserClient;
}
