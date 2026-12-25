"use client";

import React, { use } from "react";
import { AppShell } from "@/features/shell/AppShell";
import { ProjectWorkspaceView } from "@/features/shell/ProjectWorkspaceView";

export default function PublicProjectSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  return (
    <AppShell activeView="project">
      <ProjectWorkspaceView slug={slug} initialTab="catch-up" />
    </AppShell>
  );
}
