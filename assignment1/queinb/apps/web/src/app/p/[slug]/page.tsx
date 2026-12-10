'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PublicProjectView } from '@/components/PublicProjectView';

export default function PublicProjectSlugPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;

  return (
    <PublicProjectView
      slug={slug}
      onNavigate={(path) => router.push(path)}
      onUnauthenticated={(loginUrl) => router.replace(loginUrl)}
    />
  );
}
