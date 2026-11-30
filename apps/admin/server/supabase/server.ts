import "server-only";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getPublicEnv } from "@/lib/env";

/**
 * Klien Supabase SSR (HANYA memakai ANON KEY & sesi cookie pengguna).
 * Semua kueri lewat klien ini tunduk penuh pada Row Level Security (RLS).
 */
export async function createSupabaseServerClient(): Promise<
  SupabaseClient<Database>
> {
  const env = getPublicEnv();
  if (!env.isSupabaseReady || !env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      "Konfigurasi Supabase belum lengkap. Periksa variabel lingkungan admin."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Di Server Component read-only, penyegaran cookie ditangani oleh proxy.ts
        }
      },
    },
  });
}
