import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Sidebar } from "@/components/layout/sidebar";
import { KeyboardShortcuts } from "@/components/layout/keyboard-shortcuts";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "Ship Mate - Quản lý giao hàng",
  description: "App quản lý sản phẩm, khách hàng và phiếu giao hàng",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="h-full flex">
        <Sidebar />
        <main className="flex-1 overflow-auto p-4 pt-16 md:p-6 md:pt-6">{children}</main>
        <KeyboardShortcuts />
        <Toaster richColors />
      </body>
    </html>
  );
}
