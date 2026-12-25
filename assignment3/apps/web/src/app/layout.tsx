import type { Metadata } from "next";
import React from "react";
import { HiveProvider } from "@/lib/hive-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "QueinB — Agentic Research Hive (v3)",
  description:
    "Forage Nectar, distill Local Wisdom from the Three Winds, decode Latent Wisdom Themes, and synthesize Collective Honey.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <HiveProvider>{children}</HiveProvider>
      </body>
    </html>
  );
}
