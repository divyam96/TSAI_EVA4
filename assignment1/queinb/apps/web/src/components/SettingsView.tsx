'use client';

import React, { useEffect, useState } from 'react';
import {
  EyeOff,
  Landmark,
  LogOut,
  Mail,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  isValidDomainPattern,
  normalizeDomainPattern,
  type ExclusionSettings,
  type QueinbApiClient,
  type UserProfile,
} from '@queinb/contracts';
import {
  applyTheme,
  getStoredTheme,
  useQueinbClient,
} from '@/lib/client/api-client';
import { CaptureStatusBadge } from './Badges';

export interface SettingsViewProps {
  client?: QueinbApiClient;
  user?: UserProfile | null;
  onSignOut?: () => void;
}

const BUILT_IN_CARDS = [
  {
    id: 'incognito',
    title: 'Incognito Windows',
    description: 'Private/incognito Chrome windows are always skipped before any event is recorded.',
    icon: EyeOff,
  },
  {
    id: 'banking',
    title: 'Banking & Financial Sites',
    description: 'Major banks, brokerages, and payment portals are automatically excluded.',
    icon: Landmark,
  },
  {
    id: 'personal_email',
    title: 'Personal Email',
    description: 'Webmail providers (Gmail, Outlook, Proton, Yahoo, Fastmail) are never captured.',
    icon: Mail,
  },
] as const;

