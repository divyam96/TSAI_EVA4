'use client';

import React, { createContext, useContext } from 'react';
import {
  HttpQueinbApiClient,
  QueinbApiError,
  type QueinbApiClient,
  type UserProfile,
} from '@queinb/contracts';

export interface DemoAccountPreset {
  id: string;
  label: string;
  roleLabel: string;
  description: string;
  email: string;
  displayName: string;
}

export const DEMO_ACCOUNT_PRESETS: DemoAccountPreset[] = [
  {
    id: 'divyam',
    label: 'Divyam',
    roleLabel: 'Project Admin',
    description: 'Owns Personal, Email Group, and Public projects with full Admin controls.',
    email: 'divyam@queinb.app',
    displayName: 'Divyam',
  },
  {
    id: 'alice',
    label: 'Alice Chen',
    roleLabel: 'Project Member',
    description: 'Invited member on Q3 Pricing & Onboarding; can add/edit her own cards only.',
    email: 'alice@queinb.app',
    displayName: 'Alice Chen',
  },
  {
    id: 'guest',
    label: 'Guest Viewer',
    roleLabel: 'Public Viewer',
    description: 'External signed-in user; read-only access to Public project links.',
    email: 'guest@example.com',
    displayName: 'Guest Viewer',
  },
];

export function createQueinbApiClient(options: {
  baseUrl?: string;
  getAuthToken?: () => Promise<string | null> | string | null;
} = {}): QueinbApiClient {
  return new HttpQueinbApiClient({
    baseUrl: options.baseUrl ?? '',
    getAuthToken: options.getAuthToken,
  });
}

export const defaultApiClient: QueinbApiClient = createQueinbApiClient();

const QueinbClientContext = createContext<QueinbApiClient>(defaultApiClient);

export function QueinbClientProvider({
  client,
  children,
}: {
  client?: QueinbApiClient;
  children: React.ReactNode;
}) {
  return React.createElement(
    QueinbClientContext.Provider,
    { value: client ?? defaultApiClient },
    children
  );
}

export function useQueinbClient(override?: QueinbApiClient): QueinbApiClient {
  const ctxClient = useContext(QueinbClientContext);
  return override ?? ctxClient;
}

export async function signInSession(input: {
  email: string;
  displayName?: string;
}): Promise<{ user: UserProfile }> {
  let res: Response;
  try {
    res = await fetch('/api/v1/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        email: input.email.trim(),
        displayName: input.displayName?.trim() || undefined,
      }),
    });
  } catch (err) {
    throw new QueinbApiError(
      {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach sign-in service',
        retryable: true,
      },
      0
    );
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new QueinbApiError(
      {
        code: data?.code ?? `HTTP_${res.status}`,
        message: data?.message ?? 'Sign-in failed',
        retryable: res.status >= 500,
      },
      res.status
    );
  }

  return data as { user: UserProfile };
}

export async function signOutSession(): Promise<void> {
  await fetch('/api/v1/auth/session', {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => undefined);
}

// --- Presentation & Theme Helpers ---

export function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function formatDwellMs(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export function formatTimeShort(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const THEME_STORAGE_KEY = 'queinb_theme';

export function getStoredTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / privacy errors
  }
}
