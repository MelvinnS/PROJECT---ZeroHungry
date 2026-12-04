/**
 * Data Adapter Layer (Client Demo Mode - hanya aktif saat NODE_ENV !== "production").
 */

export interface AdminDataAdapter<T> {
  list: () => Promise<T[]>;
  save: (items: T[]) => Promise<void>;
}

export function createLocalStorageAdapter<T>(
  storageKey: string,
  fallbackData: T[]
): AdminDataAdapter<T> {
  const isProd = process.env.NODE_ENV === "production";
  return {
    async list(): Promise<T[]> {
      if (isProd || typeof window === "undefined") {
        return isProd ? [] : fallbackData;
      }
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
      if (isProd || typeof window === "undefined") return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {
        // Abaikan jika penyimpanan peramban penuh
      }
    },
  };
}
