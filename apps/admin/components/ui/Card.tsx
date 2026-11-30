import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  muted?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className = "",
  muted = false,
  children,
  ...props
}) => {
  const surface = muted
    ? "bg-[#F8FAFC] dark:bg-[#0E1F15] border-[#E2E8F0] dark:border-emerald-950"
    : "bg-white dark:bg-[#112419] border-[#E2E8F0] dark:border-emerald-900/50";

  return (
    <div
      className={`rounded-2xl border shadow-sm transition-colors duration-150 ${surface} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
