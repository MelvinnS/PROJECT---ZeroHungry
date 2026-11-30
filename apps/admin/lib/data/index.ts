/**
 * Titik konfigurasi tunggal pemilih sumber data `apps/admin`.
 * Mode ditentukan oleh `NEXT_PUBLIC_DATA_MODE=supabase|demo` (bawaan "demo"
 * apabila variabel lingkungan Supabase belum lengkap).
 */

import { getDataMode, isSupabaseConfigured, type DataMode } from "@/lib/env";

export type { DataMode };
export { getDataMode, isSupabaseConfigured };

export function isSupabaseDataMode(): boolean {
  return getDataMode() === "supabase";
}

export function selectDataAdapter<T>(adapters: {
  demo: T;
  supabase?: T;
}): T {
  if (isSupabaseDataMode() && adapters.supabase !== undefined) {
    return adapters.supabase;
  }
  return adapters.demo;
}
