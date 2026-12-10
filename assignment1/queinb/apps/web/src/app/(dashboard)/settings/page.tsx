'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { DashboardWorkspace } from '@/components/DashboardWorkspace';

export default function SettingsDashboardPage() {
  const router = useRouter();

  return (
    <DashboardWorkspace
      initialMode="settings"
      onNavigate={(path) => router.push(path)}
      onUnauthenticated={(loginUrl) => router.replace(loginUrl)}
    />
  );
}
