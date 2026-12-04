import { z } from "zod";

export type DataMode = "demo" | "supabase";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_DATA_MODE: z.enum(["demo", "supabase"]).optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20).optional(),
});

export interface PublicEnvResult {
  requestedMode: DataMode;
  effectiveMode: DataMode;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  isSupabaseReady: boolean;
  warnings: string[];
}

/**
 * Memvalidasi variabel lingkungan publik admin (tanpa kunci rahasia server).
 * Jika NEXT_PUBLIC_DATA_MODE=supabase tetapi URL/Anon Key belum lengkap atau
 * tidak valid, otomatis jatuh kembali ke mode "demo" agar UI tetap berjalan.
 */
export function parsePublicEnv(
  rawEnv: Record<string, string | undefined>
): PublicEnvResult {
  const warnings: string[] = [];
  const rawMode = rawEnv.NEXT_PUBLIC_DATA_MODE?.trim().toLowerCase();
  const requestedMode: DataMode = rawMode === "supabase" ? "supabase" : "demo";

  const cleanUrl = rawEnv.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined;
  const cleanAnon = rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || undefined;

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_DATA_MODE: requestedMode,
    NEXT_PUBLIC_SUPABASE_URL: cleanUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: cleanAnon,
  });

  const validUrl =
    cleanUrl && z.string().url().safeParse(cleanUrl).success ? cleanUrl : null;
  const validAnon =
    cleanAnon && cleanAnon.length >= 20 ? cleanAnon : null;

  if (!parsed.success) {
    if (cleanUrl && !validUrl) {
      warnings.push("NEXT_PUBLIC_SUPABASE_URL bukan URL yang valid.");
    }
    if (cleanAnon && !validAnon) {
      warnings.push("NEXT_PUBLIC_SUPABASE_ANON_KEY terlalu pendek atau tidak valid.");
    }
  }

  const isSupabaseReady = Boolean(validUrl && validAnon);

  if (requestedMode === "supabase" && !isSupabaseReady) {
    warnings.push(
      "NEXT_PUBLIC_DATA_MODE=supabase diminta, tetapi NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum lengkap. Otomatis memakai mode demo."
    );
  }

  const isProd = process.env.NODE_ENV === "production";
  const effectiveMode: DataMode =
    (requestedMode === "supabase" || isProd) && isSupabaseReady
      ? "supabase"
      : "demo";

  return {
    requestedMode,
    effectiveMode,
    supabaseUrl: validUrl,
    supabaseAnonKey: validAnon,
    isSupabaseReady,
    warnings,
  };
}

let cachedPublicEnv: PublicEnvResult | null = null;

export function getPublicEnv(): PublicEnvResult {
  if (cachedPublicEnv) return cachedPublicEnv;
  const result = parsePublicEnv({
    NEXT_PUBLIC_DATA_MODE: process.env.NEXT_PUBLIC_DATA_MODE,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  cachedPublicEnv = result;
  return result;
}

export function getDataMode(): DataMode {
  return getPublicEnv().effectiveMode;
}

export function isSupabaseConfigured(): boolean {
  return getPublicEnv().isSupabaseReady;
}
