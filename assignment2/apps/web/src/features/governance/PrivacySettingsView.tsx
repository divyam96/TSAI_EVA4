"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PrivacySettings } from "@queinb/contracts";
import {
  AlertTriangle,
  Cpu,
  EyeOff,
  Gauge,
  Landmark,
  Mail,
  PauseCircle,
  Plus,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  X,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

const DOMAIN_HOSTNAME_PATTERN =
  /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const BUILT_IN_EXCLUSION_CARDS = [
  {
    id: "incognito",
    title: "Incognito Windows",
    description:
      "Private and incognito browser windows are blocked at the extension boundary before any listener runs.",
    Icon: EyeOff,
  },
  {
    id: "banking",
    title: "Banking & Financial Domains",
    description:
      "Retail banking, brokerage, tax, and payment checkout portals are excluded by default.",
    Icon: Landmark,
  },
  {
    id: "personal_email",
    title: "Personal Email",
    description:
      "Webmail clients and private correspondence threads never create Browsing Events.",
    Icon: Mail,
  },
] as const;

export function PrivacySettingsView() {
  const { client, workspace, refreshWorkspace, showToast } = useHive();

  const [settings, setSettings] = useState<PrivacySettings | null>(
    workspace?.privacy ?? null
  );
  const [loading, setLoading] = useState<boolean>(!workspace?.privacy);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [domainInput, setDomainInput] = useState<string>("");
  const [domainError, setDomainError] = useState<string | null>(null);

  const activeUserId = workspace?.currentUser.id;

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await client.getPrivacySettings();
      setSettings(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load privacy settings."
      );
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);

    client
      .getPrivacySettings()
      .then((data) => {
        if (!cancelled) {
          setSettings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load privacy settings."
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client, activeUserId]);

  const handleToggleCapture = async () => {
    if (!settings) return;
    const previous = settings;
    const nextCapture = !settings.captureEnabled;
    setSettings({ ...settings, captureEnabled: nextCapture });

    try {
      const updated = await client.updatePrivacySettings({
        captureEnabled: nextCapture,
      });
      setSettings(updated);
      void refreshWorkspace();
      showToast({
        message: nextCapture
          ? "Browsing Capture resumed."
          : "Browsing Capture paused — existing bookmarks and cards stay untouched.",
      });
    } catch (err) {
      setSettings(previous);
      showToast({
        message:
          err instanceof Error ? err.message : "Couldn't update Browsing Capture.",
      });
    }
  };

  const handleToggleAi = async () => {
    if (!settings) return;
    const previous = settings;
    const nextAi = !settings.aiEnabled;
    setSettings({ ...settings, aiEnabled: nextAi });

    try {
      const updated = await client.updatePrivacySettings({
        aiEnabled: nextAi,
      });
      setSettings(updated);
      void refreshWorkspace();
      showToast({
        message: nextAi
          ? "AI Processing switched On."
          : "AI Processing paused — bookmarks still save locally in under 1 second.",
      });
    } catch (err) {
      setSettings(previous);
      showToast({
        message:
          err instanceof Error ? err.message : "Couldn't update AI Processing.",
      });
    }
  };

  const handleAddExcludedDomain = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!settings) return;

    const candidate = domainInput.trim().toLowerCase();

    if (
      !candidate ||
      candidate.includes("://") ||
      candidate.includes("/") ||
      candidate.includes(" ") ||
      !DOMAIN_HOSTNAME_PATTERN.test(candidate)
    ) {
      setDomainError(
        "Enter a valid bare domain hostname without http:// or paths (e.g., intranet.company.com)."
      );
      return;
    }

    if (settings.customExcludedDomains.includes(candidate)) {
      setDomainError(`${candidate} is already in your excluded domains list.`);
      return;
    }

    const previous = settings;
    const nextDomains = [...settings.customExcludedDomains, candidate];
    setDomainError(null);
    setDomainInput("");
    setSettings({ ...settings, customExcludedDomains: nextDomains });

    try {
      const updated = await client.updatePrivacySettings({
        customExcludedDomains: nextDomains,
      });
      setSettings(updated);
      void refreshWorkspace();
      showToast({
        message: `Guard bees will now exclude ${candidate} from capture.`,
      });
    } catch (err) {
      setSettings(previous);
      setDomainInput(candidate);
      setDomainError(
        err instanceof Error ? err.message : "Unable to add excluded domain."
      );
    }
  };

  const handleRemoveExcludedDomain = async (domainToRemove: string) => {
    if (!settings) return;
    const previous = settings;
    const nextDomains = settings.customExcludedDomains.filter(
      (d) => d !== domainToRemove
    );
    setSettings({ ...settings, customExcludedDomains: nextDomains });

    try {
      const updated = await client.updatePrivacySettings({
        customExcludedDomains: nextDomains,
      });
      setSettings(updated);
      void refreshWorkspace();
      showToast({
        message: `Removed ${domainToRemove} from custom exclusions.`,
      });
    } catch (err) {
      setSettings(previous);
      showToast({
        message:
          err instanceof Error ? err.message : "Unable to remove excluded domain.",
      });
    }
  };

  if (loading && !settings) {
    return (
      <section
        aria-label="Capture, AI and Privacy Settings"
        className="max-w-[780px] mx-auto space-y-4 py-2"
      >
        <div className="queinb-shimmer h-20 rounded-md border border-outline-variant" />
        <div className="queinb-shimmer h-32 rounded-md border border-outline-variant" />
      </section>
    );
  }

  if (loadError && !settings) {
    return (
      <section
        aria-label="Capture, AI and Privacy Settings"
        className="max-w-[780px] mx-auto py-4"
      >
        <div
          role="alert"
          className="rounded-md bg-error-container text-error-on-container border border-error/30 p-5 flex items-center justify-between gap-4 text-sm"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadSettings()}
            className="rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (!settings) return null;

  const quotaReached = settings.dailyAiUsed >= settings.dailyAiLimit;
  const quotaPercentage = Math.min(
    100,
    Math.round((settings.dailyAiUsed / Math.max(1, settings.dailyAiLimit)) * 100)
  );

  return (
    <section
      aria-label="Capture, AI and Privacy Settings"
      className="max-w-[780px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Header & Live Guard-Bee Status Pills */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guard Bees at the Hive Entrance</span>
          </span>
          <h2 className="font-serif text-2xl font-semibold text-surface-on tracking-tight">
            Capture, AI &amp; Privacy Settings
          </h2>
          <p className="text-xs text-surface-variant">
            Control what enters your hive, inspect on-device pruning, and manage excluded domains.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {settings.captureEnabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-1 text-xs font-medium">
              <span
                className="h-2 w-2 rounded-pill bg-secondary"
                aria-hidden="true"
              />
              <span>Capturing</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Capture Paused</span>
            </span>
          )}

          {quotaReached ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Daily AI limit reached</span>
            </span>
          ) : settings.aiEnabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-1 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI On</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI Paused</span>
            </span>
          )}
        </div>
      </header>

      {/* Master Capture & AI Processing Switches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Browsing Capture Switch */}
        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-surface-on">
              Browsing Capture
            </h3>
            <p className="text-xs leading-relaxed text-surface-variant">
              Continuously partitions non-excluded visits, section engagement, and click-links. Switching Off pauses capture immediately without deleting past bookmarks or cards.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.captureEnabled}
            aria-label="Browsing Capture"
            onClick={() => void handleToggleCapture()}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-pill border transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
              settings.captureEnabled
                ? "bg-secondary border-secondary"
                : "bg-surface-high border-outline"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 transform rounded-pill bg-surface transition-transform ${
                settings.captureEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </article>

        {/* AI Processing Switch */}
        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-surface-on">
              AI Processing
            </h3>
            <p className="text-xs leading-relaxed text-surface-variant">
              Streams living Knowledge Cards, private Understanding Tabs, and Project Catch-Up Briefs. When Off, bookmarks still save locally and instantly.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.aiEnabled}
            aria-label="AI Processing"
            onClick={() => void handleToggleAi()}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-pill border transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
              settings.aiEnabled
                ? "bg-primary border-primary"
                : "bg-surface-high border-outline"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 transform rounded-pill bg-surface transition-transform ${
                settings.aiEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </article>
      </div>

      {/* Built-In Guard-Bee Exclusions */}
      <section aria-labelledby="guard-bee-exclusions-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3
            id="guard-bee-exclusions-heading"
            className="font-serif text-lg font-semibold text-surface-on"
          >
            Built-In Guard-Bee Exclusions
          </h3>
          <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-xs font-medium">
            <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Always Active</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {BUILT_IN_EXCLUSION_CARDS.map(({ id, title, description, Icon }) => (
            <article
              key={id}
              className="bg-surface-low border border-outline-variant rounded-md p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
                  <ShieldOff className="w-3 h-3" aria-hidden="true" />
                  <span>Excluded</span>
                </span>
              </div>
              <h4 className="text-sm font-semibold text-surface-on">{title}</h4>
              <p className="text-xs leading-relaxed text-surface-variant">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* On-Device Attention-Weighted Context Pruning Transparency Card */}
      <section
        aria-labelledby="on-device-pruning-heading"
        className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
            <h3
              id="on-device-pruning-heading"
              className="font-serif text-lg font-semibold text-surface-on"
            >
              On-Device Attention-Weighted Context Pruning
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 self-start rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-0.5 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>~60–80% token reduction</span>
          </span>
        </div>

        <p className="text-xs leading-relaxed text-surface-on">
          Before any text reaches our Python Gemini functions, Chrome Built-in AI (Gemini Nano) and local DOM pruning filter each page directly in your browser: highlighted passages and <strong>Deep Read</strong> sections stay intact, <strong>Skimmed</strong> sections collapse to headings, and <strong>Skipped</strong> boilerplate is dropped. Raw scroll and cursor telemetry never leaves your device.
        </p>

        <div className="bg-primary-container/50 border-l-[3px] border-saffron rounded-sm px-4 py-3 flex items-start gap-2.5 text-xs text-primary-on-container">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Prototype Free-Tier Privacy Note:</strong> Google AI Studio free-tier Gemini calls may use prompts to improve models. Use only for non-sensitive research during the ₹0 prototype stage.
          </p>
        </div>
      </section>

      {/* Custom Excluded Domains Manager */}
      <section
        aria-labelledby="custom-excluded-domains-heading"
        className="bg-surface border border-outline-variant rounded-md p-5 space-y-4"
      >
        <div className="space-y-1">
          <h3
            id="custom-excluded-domains-heading"
            className="font-serif text-lg font-semibold text-surface-on"
          >
            Custom Excluded Domains
          </h3>
          <p className="text-xs text-surface-variant">
            Add internal workspaces, portals, or personal domains that QueinB should never capture.
          </p>
        </div>

        <form
          onSubmit={(e) => void handleAddExcludedDomain(e)}
          noValidate
          className="space-y-2"
        >
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Custom domain to exclude"
              placeholder="e.g., intranet.company.com"
              value={domainInput}
              onChange={(e) => {
                setDomainInput(e.target.value);
                if (domainError) setDomainError(null);
              }}
              className="flex-1 rounded-sm border border-outline bg-surface px-3 py-2 font-mono text-xs text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-primary text-primary-on px-4 py-2 text-xs font-medium shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Exclude Domain</span>
            </button>
          </div>

          {domainError && (
            <p role="alert" className="text-xs text-error">
              {domainError}
            </p>
          )}
        </form>

        {settings.customExcludedDomains.length === 0 ? (
          <p className="text-xs text-surface-variant italic">
            No custom domains added yet — built-in Guard-Bee exclusions remain active at all times.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {settings.customExcludedDomains.map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center gap-1.5 rounded-sm bg-surface-low border border-outline-variant px-2.5 py-1 text-xs text-surface-on"
              >
                <ShieldOff
                  className="w-3 h-3 text-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="font-mono">{domain}</span>
                <button
                  type="button"
                  aria-label={`Remove excluded domain ${domain}`}
                  onClick={() => void handleRemoveExcludedDomain(domain)}
                  className="rounded-xs p-0.5 text-surface-variant hover:text-error hover:bg-error-container transition-colors"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Daily Free-Tier AI Quota Meter */}
      <section
        aria-labelledby="daily-ai-quota-heading"
        className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <h3
              id="daily-ai-quota-heading"
              className="font-serif text-lg font-semibold text-surface-on"
            >
              Daily Free-Tier AI Quota
            </h3>
          </div>
          <span className="font-mono text-xs font-medium text-surface-on">
            {settings.dailyAiUsed} / {settings.dailyAiLimit} requests today
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Daily free-tier AI quota usage"
          aria-valuenow={settings.dailyAiUsed}
          aria-valuemin={0}
          aria-valuemax={settings.dailyAiLimit}
          className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-high"
        >
          <div
            className={`h-full rounded-pill transition-all ${
              quotaReached ? "bg-error" : "bg-primary"
            }`}
            style={{ width: `${quotaPercentage}%` }}
          />
        </div>

        {quotaReached ? (
          <div
            role="status"
            className="rounded-sm bg-surface-high text-surface-variant px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium"
          >
            <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Daily free-tier AI quota reached — Bookmarking still works normally; AI resumes tomorrow.
            </span>
          </div>
        ) : (
          <p className="text-xs text-surface-variant">
            Page summaries are cached across teammates and project refreshes are batched to stay comfortably within ₹0 free-tier limits. If reached, Bookmarking still works normally; AI resumes tomorrow.
          </p>
        )}
      </section>
    </section>
  );
}
