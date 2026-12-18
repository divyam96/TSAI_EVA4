import type { Metadata } from "next";
import "./globals.css";
import { HiveProvider } from "@/lib/hive-context";

export const metadata: Metadata = {
  title: "QueinB — Research Hive & Collective Understanding",
  description:
    "Attention-aware collaborative browsing workspace with living AI Knowledge Cards, Private Understanding Tabs, and Project Catch-Up Briefs.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-surface text-surface-on font-sans antialiased">
        <HiveProvider>{children}</HiveProvider>
      </body>
    </html>
  );
}
