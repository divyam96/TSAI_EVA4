"use client";

import React, { useEffect, useState } from "react";
import { PrivacySettings } from "@queinb/contracts";
import {
  Clock,
  Cpu,
  EyeOff,
  Gauge,
  Landmark,
  Mail,
  PauseCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  X,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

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
  const [settings, setSettings] = useState<PrivacySettings | null>(workspace?.privacy ?? null);
  const [newDomain, setNewDomain] = useState("");

  useEffect(() => {
    void (async () => {
      const fresh = await client.getPrivacySettings();
      setSettings(fresh);
    })();
  }, [client, workspace?.currentUser.id]);

  if (!settings) {
    return (
      <section className="max-w-[780px] mx-auto px-6 py-6 space-y-4">
        <div className="queinb-shimmer h-20 rounded-md" />
        <div className="queinb-shimmer h-36 rounded-md" />
      </section>
    );
  }

  const update = async (
    patch: Parameters<typeof client.updatePrivacySettings>[0],
    msg: string
  ) => {
    const next = await client.updatePrivacySettings(patch);
    setSettings(next);
    await refreshWorkspace();
    showToast({ message: msg });
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
    if (!clean || settings.customExcludedDomains.includes(clean)) {
      setNewDomain("");
      return;
    }
    setNewDomain("");
    await update(
      { customExcludedDomains: [...settings.customExcludedDomains, clean] },
      `Added ${clean} to Guard-Bee exclusions.`
    );
  };

  const handleRemoveDomain = async (domain: string) => {
    await update(
      { customExcludedDomains: settings.customExcludedDomains.filter((d) => d !== domain) },
      `Removed ${domain} from custom exclusions.`
    );
  };

  const quotaReached = settings.dailyAiUsed >= settings.dailyAiLimit;
  const quotaPct = Math.min(
    100,
    Math.round((settings.dailyAiUsed / Math.max(1, settings.dailyAiLimit)) * 100)
  );

  return (
    <section
      aria-label="Guard-Bee Privacy and Capture Coach Settings"
      className="max-w-[780px] mx-auto px-6 py-6 space-y-6 text-surface-on"
    >
      {/* Header & Live Status Pills */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Two-Layer Guard Bees &amp; Capture Coach</span>
          </span>
          <h1 className="font-serif text-2xl font-semibold text-surface-on tracking-tight">
            Guard-Bee Privacy &amp; Capture Coach
          </h1>
          <p className="text-xs text-surface-variant">
            Control what enters your hive, retain 30-day Local Wisdom, and review reversible Worker-Bee adaptations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {settings.captureEnabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-1 text-xs font-medium">
              <span className="h-2 w-2 rounded-pill bg-secondary" />
              <span>Capturing</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Capture Paused</span>
            </span>
          )}
          {settings.aiEnabled ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-1 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI On</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
              <PauseCircle className="w-3.5 h-3.5" />
              <span>AI Paused</span>
            </span>
          )}
        </div>
      </header>

      {/* Master M3 Switches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-surface-on">Browsing Capture</h2>
            <p className="text-xs leading-relaxed text-surface-variant">
              Captures non-excluded foraging stops, highlights, and Three-Winds Local Wisdom. Pausing preserves all existing cards.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.captureEnabled}
            aria-label="Automatic Trail Capture"
            onClick={() =>
              void update(
                { captureEnabled: !settings.captureEnabled },
                !settings.captureEnabled ? "Resumed foraging capture." : "Paused foraging capture."
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border transition-colors ${
              settings.captureEnabled
                ? "bg-secondary border-secondary"
                : "bg-surface-high border-outline"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-pill bg-surface transition-transform ${
                settings.captureEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </article>

        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-surface-on">QueinB AI Agents</h2>
            <p className="text-xs leading-relaxed text-surface-variant">
              Runs living Knowledge Cards, Wisdom Tracer, and Queen Bee Synthesis. When Off, manual bookmarking still saves instantly.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.aiEnabled}
            aria-label="QueinB AI Agents"
            onClick={() =>
              void update(
                { aiEnabled: !settings.aiEnabled },
                !settings.aiEnabled ? "Enabled QueinB AI Agents." : "Paused QueinB AI Agents."
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border transition-colors ${
              settings.aiEnabled
                ? "bg-primary border-primary"
                : "bg-surface-high border-outline"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-pill bg-surface transition-transform ${
                settings.aiEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </article>
      </div>

      {/* Intent-Aware Guard Bees + 30-Day Local Wisdom Retention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-surface-on">
              Intent-Aware Guard Bees (Fail-Closed)
            </h2>
            <p className="text-xs leading-relaxed text-surface-variant">
              Detects medical, payroll, HR, or financial account portals on unfamiliar domains locally and pauses capture automatically when uncertain.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.intentGuardBeesEnabled}
            aria-label="Intent-Aware Guard Bees"
            onClick={() =>
              void update(
                { intentGuardBeesEnabled: !settings.intentGuardBeesEnabled },
                !settings.intentGuardBeesEnabled
                  ? "Enabled Intent-Aware Guard Bees."
                  : "Disabled Intent-Aware Guard Bees."
              )
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border transition-colors ${
              settings.intentGuardBeesEnabled
                ? "bg-secondary border-secondary"
                : "bg-surface-high border-outline"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-pill bg-surface transition-transform ${
                settings.intentGuardBeesEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </article>

        <article className="bg-surface border border-outline-variant rounded-md p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-surface-on inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" />
              <span>Rolling Local Wisdom Retention</span>
            </h2>
            <p className="text-xs leading-relaxed text-surface-variant">
              Unbookmarked trail events &amp; Local Wisdom packets auto-prune after this window. Saved bookmarks stay forever.
            </p>
          </div>
          <select
            aria-label="Local Wisdom retention days"
            value={settings.localWisdomRetentionDays}
            onChange={(e) =>
              void update(
                { localWisdomRetentionDays: Number(e.target.value) },
                `Updated Local Wisdom retention to ${e.target.value} days.`
              )
            }
            className="rounded-sm border border-outline bg-surface-low px-2.5 py-1.5 text-xs font-medium text-surface-on shrink-0"
          >
            <option value={14}>14 days</option>
            <option value={30}>30 days (Default)</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
        </article>
      </div>

      {/* Weekly Capture Coach Reflection Card (v3) */}
      <section
        data-testid="capture-coach-card"
        className="rounded-md border border-honey-hover bg-surface-low p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-lg font-semibold inline-flex items-center gap-2 text-surface-on">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Weekly Capture Coach Reflection</span>
          </h2>
          <span className="rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-[11px] font-medium">
            Transparent &amp; reversible
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-sm border border-outline-variant bg-surface p-3.5">
            <div className="text-xl font-bold text-secondary">
              {settings.captureCoach.shieldedSensitivePages}
            </div>
            <div className="text-surface-variant">
              Sensitive pages shielded locally by Guard Bees
            </div>
          </div>
          <div className="rounded-sm border border-outline-variant bg-surface p-3.5">
            <div className="text-xl font-bold text-tertiary">
              {settings.captureCoach.bouncesMerged}
            </div>
            <div className="text-surface-variant">
              Accidental &lt;2s bounces &amp; duplicate tabs cleaned
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className="text-xs font-semibold text-surface-variant">
            Learned Worker-Bee Adaptations
          </div>
          {settings.captureCoach.adaptations.map((ad) => (
            <div
              key={ad.id}
              className="flex items-center justify-between gap-3 rounded-sm border border-outline-variant bg-surface px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className={ad.active ? "text-surface-on" : "line-through text-surface-variant"}>
                  {ad.description}
                </span>
                {!ad.active && (
                  <span className="ml-2 rounded-pill bg-surface-high px-2 py-0.5 text-[10px] text-surface-variant">
                    Undone
                  </span>
                )}
              </div>
              {ad.active && (
                <button
                  type="button"
                  onClick={() =>
                    void update({ undoAdaptationId: ad.id }, "Reverted Capture Coach adaptation.")
                  }
                  className="inline-flex items-center gap-1 shrink-0 rounded-sm border border-outline bg-surface-low px-2.5 py-1 text-[11px] font-semibold text-surface-on hover:bg-surface-container"
                >
                  <RotateCcw className="h-3 w-3" /> Undo
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Built-In Guard-Bee Exclusions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-surface-on">
            Deterministic Guard-Bee Exclusion Floor
          </h2>
          <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-xs font-medium">
            <ShieldOff className="w-3.5 h-3.5" /> Always Active
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {BUILT_IN_EXCLUSION_CARDS.map(({ id, title, description, Icon }) => (
            <article
              key={id}
              className="bg-surface-low border border-outline-variant rounded-md p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="w-4 h-4 text-primary shrink-0" />
                <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
                  <ShieldOff className="w-3 h-3" /> Excluded
                </span>
              </div>
              <h3 className="text-sm font-semibold text-surface-on">{title}</h3>
              <p className="text-xs leading-relaxed text-surface-variant">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* On-Device Adaptive Attention Pruning Transparency */}
      <section className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-secondary shrink-0" />
            <h2 className="font-serif text-lg font-semibold text-surface-on">
              On-Device Adaptive Attention Pruning
            </h2>
          </div>
          <span className="rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-0.5 text-xs font-medium">
            ~60–80% token reduction
          </span>
        </div>
        <p className="text-xs leading-relaxed text-surface-variant">
          Your Worker Bee scales deep-read thresholds to each section&apos;s length and your reading pace, keeping highlights and deep-read passages while dropping boilerplate locally. Raw scroll and cursor telemetry never leaves your browser.
        </p>
      </section>

      {/* Custom Excluded Domains */}
      <section className="bg-surface border border-outline-variant rounded-md p-5 space-y-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-surface-on">
            Custom Excluded Domains
          </h2>
          <p className="text-xs text-surface-variant">
            Add internal portals or personal domains that QueinB should never capture.
          </p>
        </div>

        <form onSubmit={(e) => void handleAddDomain(e)} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            aria-label="Custom domain to exclude"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="e.g., intranet.company.com"
            className="flex-1 rounded-sm border border-outline bg-surface px-3 py-2 font-mono text-xs text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-on shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Exclude Domain
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {settings.customExcludedDomains.map((dom) => (
            <span
              key={dom}
              className="inline-flex items-center gap-1.5 rounded-sm bg-surface-low border border-outline-variant px-2.5 py-1 text-xs text-surface-on"
            >
              <ShieldOff className="w-3 h-3 text-primary" />
              <span className="font-mono">{dom}</span>
              <button
                type="button"
                aria-label={`Remove ${dom}`}
                onClick={() => void handleRemoveDomain(dom)}
                className="rounded-xs p-0.5 text-surface-variant hover:text-error hover:bg-error-container"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* Daily Gemini Agent Quota */}
      <section className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-primary shrink-0" />
            <h2 className="font-serif text-lg font-semibold text-surface-on">
              Daily Gemini Agent Budget
            </h2>
          </div>
          <span className="font-mono text-xs font-medium text-surface-on">
            {settings.dailyAiUsed} / {settings.dailyAiLimit} operations ({quotaPct}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={settings.dailyAiUsed}
          aria-valuemin={0}
          aria-valuemax={settings.dailyAiLimit}
          className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-high"
        >
          <div
            className={`h-full rounded-pill transition-all ${quotaReached ? "bg-error" : "bg-primary"}`}
            style={{ width: `${quotaPct}%` }}
          />
        </div>
      </section>
    </section>
  );
}
