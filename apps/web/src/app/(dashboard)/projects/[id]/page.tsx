'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardWorkspace } from '@/components/DashboardWorkspace';

export default function ProjectDashboardPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <DashboardWorkspace
      initialMode="project"
      initialProjectId={projectId}
      onNavigate={(path) => router.push(path)}
      onUnauthenticated={(loginUrl) => router.replace(loginUrl)}
    />
  );
}
