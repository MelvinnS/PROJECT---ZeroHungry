"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ChefHat } from "lucide-react";

interface FoodImageProps {
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
}

export const FoodImage: React.FC<FoodImageProps> = ({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  className = "",
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#DCFCE7] to-[#BBF7D0] dark:from-[#14532D] dark:to-[#0B1911] text-[#14532D] dark:text-emerald-200 select-none ${className}`}
        aria-label={alt}
        role="img"
      >
        <ChefHat className="w-7 h-7 stroke-[1.8] mb-1" />
        <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
          Olahan SIRKULA
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
