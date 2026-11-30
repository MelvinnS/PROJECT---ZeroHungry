"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { ChefHat } from "lucide-react";

interface FoodImageProps {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

export const FoodImage: React.FC<FoodImageProps> = ({
  src,
  alt,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
  className = "",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-[#133E2B] text-white select-none ${className}`}
        aria-label={alt}
        role="img"
      >
        <div className="w-12 h-12 rounded-full bg-white/15 shadow-xs flex items-center justify-center mb-1">
          <ChefHat className="w-6 h-6 stroke-[1.8]" />
        </div>
        <span className="text-[11px] font-semibold tracking-wider uppercase text-white/80">
          Olahan Pangan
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
      priority={priority}
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
};
