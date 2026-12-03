"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ADMIN_PROFILE,
  EXTENDED_HISTORY_ACTIVITIES,
  INITIAL_ACTIVITY_FEED,
  INITIAL_INGREDIENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_STAT_CARDS,
  type ActivityFeedItemData,
  type AdminRoute,
  type IngredientItem,
  type NotificationItemData,
  type StatCardData,
} from "@/lib/admin/dashboard-data";
import type { ProfileFormValues } from "@/lib/admin/profile-validation";
import { useToast } from "@/components/admin/ui/ToastProvider";

export type ThemeMode = "light" | "dark";
export type ThemePreference = "light" | "dark" | "system";
export type GlobalPeriod = "7d" | "30d" | "quarter" | "custom";

export interface AdminPreferences {
  themePreference: ThemePreference;
  language: "id" | "en";
  dateFormat: "DD MMM YYYY" | "YYYY-MM-DD";
  notifEmail: boolean;
  notifPush: boolean;
  notifDailyDigest: boolean;
  density: "comfortable" | "compact";
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  category: "profile" | "recipe" | "ingredient" | "partner" | "system";
}

interface AdminStoreValue {
  activeRoute: AdminRoute;
  navigate: (route: AdminRoute) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemePreference: (pref: ThemePreference) => void;
  globalPeriod: GlobalPeriod;
  setGlobalPeriod: (period: GlobalPeriod) => void;
  profile: ProfileFormValues & { role: string; initials: string };
  updateProfile: (next: ProfileFormValues) => Promise<void>;
  preferences: AdminPreferences;
  updatePreferences: (next: Partial<AdminPreferences>) => void;
  stats: StatCardData[];
  activities: ActivityFeedItemData[];
  historyActivities: ActivityFeedItemData[];
  approveActivity: (id: string) => void;
  rejectActivity: (id: string, reason: string) => void;
  welcomeVolunteer: (id: string) => void;
  notifications: NotificationItemData[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  ingredients: IngredientItem[];
  totalIngredientsCount: number;
  addIngredient: (item: Omit<IngredientItem, "id" | "sku" | "isNew">) => void;
  updateIngredient: (
    id: string,
    item: Omit<IngredientItem, "id" | "sku">
  ) => void;
  deleteIngredient: (id: string) => void;
  bulkDeleteIngredients: (ids: string[]) => void;
  auditLogs: AuditLogEntry[];
  addAuditLog: (
    action: string,
    target: string,
    category: AuditLogEntry["category"]
  ) => void;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

export function useAdminStore() {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) {
    throw new Error("useAdminStore must be used within AdminStoreProvider");
  }
  return ctx;
}

const THEME_STORAGE_KEY = "food-rescue-admin-theme-v2";
const PROFILE_STORAGE_KEY = "food-rescue-admin-profile-v1";
const PREFS_STORAGE_KEY = "food-rescue-admin-prefs-v1";

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const INITIAL_PROFILE_STATE: ProfileFormValues & {
  role: string;
  initials: string;
} = {
  fullName: ADMIN_PROFILE.name,
  displayName: ADMIN_PROFILE.name,
  email: ADMIN_PROFILE.email,
  phone: "+6281234567890",
  role: ADMIN_PROFILE.role,
  unit: "Operasional & Kurasi Nasional",
  location: "Jakarta Selatan, Indonesia",
  timezone: "Asia/Jakarta (WIB)",
  language: "id",
  bio: "Koordinator utama ekosistem penyelamatan pangan nasional & pengawasan standar SDG 12.3.",
  avatarUrl: "",
  initials: ADMIN_PROFILE.initials,
};

const INITIAL_PREFS: AdminPreferences = {
  themePreference: "light",
  language: "id",
  dateFormat: "DD MMM YYYY",
  notifEmail: true,
  notifPush: true,
  notifDailyDigest: false,
  density: "compact",
};

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "log-1",
    actor: "Siti Rahmawati",
    action: "Menyetujui resep",
    target: "Puding Roti Apel Karamel",
    timestamp: "Hari ini, 11:20 WIB",
    category: "recipe",
  },
  {
    id: "log-2",
    actor: "Siti Rahmawati",
    action: "Memperbarui komoditas",
    target: "Pisang Cavendish (BHN-001)",
    timestamp: "Hari ini, 09:45 WIB",
    category: "ingredient",
  },
  {
    id: "log-3",
    actor: "Siti Rahmawati",
    action: "Login sesi admin",
    target: "Chrome • Windows 11",
    timestamp: "Hari ini, 08:15 WIB",
    category: "system",
  },
];