export function SettingsView({
  client: clientProp,
  user,
  onSignOut,
}: SettingsViewProps) {
  const client = useQueinbClient(clientProp);
  const [settings, setSettings] = useState<ExclusionSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingToggle, setSavingToggle] = useState(false);

  const [domainInput, setDomainInput] = useState('');
  const [domainError, setDomainError] = useState<string | null>(null);
  const [savingDomains, setSavingDomains] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(getStoredTheme());
  }, []);

  async function fetchSettings() {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await client.getExclusionSettings();
      setSettings(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load privacy settings'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchSettings();
  }, [client]);

  async function handleToggleCapture() {
    if (!settings || savingToggle) return;
    const nextEnabled = !settings.captureEnabled;
    const prev = settings;
    setSettings({ ...settings, captureEnabled: nextEnabled });
    setSavingToggle(true);
    try {
      const updated = await client.updateExclusionSettings({
        captureEnabled: nextEnabled,
      });
      setSettings(updated);
    } catch {
      setSettings(prev);
    } finally {
      setSavingToggle(false);
    }
  }

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const normalized = normalizeDomainPattern(domainInput);
    if (!isValidDomainPattern(domainInput)) {
      setDomainError(
        'Enter a valid domain pattern (e.g., intranet.company.com).'
      );
      return;
    }
    if (settings.customExcludedDomains.includes(normalized)) {
      setDomainError(`${normalized} is already in your exclusion list.`);
      return;
    }

    setSavingDomains(true);
    setDomainError(null);
    const nextList = [...settings.customExcludedDomains, normalized];
    try {
      const updated = await client.updateExclusionSettings({
        customExcludedDomains: nextList,
      });
      setSettings(updated);
      setDomainInput('');
    } catch (err) {
      setDomainError(
        err instanceof Error ? err.message : 'Failed to add excluded domain'
      );
    } finally {
      setSavingDomains(false);
    }
  }

  async function handleRemoveDomain(domain: string) {
    if (!settings || savingDomains) return;
    const nextList = settings.customExcludedDomains.filter((d) => d !== domain);
    const prev = settings;
    setSettings({ ...settings, customExcludedDomains: nextList });
    setSavingDomains(true);
    try {
      const updated = await client.updateExclusionSettings({
        customExcludedDomains: nextList,
      });
      setSettings(updated);
    } catch {
      setSettings(prev);
    } finally {
      setSavingDomains(false);
    }
  }

  function handleThemeChange(next: 'light' | 'dark') {
    setTheme(next);
    applyTheme(next);
  }

  return (
    <div className="mx-auto max-w-[820px] space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold leading-[32px] text-md-on-surface">
          Capture &amp; Privacy Settings
        </h1>
        <p className="mt-1 text-[14px] text-md-on-surface-variant">
          Control continuous browsing event capture, manage excluded domains, and personalize your workspace appearance.
        </p>
      </div>

      {loading && (
        <div className="space-y-4" aria-label="Loading settings">
          <div className="h-28 animate-pulse rounded-[12px] bg-md-surface-container" />
          <div className="h-40 animate-pulse rounded-[12px] bg-md-surface-container" />
        </div>
      )}

      {loadError && !loading && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[12px] bg-md-error-container px-4 py-3 text-[13px] text-md-on-error-container"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchSettings()}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-md-surface-lowest px-3 py-1.5 text-[12px] font-semibold text-md-error"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {settings && !loading && (
        <>
          {/* Master Capture Toggle */}
          <section
            aria-label="Master browsing capture toggle"
            className="rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[540px]">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[16px] font-semibold text-md-on-surface">
                    Continuous Browsing Capture
                  </h2>
                  <CaptureStatusBadge
                    state={settings.captureEnabled ? 'capturing' : 'paused'}
                  />
                </div>
                <p className="mt-1.5 text-[13px] leading-[20px] text-md-on-surface-variant">
                  When enabled, the Chrome extension records partitioned website intervals to populate the ±5 context window around your bookmarks. Pausing capture never deletes previously saved bookmarks.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.captureEnabled}
                aria-label="Toggle continuous browsing capture"
                disabled={savingToggle}
                onClick={() => void handleToggleCapture()}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  settings.captureEnabled ? 'bg-md-secondary' : 'bg-md-outline'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    settings.captureEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Built-in Sensitive Exclusions */}
          <section
            aria-label="Built-in privacy exclusions"
            className="rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-5"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-md-secondary" aria-hidden="true" />
              <h2 className="text-[16px] font-semibold text-md-on-surface">
                Built-in Privacy Protections
              </h2>
            </div>
            <p className="mt-1 text-[13px] text-md-on-surface-variant">
              These categories are always excluded inside the Chrome extension before any data leaves your browser.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {BUILT_IN_CARDS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="rounded-[10px] border border-md-outline-variant bg-md-surface-low p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className="h-4 w-4 text-md-primary"
                        aria-hidden="true"
                      />
                      <span className="rounded-full bg-md-secondary-container px-2 py-0.5 text-[10px] font-semibold text-md-on-secondary-container">
                        Always Excluded
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-[13px] font-semibold text-md-on-surface">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[12px] leading-[17px] text-md-on-surface-variant">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Custom Excluded Domains */}
          <section
            aria-label="Custom excluded domains"
            className="rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-5"
          >
            <h2 className="text-[16px] font-semibold text-md-on-surface">
              Custom Excluded Domains
            </h2>
            <p className="mt-1 text-[13px] text-md-on-surface-variant">
              Add internal portals or personal sites you never want Queinb to capture (subdomains are matched automatically).
            </p>

            <form onSubmit={handleAddDomain} className="mt-4 flex flex-wrap gap-2">
              <input
                type="text"
                value={domainInput}
                onChange={(e) => {
                  setDomainInput(e.target.value);
                  if (domainError) setDomainError(null);
                }}
                placeholder="intranet.company.com"
                aria-label="Custom excluded domain"
                className="h-9 min-w-[240px] flex-1 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 font-mono text-[13px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
              />
              <button
                type="submit"
                disabled={savingDomains}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-3.5 text-[13px] font-medium text-md-on-primary hover:opacity-95 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Domain</span>
              </button>
            </form>

            {domainError && (
              <p role="alert" className="mt-2 text-[12px] text-md-error">
                {domainError}
              </p>
            )}

            <div className="mt-4">
              {settings.customExcludedDomains.length === 0 ? (
                <p className="rounded-[8px] bg-md-surface-low px-3.5 py-3 text-[12px] text-md-on-surface-variant">
                  No custom excluded domains added yet. Built-in protections for Incognito, Banking, and Personal Email remain active.
                </p>
              ) : (
                <ul className="divide-y divide-md-outline-variant rounded-[10px] border border-md-outline-variant">
                  {settings.customExcludedDomains.map((domain) => (
                    <li
                      key={domain}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <span className="font-mono text-[13px] text-md-on-surface">
                        {domain}
                      </span>
                      <button
                        type="button"
                        disabled={savingDomains}
                        onClick={() => void handleRemoveDomain(domain)}
                        aria-label={`Remove ${domain} from exclusions`}
                        className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium text-md-on-surface-variant hover:bg-md-error-container hover:text-md-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Appearance & Session */}
          <section
            aria-label="Appearance and account"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <div className="rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-5">
              <h2 className="text-[15px] font-semibold text-md-on-surface">
                Appearance
              </h2>
              <p className="mt-1 text-[12px] text-md-on-surface-variant">
                Switch between Pure White Light Mode and Obsidian Slate Dark Mode.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  aria-pressed={theme === 'light'}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border px-3 py-2 text-[13px] font-medium ${
                    theme === 'light'
                      ? 'border-md-primary bg-md-primary-container text-md-on-primary-container'
                      : 'border-md-outline-variant text-md-on-surface-variant hover:bg-md-surface-low'
                  }`}
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  aria-pressed={theme === 'dark'}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border px-3 py-2 text-[13px] font-medium ${
                    theme === 'dark'
                      ? 'border-md-primary bg-md-primary-container text-md-on-primary-container'
                      : 'border-md-outline-variant text-md-on-surface-variant hover:bg-md-surface-low'
                  }`}
                >
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div className="rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-md-on-surface">
                  Account Session
                </h2>
                {user ? (
                  <div className="mt-2">
                    <p className="text-[13px] font-medium text-md-on-surface">
                      {user.displayName}
                    </p>
                    <p className="font-mono text-[12px] text-md-on-surface-variant">
                      {user.email}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1 text-[12px] text-md-on-surface-variant">
                    Signed in to Queinb Workspace
                  </p>
                )}
              </div>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-md-outline px-3 py-2 text-[13px] font-medium text-md-on-surface hover:bg-md-surface-container"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
