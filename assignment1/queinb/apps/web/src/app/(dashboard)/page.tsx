'use client';

import React, { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DashboardWorkspace } from '@/components/DashboardWorkspace';

function DashboardHomeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = searchParams.get('view');
  const initialMode =
    view === 'private' ? 'private' : view === 'explore' ? 'explore' : 'all';

  return (
    <DashboardWorkspace
      initialMode={initialMode}
      onNavigate={(path) => router.push(path)}
      onUnauthenticated={(loginUrl) => router.replace(loginUrl)}
    />
  );
}

export default function DashboardHomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-md-surface text-md-on-surface-variant">
          Loading workspace…
        </div>
      }
    >
      <DashboardHomeInner />
    </Suspense>
  );
}
