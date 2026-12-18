"use client";

import React from "react";
import { AppShell } from "@/features/shell";
import { PrivacySettingsView } from "@/features/governance";

export default function SettingsPage() {
  return (
    <AppShell activeQuickView="settings">
      <div className="max-w-4xl mx-auto px-6 py-6">
        <PrivacySettingsView />
      </div>
    </AppShell>
  );
}
