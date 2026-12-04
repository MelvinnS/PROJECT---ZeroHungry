/**
 * Titik konfigurasi tunggal pemilih sumber data panel admin.
 * Mode produksi selalu memakai Supabase; mode demo hanya aktif di luar produksi.
 */

import { getDataMode, isSupabaseConfigured, type DataMode } from "@/lib/admin/env";

export type { DataMode };
export { getDataMode, isSupabaseConfigured };

export function isSupabaseDataMode(): boolean {
  if (process.env.NODE_ENV === "production") return true;
  return getDataMode() === "supabase" || isSupabaseConfigured();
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
