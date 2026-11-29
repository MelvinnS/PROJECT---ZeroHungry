"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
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
} from "@/lib/dashboard-data";
import { useToast } from "@/components/ui/ToastProvider";

export type ThemeMode = "light" | "dark";

interface AdminStoreValue {
  activeRoute: AdminRoute;
  navigate: (route: AdminRoute) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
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
  updateIngredient: (id: string, item: Omit<IngredientItem, "id" | "sku">) => void;
  deleteIngredient: (id: string) => void;
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null);

export function useAdminStore() {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) {
    throw new Error("useAdminStore must be used within AdminStoreProvider");
  }
  return ctx;
}

const THEME_STORAGE_KEY = "food-rescue-admin-theme";

export function AdminStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [activeRoute, setActiveRoute] = useState<AdminRoute>("dashboard");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [stats, setStats] = useState<StatCardData[]>(INITIAL_STAT_CARDS);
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
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY) as
      | ThemeMode
      | null;
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const initial: ThemeMode = saved ?? (prefersDark ? "dark" : "light");
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const navigate = useCallback((route: AdminRoute) => {
    setActiveRoute(route);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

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
        setStats((prev) =>
          prev.map((s) =>
            s.id === "usaha-terverifikasi"
              ? { ...s, value: s.value + 1 }
              : s
          )
        );
      } else if (target.category === "recipe") {
        setStats((prev) =>
          prev.map((s) =>
            s.id === "total-resep" ? { ...s, value: s.value + 1 } : s
          )
        );
      }

      showToast({
        message: isPartner
          ? `${target.title} berhasil diverifikasi.`
          : `Resep "${target.title}" disetujui.`,
        tone: "success",
      });
    },
    [activities, showToast]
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
      showToast({
        message: `Pengajuan "${target.title}" ditolak.`,
        tone: "warning",
      });
    },
    [activities, showToast]
  );

  const welcomeVolunteer = useCallback(
    (id: string) => {
      const target = activities.find((a) => a.id === id);
      if (!target) return;
      showToast({
        message: `Pesan sambutan terkirim ke ${target.title}.`,
        tone: "success",
      });
    },
    [activities, showToast]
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
      showToast({
        message: "Bahan berhasil disimpan",
        tone: "success",
      });
    },
    [totalIngredientsCount, showToast]
  );

  const updateIngredient = useCallback(
    (id: string, data: Omit<IngredientItem, "id" | "sku">) => {
      setIngredients((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...data, isNew: true } : item
        )
      );
      showToast({
        message: "Perubahan bahan berhasil disimpan",
        tone: "success",
      });
    },
    [showToast]
  );

  const deleteIngredient = useCallback(
    (id: string) => {
      const idx = ingredients.findIndex((i) => i.id === id);
      if (idx === -1) return;
      const removed = ingredients[idx];

      setIngredients((prev) => prev.filter((i) => i.id !== id));
      setTotalIngredientsCount((c) => Math.max(0, c - 1));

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
    [ingredients, showToast]
  );

  return (
    <AdminStoreContext.Provider
      value={{
        activeRoute,
        navigate,
        theme,
        toggleTheme,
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
      }}
    >
      {children}
    </AdminStoreContext.Provider>
  );
}
