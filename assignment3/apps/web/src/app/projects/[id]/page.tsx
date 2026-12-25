"use client";

import React, { Suspense, use } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/features/shell/AppShell";
import { ProjectTabKey } from "@/features/shell/ProjectHeader";
import { ProjectWorkspaceView } from "@/features/shell/ProjectWorkspaceView";

function ProjectPageInner({ projectId }: { projectId: string }) {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const initialTab: ProjectTabKey =
    rawTab === "cards" ||
    rawTab === "understanding" ||
    rawTab === "wisdom-trace" ||
    rawTab === "catch-up"
      ? rawTab
      : "catch-up";

  return (
    <AppShell activeView="project" activeProjectId={projectId}>
      <ProjectWorkspaceView projectId={projectId} initialTab={initialTab} />
    </AppShell>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div className="p-8 text-sm text-ink-muted">Opening Project Hive…</div>}>
      <ProjectPageInner projectId={id} />
    </Suspense>
  );
}