const PERIOD_MULTIPLIERS: Record<GlobalPeriod, number> = {
  "7d": 0.28,
  "30d": 1,
  quarter: 2.35,
  custom: 1.45,
};

const ROUTE_PATHS: Record<AdminRoute, string> = {
  dashboard: "/dashboard/admin",
  pengguna: "/dashboard/admin/pengguna",
  bahan: "/dashboard/admin/bahan",
  resep: "/dashboard/admin/resep",
  "resep-baru": "/dashboard/admin/resep/baru",
  edukasi: "/dashboard/admin/konten-edukasi",
  peta: "/dashboard/admin/peta-kuliner",
  pengaturan: "/dashboard/admin/settings",
  login: "/admin/masuk",
};

function pathToAdminRoute(pathname: string | null): AdminRoute {
  if (!pathname || pathname === "/" || pathname === "/dashboard/admin") return "dashboard";
  if (pathname.startsWith("/dashboard/admin/pengguna") || pathname.startsWith("/dashboard/admin/users"))
    return "pengguna";
  if (pathname.startsWith("/dashboard/admin/bahan")) return "bahan";
  if (pathname.startsWith("/dashboard/admin/resep/baru") || pathname.startsWith("/dashboard/admin/recipes/create"))
    return "resep-baru";
  if (pathname.startsWith("/dashboard/admin/resep") || pathname.startsWith("/dashboard/admin/moderation"))
    return "resep";
  if (pathname.startsWith("/dashboard/admin/konten-edukasi") || pathname.startsWith("/dashboard/admin/education"))
    return "edukasi";
  if (pathname.startsWith("/dashboard/admin/peta-kuliner") || pathname.startsWith("/dashboard/admin/culinary-map"))
    return "peta";
  if (pathname.startsWith("/dashboard/admin/settings")) return "pengaturan";
  return "dashboard";
}

