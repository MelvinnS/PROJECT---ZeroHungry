import React from "react";
import Image from "next/image";

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
  size?: number;
  variant?: "default" | "light" | "white";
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
  const isLight = variant === "light" || variant === "white";

  return (
    <div
      className={`relative inline-flex items-center shrink-0 select-none ${className}`}
      aria-label="Logo Dari Sisa Jadi Nilai"
    >
      <Image
        src={isLight ? "/images/logo-sirkula-light.png" : "/images/logo-sirkula.png"}
        alt="Logo Dari Sisa Jadi Nilai"
        width={finalWidth}
        height={finalHeight}
        priority
        className="object-contain h-auto w-auto max-h-[46px]"
      />
    </div>
  );
};
