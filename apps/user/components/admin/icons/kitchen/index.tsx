"use client";

import React from "react";
import {
  ChefHat,
  CookingPot,
  Flame,
  Microwave,
  Refrigerator,
  Scale,
  Snowflake,
  Utensils,
  Zap,
} from "lucide-react";

export type KitchenIconId =
  | "spatula"
  | "sutil"
  | "wajan"
  | "kukusan"
  | "cobek"
  | "air-fryer"
  | "panci-presto"
  | "talenan"
  | "parutan"
  | "saringan"
  | "loyang"
  | "cetakan"
  | "pengocok"
  | "gelas-ukur"
  | "blender"
  | "kompor"
  | "oven"
  | "panci-rebus"
  | "rice-cooker"
  | "pisau"
  | "timbangan"
  | "lemari-es"
  | "freezer"
  | "umum";

export interface KitchenIconMeta {
  id: KitchenIconId;
  label: string;
  keywords: string[];
}

export const KITCHEN_ICON_OPTIONS: KitchenIconMeta[] = [
  { id: "spatula", label: "Spatula", keywords: ["spatula", "pengaduk", "silikon"] },
  { id: "sutil", label: "Sutil", keywords: ["sutil", "sodetan", "goreng"] },
  { id: "wajan", label: "Wajan / Deep Fryer", keywords: ["wajan", "teflon", "penggorengan", "deep fryer", "fryer"] },
  { id: "kukusan", label: "Kukusan / Dandang", keywords: ["kukusan", "dandang", "steam", "klakat"] },
  { id: "cobek", label: "Cobek & Ulekan", keywords: ["cobek", "ulekan", "lumpang", "alu"] },
  { id: "air-fryer", label: "Air Fryer", keywords: ["air fryer", "airfryer", "oven udara"] },
  { id: "panci-presto", label: "Panci Presto", keywords: ["presto", "tekanan"] },
  { id: "panci-rebus", label: "Panci Rebus", keywords: ["panci", "rebus", "kuali", "saucepan"] },
  { id: "rice-cooker", label: "Rice Cooker", keywords: ["rice cooker", "penanak nasi", "magic com"] },
  { id: "kompor", label: "Kompor", keywords: ["kompor", "api", "panggangan", "grill", "bakar"] },
  { id: "oven", label: "Oven / Microwave", keywords: ["oven", "microwave", "panggang"] },
  { id: "blender", label: "Blender / Chopper / Mixer", keywords: ["blender", "chopper", "mixer", "penggiling"] },
  { id: "pisau", label: "Pisau", keywords: ["pisau", "golok", "kupas"] },
  { id: "talenan", label: "Talenan", keywords: ["talenan", "alas potong"] },
  { id: "parutan", label: "Parutan", keywords: ["parutan", "serut", "grater"] },
  { id: "saringan", label: "Saringan", keywords: ["saringan", "ayakan", "tirisan", "strainer"] },
  { id: "pengocok", label: "Whisk / Pengocok", keywords: ["whisk", "pengocok", "kocokan"] },
  { id: "timbangan", label: "Timbangan Dapur", keywords: ["timbangan", "gram", "neraca"] },
  { id: "gelas-ukur", label: "Gelas Ukur", keywords: ["gelas ukur", "takaran", "sendok ukur"] },
  { id: "loyang", label: "Loyang", keywords: ["loyang", "tray", "nampan"] },
  { id: "cetakan", label: "Cetakan", keywords: ["cetakan", "mold", "muffin"] },
  { id: "lemari-es", label: "Lemari Es / Kulkas", keywords: ["kulkas", "lemari es", "pendingin", "chiller"] },
  { id: "freezer", label: "Freezer", keywords: ["freezer", "beku", "pembeku"] },
  { id: "umum", label: "Peralatan Umum", keywords: ["lainnya", "umum", "dapur"] },
];

export function matchKitchenIconId(name: string): KitchenIconId {
  const q = name.trim().toLowerCase();
  if (!q) return "umum";
  for (const item of KITCHEN_ICON_OPTIONS) {
    if (item.keywords.some((kw) => q.includes(kw))) {
      return item.id;
    }
  }
  return "umum";
}

