'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, LogIn, ShieldCheck, UserCheck } from 'lucide-react';
import {
  DEMO_ACCOUNT_PRESETS,
  signInSession,
  type DemoAccountPreset,
} from '@/lib/client/api-client';

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get('next'));

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doSignIn(targetEmail: string, targetDisplayName?: string) {
    setSubmitting(true);
    setError(null);
    try {
      await signInSession({
        email: targetEmail,
        displayName: targetDisplayName,
      });
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to sign in. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    void doSignIn(email, displayName);
  }

  function handlePresetClick(preset: DemoAccountPreset) {
    setEmail(preset.email);
    setDisplayName(preset.displayName);
    void doSignIn(preset.email, preset.displayName);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-md-surface px-4 py-12 text-md-on-surface">
      <div className="w-full max-w-[440px]">
        {/* Brand Header */}
        <div className="mb-6 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-md-outline-variant bg-md-primary-container text-md-primary shadow-sm"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none">
              <circle cx="12" cy="3.6" r="1.7" fill="var(--queinb-accent-saffron)" />
              <path
                d="M12 6.8L18.5 10.5V17.9L12 21.6L5.5 17.9V10.5L12 6.8Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="14.2" r="2.2" fill="currentColor" />
            </svg>
          </div>
          <h1 className="mt-3 text-[24px] font-semibold leading-[32px] text-md-on-surface">
            Sign in to Queinb
          </h1>
          <p className="mt-1 text-[14px] text-md-on-surface-variant">
            Collaborative goal-oriented browsing workspace
          </p>
          {nextPath !== '/' && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-[8px] bg-md-primary-container px-2.5 py-1 font-mono text-[11px] font-medium text-md-on-primary-container">
              <span>Continue to {nextPath}</span>
            </p>
          )}
        </div>

        {/* Pure White M3 Sign-In Card */}
        <div className="rounded-[16px] border border-md-outline-variant bg-md-surface-lowest p-6 shadow-[0_6px_18px_rgba(23,25,30,0.06)]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="h-10 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 text-[14px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
              />
            </div>

            <div>
              <label
                htmlFor="login-display-name"
                className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
              >
                Display Name <span className="opacity-70">(optional)</span>
              </label>
              <input
                id="login-display-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="h-10 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 text-[14px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[8px] bg-md-error-container px-3 py-2 text-[12px] text-md-on-error-container"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-[8px] bg-md-primary px-4 text-[14px] font-medium text-md-on-primary transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
            </button>
          </form>

          {/* One-Click Demo Account Presets */}
          <div className="mt-6 border-t border-md-outline-variant pt-5">
            <div className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-md-on-surface-variant">
              <UserCheck className="h-3.5 w-3.5 text-md-primary" aria-hidden="true" />
              <span>Quick Demo Accounts</span>
            </div>

            <div className="space-y-2">
              {DEMO_ACCOUNT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePresetClick(preset)}
                  className="group flex w-full items-center justify-between gap-3 rounded-[10px] border border-md-outline-variant bg-md-surface-low px-3.5 py-2.5 text-left transition-colors hover:border-md-primary hover:bg-md-primary-container/40 disabled:opacity-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-md-on-surface">
                        {preset.label}
                      </span>
                      <span className="rounded-[4px] bg-md-primary-container px-1.5 py-0.5 text-[10px] font-semibold text-md-on-primary-container">
                        {preset.roleLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-md-on-surface-variant">
                      {preset.email}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-md-on-surface-variant transition-transform group-hover:translate-x-0.5 group-hover:text-md-primary"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Privacy Reassurance Footer */}
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[12px] text-md-on-surface-variant">
          <ShieldCheck className="h-4 w-4 text-md-secondary" aria-hidden="true" />
          <span>
            Privacy-first: new Projects default to Personal; incognito, banking &amp; email are never captured.
          </span>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-md-surface text-md-on-surface-variant">
          Loading sign-in…
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