export function AdminStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const activeRoute = useMemo(() => pathToAdminRoute(pathname), [pathname]);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [globalPeriod, setGlobalPeriod] = useState<GlobalPeriod>("30d");
  const [profile, setProfile] = useState(INITIAL_PROFILE_STATE);
  const [preferences, setPreferences] = useState<AdminPreferences>(INITIAL_PREFS);
  const [baseStats, setBaseStats] = useState<StatCardData[]>(INITIAL_STAT_CARDS);
  const [activities, setActivities] = useState<ActivityFeedItemData[]>(
    INITIAL_ACTIVITY_FEED
  );
  const [historyActivities, setHistoryActivities] = useState<
    ActivityFeedItemData[]
  >(EXTENDED_HISTORY_ACTIVITIES);
  const [notifications, setNotifications] = useState<NotificationItemData[]>(
    INITIAL_NOTIFICATIONS
  );
  const [ingredients, setIngredients] =
    useState<IngredientItem[]>(INITIAL_INGREDIENTS);
  const [totalIngredientsCount, setTotalIngredientsCount] = useState(148);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const addAuditLog = useCallback(
    (
      action: string,
      target: string,
      category: AuditLogEntry["category"]
    ) => {
      const timeStr = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setAuditLogs((prev) => [
        {
          id: `log-${Date.now()}`,
          actor: profile.displayName,
          action,
          target,
          timestamp: `Hari ini, ${timeStr} WIB`,
          category,
        },
        ...prev,
      ]);
    },
    [profile.displayName]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as
      | ThemeMode
      | null;
    const initialTheme: ThemeMode = savedTheme === "dark" ? "dark" : "light";
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    const savedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    const savedPrefs = window.localStorage.getItem(PREFS_STORAGE_KEY);

    const raf = window.requestAnimationFrame(() => {
      setTheme(initialTheme);
      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile) as Partial<ProfileFormValues>;
          setProfile((prev) => ({
            ...prev,
            ...parsed,
            initials: computeInitials(parsed.fullName ?? prev.fullName),
          }));
        } catch {
          // ignore
        }
      }
      if (savedPrefs) {
        try {
          const parsed = JSON.parse(savedPrefs) as Partial<AdminPreferences>;
          setPreferences((prev) => ({ ...prev, ...parsed }));
        } catch {
          // ignore
        }
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const applyThemeMode = useCallback((mode: ThemeMode) => {
    setTheme(mode);
    document.documentElement.classList.toggle("dark", mode === "dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    applyThemeMode(next);
    setPreferences((p) => ({ ...p, themePreference: next }));
  }, [theme, applyThemeMode]);

  const setThemePreference = useCallback(
    (pref: ThemePreference) => {
      setPreferences((prev) => {
        const next = { ...prev, themePreference: pref };
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
      if (pref === "system") {
        const isDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches;
        applyThemeMode(isDark ? "dark" : "light");
      } else {
        applyThemeMode(pref);
      }
    },
    [applyThemeMode]
  );

  const updatePreferences = useCallback(
    (next: Partial<AdminPreferences>) => {
      setPreferences((prev) => {
        const merged = { ...prev, ...next };
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });
      if (next.themePreference) {
        setThemePreference(next.themePreference);
      }
      addAuditLog("Memperbarui preferensi", "Preferensi Tampilan", "profile");
    },
    [addAuditLog, setThemePreference]
  );

  const updateProfile = useCallback(
    async (nextValues: ProfileFormValues) => {
      const snapshot = profile;
      const updated = {
        ...profile,
        ...nextValues,
        initials: computeInitials(nextValues.fullName),
      };
      // Optimistic update
      setProfile(updated);
      try {
        await new Promise((res) => window.setTimeout(res, 650));
        window.localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify(nextValues)
        );
        addAuditLog("Memperbarui profil", updated.displayName, "profile");
        showToast({
          message: "Profil berhasil diperbarui",
          tone: "success",
        });
      } catch {
        // Rollback on failure
        setProfile(snapshot);
        showToast({
          message: "Gagal menyimpan profil, perubahan dikembalikan.",
          tone: "warning",
        });
      }
    },
    [profile, addAuditLog, showToast]
  );

  const stats = useMemo(() => {
    const mult = PERIOD_MULTIPLIERS[globalPeriod];
    if (mult === 1) return baseStats;
    return baseStats.map((s) =>
      s.id === "total-pengguna"
        ? s
        : { ...s, value: Math.max(1, Math.round(s.value * mult)) }
    );
  }, [baseStats, globalPeriod]);

  const navigate = useCallback(
    (route: AdminRoute) => {
      const targetPath = ROUTE_PATHS[route] ?? "/dashboard/admin";
      if (pathname !== targetPath) {
        router.push(targetPath);
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [pathname, router]
  );

  const approveActivity = useCallback(
    (id: string) => {
      const target = activities.find((a) => a.id === id);
      if (!target) return;

      const isPartner = target.category === "partner";
      const updateList = (list: ActivityFeedItemData[]) =>
        list.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "approved" as const,
                badge: {
                  label: isPartner ? "Terverifikasi" : "Disetujui",
                  variant: "green" as const,
                },
                isNew: true,
              }
            : item
        );

      setActivities(updateList);
      setHistoryActivities(updateList);

      if (isPartner) {
        setBaseStats((prev) =>
          prev.map((s) =>
            s.id === "usaha-terverifikasi"
              ? { ...s, value: s.value + 1 }
              : s
          )
        );
      } else if (target.category === "recipe") {
        setBaseStats((prev) =>
          prev.map((s) =>
            s.id === "total-resep" ? { ...s, value: s.value + 1 } : s
          )
        );
      }

      addAuditLog(
        isPartner ? "Memverifikasi mitra" : "Menyetujui resep",
        target.title,
        isPartner ? "partner" : "recipe"
      );

      showToast({
        message: isPartner
          ? `${target.title} berhasil diverifikasi.`
          : `Resep "${target.title}" disetujui.`,
        tone: "success",
      });
    },
    [activities, addAuditLog, showToast]
  );

  const rejectActivity = useCallback(
    (id: string, reason: string) => {
      const target = activities.find((a) => a.id === id);
      if (!target) return;

      const updateList = (list: ActivityFeedItemData[]) =>
        list.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "rejected" as const,
                badge: {
                  label: "Ditolak",
                  variant: "red" as const,
                },
                detailNote: `Alasan penolakan: ${reason}`,
                isNew: true,
              }
            : item
        );

      setActivities(updateList);
      setHistoryActivities(updateList);
      addAuditLog("Menolak pengajuan", target.title, "recipe");
      showToast({
        message: `Pengajuan "${target.title}" ditolak.`,
        tone: "warning",
      });
    },
    [activities, addAuditLog, showToast]
  );

  const welcomeVolunteer = useCallback(
    (id: string) => {
      const target = activities.find((a) => a.id === id);
      if (!target) return;
      addAuditLog("Mengirim sambutan", target.title, "system");
      showToast({
        message: `Pesan sambutan terkirim ke ${target.title}.`,
        tone: "success",
      });
    },
    [activities, addAuditLog, showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast({
      message: "Semua notifikasi ditandai sudah dibaca.",
      tone: "info",
    });
  }, [showToast]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const addIngredient = useCallback(
    (data: Omit<IngredientItem, "id" | "sku" | "isNew">) => {
      const nextNum = totalIngredientsCount + 1;
      const newItem: IngredientItem = {
        ...data,
        id: `ing-${Date.now()}`,
        sku: `BHN-${String(nextNum).padStart(3, "0")}`,
        isNew: true,
      };
      setIngredients((prev) => [newItem, ...prev]);
      setTotalIngredientsCount((c) => c + 1);
      addAuditLog("Menambah komoditas", newItem.name, "ingredient");
      showToast({
        message: "Bahan berhasil disimpan",
        tone: "success",
      });
    },
    [totalIngredientsCount, addAuditLog, showToast]
  );

  const updateIngredient = useCallback(
    (id: string, data: Omit<IngredientItem, "id" | "sku">) => {
      setIngredients((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...data, isNew: true } : item
        )
      );
      addAuditLog("Mengedit komoditas", data.name, "ingredient");
      showToast({
        message: "Perubahan bahan berhasil disimpan",
        tone: "success",
      });
    },
    [addAuditLog, showToast]
  );

  const deleteIngredient = useCallback(
    (id: string) => {
      const idx = ingredients.findIndex((i) => i.id === id);
      if (idx === -1) return;
      const removed = ingredients[idx];

      setIngredients((prev) => prev.filter((i) => i.id !== id));
      setTotalIngredientsCount((c) => Math.max(0, c - 1));
      addAuditLog("Menghapus komoditas", removed.name, "ingredient");

      showToast({
        message: `"${removed.name}" dihapus dari daftar.`,
        tone: "warning",
        actionLabel: "Urungkan",
        onAction: () => {
          setIngredients((prev) => {
            const copy = [...prev];
            copy.splice(Math.min(idx, copy.length), 0, removed);
            return copy;
          });
          setTotalIngredientsCount((c) => c + 1);
          showToast({
            message: `"${removed.name}" dipulihkan.`,
            tone: "info",
          });
        },
      });
    },
    [ingredients, addAuditLog, showToast]
  );

  const bulkDeleteIngredients = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const removed = ingredients.filter((i) => ids.includes(i.id));
      setIngredients((prev) => prev.filter((i) => !ids.includes(i.id)));
      setTotalIngredientsCount((c) => Math.max(0, c - removed.length));
      addAuditLog(
        "Hapus massal komoditas",
        `${removed.length} item`,
        "ingredient"
      );
      showToast({
        message: `${removed.length} komoditas dihapus.`,
        tone: "warning",
        actionLabel: "Urungkan",
        onAction: () => {
          setIngredients((prev) => [...removed, ...prev]);
          setTotalIngredientsCount((c) => c + removed.length);
        },
      });
    },
    [ingredients, addAuditLog, showToast]
  );

  return (
    <AdminStoreContext.Provider
      value={{
        activeRoute,
        navigate,
        theme,
        toggleTheme,
        setThemePreference,
        globalPeriod,
        setGlobalPeriod,
        profile,
        updateProfile,
        preferences,
        updatePreferences,
        stats,
        activities,
        historyActivities,
        approveActivity,
        rejectActivity,
        welcomeVolunteer,
        notifications,
        unreadNotificationsCount,
        markAllNotificationsRead,
        markNotificationRead,
        ingredients,
        totalIngredientsCount,
        addIngredient,
        updateIngredient,
        deleteIngredient,
        bulkDeleteIngredients,
        auditLogs,
        addAuditLog,
      }}
    >
      {children}
    </AdminStoreContext.Provider>
  );
}