function CustomSvg({
  children,
  className = "h-4 w-4",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function KitchenIcon({
  id,
  className = "h-4 w-4",
}: {
  id: KitchenIconId;
  className?: string;
}) {
  switch (id) {
    case "spatula":
      return (
        <CustomSvg className={className}>
          <path d="M14.5 3.5c1.8-1.2 4.3-.7 5.5 1.1 1.2 1.8.7 4.3-1.1 5.5l-3.4 2.2-4.4-6.6 3.4-2.2Z" />
          <path d="m12.8 8.7-8.3 9.8a1.4 1.4 0 0 0 2 2l9.8-8.3" />
        </CustomSvg>
      );
    case "sutil":
      return (
        <CustomSvg className={className}>
          <rect x="12" y="3" width="8" height="8" rx="1.5" />
          <path d="M14.5 5.5v3M17.5 5.5v3" />
          <path d="M12 11 4.5 19.5a1.2 1.2 0 0 0 1.7 1.7L14 13" />
        </CustomSvg>
      );
    case "wajan":
      return (
        <CustomSvg className={className}>
          <path d="M3 12h12a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <path d="M15 12h6" />
          <path d="M7 8c0-1 .8-1.5 1-2.5M11 8c0-1 .8-1.5 1-2.5" />
        </CustomSvg>
      );
    case "kukusan":
      return (
        <CustomSvg className={className}>
          <path d="M5 10h14v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7Z" />
          <path d="M4 10h16M7 10V7a5 5 0 0 1 10 0v3" />
          <path d="M9 14h.01M12 14h.01M15 14h.01" />
        </CustomSvg>
      );
    case "cobek":
      return (
        <CustomSvg className={className}>
          <path d="M4 13h16a8 8 0 0 1-16 0Z" />
          <path d="M8 20h8" />
          <path d="m15 13 3.5-6.5a1.5 1.5 0 0 1 2.6 1.4L18 13" />
        </CustomSvg>
      );
    case "air-fryer":
      return (
        <CustomSvg className={className}>
          <rect x="5" y="4" width="14" height="16" rx="3" />
          <path d="M5 13h14" />
          <path d="M10 16h4" />
          <circle cx="12" cy="8.5" r="1.5" />
        </CustomSvg>
      );
    case "panci-presto":
      return (
        <CustomSvg className={className}>
          <path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6Z" />
          <path d="M4 11h16M3 13h2M19 13h2" />
          <path d="M12 8V5m-2 0h4" />
        </CustomSvg>
      );
    case "talenan":
      return (
        <CustomSvg className={className}>
          <rect x="5" y="4" width="14" height="16" rx="2.5" />
          <circle cx="12" cy="7.5" r="1" />
        </CustomSvg>
      );
    case "parutan":
      return (
        <CustomSvg className={className}>
          <path d="M8 6h8l2 14H6L8 6Z" />
          <path d="M10 6V4a2 2 0 0 1 4 0v2" />
          <path d="M10 11h.01M14 11h.01M10 15h.01M14 15h.01" />
        </CustomSvg>
      );
    case "saringan":
      return (
        <CustomSvg className={className}>
          <path d="M4 10h11a5.5 5.5 0 0 1-11 0Z" />
          <path d="M15 10h5" />
          <path d="M7.5 13h4" />
        </CustomSvg>
      );
    case "loyang":
      return (
        <CustomSvg className={className}>
          <rect x="3" y="7" width="18" height="10" rx="2" />
          <path d="M6 10h12v4H6z" />
        </CustomSvg>
      );
    case "cetakan":
      return (
        <CustomSvg className={className}>
          <path d="M5 10h14l-1.5 8h-11L5 10Z" />
          <path d="M9 10V6a3 3 0 0 1 6 0v4" />
        </CustomSvg>
      );
    case "pengocok":
      return (
        <CustomSvg className={className}>
          <path d="M12 13v8" />
          <path d="M12 13c-3-2.5-4-6-2-8.5 1.2-1.5 2.8-1.5 4 0 2 2.5 1 6-2 8.5Z" />
          <path d="M12 13V4" />
        </CustomSvg>
      );
    case "gelas-ukur":
      return (
        <CustomSvg className={className}>
          <path d="M6 5h10l-1.5 14h-7L6 5Z" />
          <path d="M16 8h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2.5" />
          <path d="M9 9h3M9 12h2M9 15h3" />
        </CustomSvg>
      );
    case "blender":
      return (
        <CustomSvg className={className}>
          <path d="M7 4h10l-1.5 10h-7L7 4Z" />
          <rect x="7" y="14" width="10" height="6" rx="1.5" />
          <path d="M10 17h4" />
        </CustomSvg>
      );
    case "pisau":
      return (
        <CustomSvg className={className}>
          <path d="M18 3c-3 4-6 7-9 10l2.5 2.5L20 7a4 4 0 0 0-2-4Z" />
          <path d="m9 13-5 5a1.4 1.4 0 0 0 2 2l5-5" />
        </CustomSvg>
      );
    case "kompor":
      return <Flame className={className} aria-hidden="true" />;
    case "oven":
      return <Microwave className={className} aria-hidden="true" />;
    case "panci-rebus":
      return <CookingPot className={className} aria-hidden="true" />;
    case "rice-cooker":
      return <Zap className={className} aria-hidden="true" />;
    case "timbangan":
      return <Scale className={className} aria-hidden="true" />;
    case "lemari-es":
      return <Refrigerator className={className} aria-hidden="true" />;
    case "freezer":
      return <Snowflake className={className} aria-hidden="true" />;
    case "umum":
    default:
      return <Utensils className={className} aria-hidden="true" />;
  }
}

export function DefaultChefIcon({ className = "h-4 w-4" }: { className?: string }) {
  return <ChefHat className={className} aria-hidden="true" />;
}
