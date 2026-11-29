import React from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  fullWidth?: boolean;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#14532D] hover:bg-[#15803D] text-white shadow-sm dark:bg-[#15803D] dark:hover:bg-[#16A34A]",
  secondary:
    "bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#14532D] border border-[#DCFCE7] dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-800/60",
  outline:
    "bg-white hover:bg-slate-50 text-slate-700 border border-[#E2E8F0] dark:bg-[#112419] dark:hover:bg-[#173122] dark:text-emerald-100 dark:border-emerald-900/60",
  danger:
    "bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 dark:bg-[#112419] dark:hover:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900/60",
  ghost:
    "bg-transparent hover:bg-slate-100 text-slate-600 dark:hover:bg-emerald-950/50 dark:text-emerald-200/80",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  href,
  fullWidth = false,
  className = "",
  children,
  disabled,
  type = "button",
  ...props
}) => {
  const classes = `inline-flex items-center justify-center rounded-full font-semibold transition-all duration-150 cursor-pointer select-none whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] ${
    VARIANT_CLASSES[variant]
  } ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled} {...props}>
      {children}
    </button>
  );
};
