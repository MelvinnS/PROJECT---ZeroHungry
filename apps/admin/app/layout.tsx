import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { AdminStoreProvider } from "@/lib/admin-store";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dasbor · Sirkula",
    template: "%s · Sirkula",
  },
  description:
    "Panel administrasi Sirkula untuk memantau ekosistem penyelamatan pangan nasional, pengguna, resep, dan mitra usaha.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-bg-page text-ink font-sans">
        <ToastProvider>
          <AdminStoreProvider>{children}</AdminStoreProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
