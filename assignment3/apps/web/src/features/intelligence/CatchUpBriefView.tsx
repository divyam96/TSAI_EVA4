"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Project, ProjectCatchUpBrief } from "@queinb/contracts";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Eye,
  Hexagon,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

export interface CatchUpBriefViewProps {
  projectId: string;
  project?: Project;
  onOpenCardById: (bookmarkId: string) => void;
}

export function CatchUpBriefView({
  projectId,
  project,
  onOpenCardById,
}: CatchUpBriefViewProps) {
  const { client, workspace, showToast } = useHive();
  const [brief, setBrief] = useState<ProjectCatchUpBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [agentStep, setAgentStep] = useState<string | null>(null);

  const aiPaused = workspace?.privacy.aiEnabled === false;

  const loadBrief = useCallback(async () => {
    setLoading(true);
    try {
      const data = await client.getCatchUpBrief(projectId);
      setBrief(data);
    } finally {
      setLoading(false);
    }
  }, [client, projectId]);

  useEffect(() => {
    void loadBrief();
  }, [loadBrief]);

  const handleSynthesize = async () => {
    setAgentStep("Queen Bee Synthesis Agent surveying shared combs…");
    try {
      const updated = await client.streamCatchUpBrief(projectId, (evt) => {
        const iterTag =
          evt.iteration && evt.maxIterations ? `[Iter ${evt.iteration}/${evt.maxIterations}] ` : "";
        setAgentStep(`${iterTag}${evt.label}`);
      });
      setBrief(updated);
      showToast({
        message: `Queen Bee poured fresh honey in ${updated.agentIterationsUsed} bounded tool iteration(s).`,
      });
    } finally {
      setAgentStep(null);
    }
  };

  if (loading && !brief) {
    return (
      <div className="max-w-[920px] mx-auto space-y-4 py-4">
        <div className="queinb-shimmer h-16 rounded-md" />
        <div className="queinb-shimmer h-36 rounded-md" />
      </div>
    );
  }
  if (!brief) return null;

  const isEmptyPersonal =
    project?.visibility === "personal" && brief.sourceCardCount === 0;

  return (
    <section
      aria-label="Project Catch-Up Brief"
      className="max-w-[920px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Top Privacy & Synthesis Action Bar */}
      <div className="bg-surface-low border border-outline-variant rounded-md px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-surface-variant">
              Built strictly from shared Project-level cards — Private cards, private Understanding Tabs, and private Wisdom Traces are never included.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-6">
            <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-[11px] font-medium">
              <Hexagon className="w-3 h-3" aria-hidden="true" />
              <span>Project-level only</span>
            </span>
            {brief.isPublicReadOnlyViewer && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-tertiary-container text-tertiary-on-container px-2.5 py-0.5 text-[11px] font-medium">
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>Public (Read-Only)</span>
              </span>
            )}
            <span className="font-mono text-[11px] text-surface-variant">
              {brief.sourceCardCount} shared cards · {brief.agentIterationsUsed} agent iterations
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={Boolean(agentStep) || aiPaused || isEmptyPersonal}
          onClick={() => void handleSynthesize()}
          className="inline-flex items-center justify-center gap-2 self-start md:self-center shrink-0 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3.5 py-2 text-xs font-medium transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${agentStep ? "animate-spin" : ""}`} />
          <span>Re-Synthesize Brief</span>
        </button>
      </div>

      {/* Live Bounded-Agent Iteration Shimmer */}
      {agentStep && (
        <div
          role="status"
          aria-live="polite"
          className="queinb-shimmer border border-honey-hover rounded-sm px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-primary-on-container"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{agentStep}</span>
        </div>
      )}

      {isEmptyPersonal ? (
        <article className="bg-surface-low border border-outline-variant rounded-md p-8 text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-pill bg-primary-container text-primary-on-container flex items-center justify-center text-xl">
            ⬡
          </div>
          <h2 className="font-serif text-xl font-semibold text-surface-on">
            This Hive Is Currently Personal
          </h2>
          <p className="text-sm text-surface-variant max-w-lg mx-auto leading-relaxed">
            QueinB builds Collective Understanding once you share this hive via Share &amp; Members and teammates contribute Project-level cards. Your private Understanding and Wisdom Trace tabs are ready right now.
          </p>
        </article>
      ) : (
        <div className="space-y-8">
          {/* 1. Collective Understanding Hero ("The Hive's Honey") + Claim Comparisons */}
          <article className="bg-surface-low border border-honey-hover rounded-md p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-primary-container text-primary-on-container text-base font-semibold">
                  ⬡
                </span>
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-surface-variant">
                    The Hive&apos;s Honey · Queen Bee Synthesis
                  </span>
                  <h2 className="font-serif text-2xl font-semibold text-surface-on">
                    Collective Understanding
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-pill bg-primary-container text-primary-on-container px-3 py-1 text-xs font-medium">
                <Layers className="w-3.5 h-3.5" />
                <span>{brief.sourceCardCount} shared Project-level cards</span>
              </span>
            </div>

            <p className="text-sm leading-relaxed text-surface-on border-t border-outline-variant pt-3.5">
              {brief.collectiveUnderstanding}
            </p>

            {/* Reinforcements & Contradictions Detected Across Teammates (v3) */}
            {brief.claimComparisons.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {brief.claimComparisons.map((cmp, idx) => {
                  const isConflict = cmp.type === "contradiction";
                  return (
                    <div
                      key={idx}
                      data-testid={`claim-comparison-${cmp.type}`}
                      className={`rounded-sm border p-3.5 space-y-2 text-xs ${
                        isConflict
                          ? "border-error/30 bg-error-container text-error-on-container"
                          : "border-secondary/30 bg-secondary-container text-secondary-on-container"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isConflict ? (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>Different Views to Resolve Together</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Reinforced Across Teammates</span>
                          </>
                        )}
                      </div>
                      <p className="leading-relaxed">{cmp.summary}</p>
                      {cmp.cardIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {cmp.cardIds.map((cid) => (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => onOpenCardById(cid)}
                              className="rounded-pill border border-outline-variant bg-surface px-2.5 py-0.5 text-[10px] font-medium text-tertiary hover:underline"
                            >
                              Inspect card {cid}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </article>

          {/* 2. Where Each Member Stands (Equal-Weight Grid — Zero Rankings or Scores) */}
          <section aria-labelledby="catchup-member-standings" className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
              <div>
                <h3
                  id="catchup-member-standings"
                  className="font-serif text-xl font-semibold text-surface-on"
                >
                  Where Each Member Stands
                </h3>
                <p className="text-xs text-surface-variant">
                  Descriptive foraging focus · Equal weight, never ranked or scored.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-1 text-xs font-medium">
                <Users className="w-3.5 h-3.5" />
                <span>Collaborative view</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {brief.memberStandings.map((member) => (
                <article
                  key={member.userId}
                  className="bg-surface border border-outline-variant hover:border-honey-hover rounded-md p-5 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-secondary-container text-secondary-on-container text-xs font-semibold shrink-0">
                          {member.avatarInitials}
                        </span>
                        <span className="text-sm font-semibold text-surface-on">
                          {member.displayName}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-pill bg-surface-low border border-outline-variant text-surface-variant px-2.5 py-0.5 text-xs font-medium shrink-0">
                        <Layers className="w-3 h-3" />
                        <span>
                          {member.sharedCardCount} shared{" "}
                          {member.sharedCardCount === 1 ? "card" : "cards"}
                        </span>
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-surface-on">{member.focusSummary}</p>
                  </div>
                  <p className="text-xs text-surface-variant border-t border-outline-variant/70 pt-2.5">
                    {member.recentActivity}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* 3. Your Position & Open Gaps (Omitted for read-only Public visitors) */}
          {!brief.isPublicReadOnlyViewer &&
            (brief.viewerPosition || brief.viewerGaps.length > 0) && (
              <section
                aria-labelledby="catchup-your-position"
                className="bg-primary-container/45 border-l-[3px] border-saffron rounded-sm p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3
                    id="catchup-your-position"
                    className="font-serif text-xl font-semibold text-surface-on"
                  >
                    Your Position &amp; Open Gaps
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-xs font-medium">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Tailored to you</span>
                  </span>
                </div>
                {brief.viewerPosition && (
                  <p className="text-sm leading-relaxed text-surface-on">{brief.viewerPosition}</p>
                )}
                {brief.viewerGaps.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-sm text-surface-on">
                    {brief.viewerGaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                )}
              </section>
            )}

          {/* 4. Suggested Reading Path ("The Waggle Dance") */}
          {brief.readingPath.length > 0 && (
            <section aria-labelledby="catchup-reading-path" className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
                <div>
                  <h3
                    id="catchup-reading-path"
                    className="font-serif text-xl font-semibold text-surface-on"
                  >
                    Suggested Reading Path
                  </h3>
                  <p className="text-xs text-surface-variant">
                    The Waggle Dance — ordered Project-level cards to inspect next to close open context gaps.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 self-start rounded-pill bg-primary-container text-primary-on-container px-2.5 py-1 text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>The Waggle Dance</span>
                </span>
              </div>

              <ol className="space-y-3">
                {brief.readingPath.map((step) => (
                  <li
                    key={`${step.step}-${step.bookmarkId}`}
                    className="bg-surface border border-outline-variant hover:border-honey-hover rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-primary text-primary-on text-xs font-semibold mt-0.5">
                        {step.step}
                      </span>
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-surface-on">{step.title}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-surface-variant">
                          <span className="font-mono text-[11px] text-tertiary">{step.domain}</span>
                          <span>·</span>
                          <span>Shared by {step.creatorName}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-surface-variant pt-0.5">
                          {step.reason}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCardById(step.bookmarkId)}
                      className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center shrink-0 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3 py-2 text-xs font-medium transition-colors"
                    >
                      <span>Inspect Knowledge Card →</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
