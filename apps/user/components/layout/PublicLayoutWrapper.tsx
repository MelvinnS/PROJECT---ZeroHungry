"use client";

import React from "react";
import { usePathname } from "next/navigation";

function isStandaloneRoute(pathname: string): boolean {
  return pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
}

export function PublicNavbarWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (isStandaloneRoute(pathname)) {
    return null;
  }
  return <>{children}</>;
}

export function PublicFooterWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (isStandaloneRoute(pathname)) {
    return null;
  }
  return <>{children}</>;
}

export function PublicMainWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isStandalone = isStandaloneRoute(pathname);

  return (
    <main
      className={
        isStandalone
          ? "flex-1 w-full"
          : "flex-1 w-full max-w-[1240px] mx-auto px-5 sm:px-8"
      }
    >
      {children}
    </main>
  );
}
