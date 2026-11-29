import React from "react";
import { CheckCircle2, AlertTriangle, XCircle, Clock, ShieldCheck } from "lucide-react";

export type SirkulaStatus =
  | "aman"
  | "waspada"
  | "tidak_aman"
  | "segar"
  | "segera_olah"
  | "kritis"
  | "aktif"
  | "terverifikasi"
  | "menunggu"
  | "butuh_klarifikasi"
  | "diblokir"
  | "ditolak"
  | "published"
  | "draft"
  | "disetujui"
  | "revisi";

interface StatusConfig {
  label: string;
  classes: string;
  dot: string;
  icon?: React.ComponentType<{ className?: string }>;
}

const STATUS_MAP: Record<SirkulaStatus, StatusConfig> = {
  aman: {
    label: "Aman",
    classes:
      "bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
    icon: CheckCircle2,
  },
  waspada: {
    label: "Waspada",
    classes:
      "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
    dot: "bg-[#E8A317] dark:bg-amber-400",
    icon: AlertTriangle,
  },
  tidak_aman: {
    label: "Tidak Aman",
    classes:
      "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50",
    dot: "bg-[#DC2626] dark:bg-rose-400",
    icon: XCircle,
  },
  segar: {
    label: "Segar",
    classes:
      "bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
  },
  segera_olah: {
    label: "Segera Olah",
    classes:
      "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
    dot: "bg-[#E8A317] dark:bg-amber-400",
  },
  kritis: {
    label: "Kritis",
    classes:
      "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50",
    dot: "bg-[#DC2626] dark:bg-rose-400",
  },
  aktif: {
    label: "Aktif",
    classes:
      "bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
    icon: CheckCircle2,
  },
  terverifikasi: {
    label: "Terverifikasi",
    classes:
      "bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
    icon: ShieldCheck,
  },
  menunggu: {
    label: "Menunggu Verifikasi",
    classes:
      "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
    dot: "bg-[#E8A317] dark:bg-amber-400",
    icon: Clock,
  },
  butuh_klarifikasi: {
    label: "Butuh Klarifikasi",
    classes:
      "bg-[#EFF6FC] text-[#2F6BA6] dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800/50",
    dot: "bg-[#3B82C4] dark:bg-sky-400",
  },
  diblokir: {
    label: "Diblokir",
    classes:
      "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50",
    dot: "bg-[#DC2626] dark:bg-rose-400",
    icon: XCircle,
  },
  ditolak: {
    label: "Ditolak",
    classes:
      "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800/50",
    dot: "bg-[#DC2626] dark:bg-rose-400",
    icon: XCircle,
  },
  published: {
    label: "Published",
    classes:
      "bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
  },
  draft: {
    label: "Draft",
    classes:
      "bg-slate-100 text-slate-700 dark:bg-emerald-950/50 dark:text-emerald-200/80 border-slate-200 dark:border-emerald-800/40",
    dot: "bg-slate-400 dark:bg-emerald-400/60",
  },
  disetujui: {
    label: "Disetujui",
    classes:
      "bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dot: "bg-[#15803D] dark:bg-emerald-400",
    icon: CheckCircle2,
  },
  revisi: {
    label: "Perlu Revisi",
    classes:
      "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/50",
    dot: "bg-[#E8A317] dark:bg-amber-400",
  },
};

interface StatusBadgeProps {
  status: SirkulaStatus;
  labelOverride?: string;
  showIcon?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  labelOverride,
  showIcon = false,
  className = "",
}) => {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${cfg.classes} ${className}`}
    >
      {showIcon && Icon ? (
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} aria-hidden="true" />
      )}
      <span>{labelOverride ?? cfg.label}</span>
    </span>
  );
};
