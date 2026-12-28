import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KaamJawal – Jobs near you",
  description: "Simple local jobs in Chakan & Rajgurunagar. Free for workers.",
  appleWebApp: { capable: true, title: "KaamJawal", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#dc2626", width: "device-width", initialScale: 1, maximumScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={`${geist.className} antialiased bg-gray-50 text-gray-900`}>{children}</body>
    </html>
  );
}
