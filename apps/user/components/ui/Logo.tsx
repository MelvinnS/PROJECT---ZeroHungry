import React from "react";
import Image from "next/image";

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  size?: number;
  variant?: "default" | "white";
}

export const Logo: React.FC<LogoProps> = ({
  className = "",
  width = 140,
  height = 42,
  size,
  variant = "default",
}) => {
  const finalWidth = size ? size * 3.2 : width;
  const finalHeight = size ? size : height;

  return (
    <div
      className={`relative inline-flex items-center shrink-0 select-none ${className}`}
      aria-label="Logo Sirkula"
    >
      <Image
        src="/images/logo-sirkula.png"
        alt="Sirkula Logo"
        width={finalWidth}
        height={finalHeight}
        priority
        className={`object-contain h-auto w-auto max-h-[46px] ${
          variant === "white" ? "brightness-0 invert" : ""
        }`}
      />
    </div>
  );
};
