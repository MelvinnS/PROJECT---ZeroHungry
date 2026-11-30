import React from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";

export default function AdminNestedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayout>{children}</AdminLayout>;
}
