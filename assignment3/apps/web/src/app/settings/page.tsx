"use client";

import React from "react";
import { PrivacySettingsView } from "@/features/governance/PrivacySettingsView";
import { AppShell } from "@/features/shell/AppShell";

export default function SettingsPage() {
  return (
    <AppShell activeView="settings">
      <PrivacySettingsView />
    </AppShell>
  );
}
