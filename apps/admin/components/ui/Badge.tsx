import React from "react";

export type BadgeVariant =
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "outline";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary:
    "bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60",
  success:
    "bg-[#E8F3EC] text-[#15803D] dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60",
  warning:
    "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50",
  danger:
    "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/50",
  info:
    "bg-[#EFF6FC] text-[#2F6BA6] dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/50",
  neutral:
    "bg-slate-100 text-slate-700 dark:bg-emerald-950/40 dark:text-emerald-100/80 border border-slate-200/80 dark:border-emerald-800/40",
  outline:
    "bg-transparent text-slate-600 dark:text-emerald-200/80 border border-slate-200 dark:border-emerald-800/60",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  primary: "bg-[#14532D] dark:bg-emerald-400",
  success: "bg-[#15803D] dark:bg-emerald-400",
  warning: "bg-[#E8A317] dark:bg-amber-400",
  danger: "bg-[#DC2626] dark:bg-rose-400",
  info: "bg-[#3B82C4] dark:bg-sky-400",
  neutral: "bg-slate-500 dark:bg-emerald-300",
  outline: "bg-slate-400 dark:bg-emerald-400",
};

export const Badge: React.FC<BadgeProps> = ({
  variant = "primary",
  dot = false,
  className = "",
  children,
  ...props
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold leading-none whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};
