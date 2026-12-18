"use client";

import React from "react";
import { useParams } from "next/navigation";
import { ProjectWorkspaceView } from "@/features/shell";

export default function PublicProjectSlugPage() {
  const params = useParams<{ slug: string }>();
  return <ProjectWorkspaceView projectSlug={params.slug} />;
}
