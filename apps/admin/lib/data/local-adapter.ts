/**
 * Data Adapter Layer (Client Demo Mode)
 * Seluruh akses data admin melewati interface async agar siap diganti API/Supabase.
 */

export interface AdminDataAdapter<T> {
  list: () => Promise<T[]>;
  save: (items: T[]) => Promise<void>;
}

export function createLocalStorageAdapter<T>(
  storageKey: string,
  fallbackData: T[]
): AdminDataAdapter<T> {
  return {
    async list(): Promise<T[]> {
      if (typeof window === "undefined") return fallbackData;
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return fallbackData;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : fallbackData;
      } catch {
        return fallbackData;
      }
    },
    async save(items: T[]): Promise<void> {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {
        // Abaikan jika penyimpanan peramban penuh
      }
    },
  };
}
