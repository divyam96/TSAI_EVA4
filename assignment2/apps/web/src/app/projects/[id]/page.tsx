"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ProjectWorkspaceView } from "@/features/shell";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  return <ProjectWorkspaceView projectId={params.id} />;
}
