"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AiStreamEvent,
  Project,
  ProjectCatchUpBrief,
} from "@queinb/contracts";
import {
  AlertCircle,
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

function formatTimestamp(iso?: string | null): string {
  if (!iso) return "just now";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CatchUpBriefView({
  project,
  onOpenCardById,
}: {
  project: Project;
  onOpenCardById: (bookmarkId: string) => void;
}) {
  const { client, workspace, showToast } = useHive();

  const [brief, setBrief] = useState<ProjectCatchUpBrief | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamLabel, setStreamLabel] = useState<string>("");
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const activeUserId = workspace?.currentUser.id;
  const aiPaused = workspace?.privacy.aiEnabled === false;

  const loadBrief = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await client.getCatchUpBrief(project.id);
      setBrief(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load the Project Catch-Up Brief."
      );
    } finally {
      setLoading(false);
    }
  }, [client, project.id]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setRefreshError(null);

    client
      .getCatchUpBrief(project.id)
      .then((data) => {
        if (!cancelled) {
          setBrief(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load the Project Catch-Up Brief."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client, project.id, activeUserId]);

  const handleStreamFreshBrief = useCallback(async () => {
    setIsStreaming(true);
    setRefreshError(null);
    setStreamLabel("Queen Bee gathering shared Project-level cards…");

    const onStream = (event: AiStreamEvent<ProjectCatchUpBrief>) => {
      if (event.label) {
        setStreamLabel(event.label);
      }
      if (event.stage === "complete" && event.payload) {
        setBrief(event.payload);
      }
    };

    try {
      const updated = await client.streamCatchUpBrief(project.id, onStream);
      setBrief(updated);
      showToast({
        message: "Project Catch-Up Brief refreshed from shared Project-level cards.",
      });
    } catch (err) {
      // Preserve last valid `brief` intact!
      setRefreshError(
        err instanceof Error ? err.message : "Unable to stream an updated Catch-Up Brief."
      );
    } finally {
      setIsStreaming(false);
      setStreamLabel("");
    }
  }, [client, project.id, showToast]);

  const isEmptyState =
    project.visibility === "personal" || (brief !== null && brief.sourceCardCount === 0);

  return (
    <section
      aria-label="Project Catch-Up Brief"
      className="max-w-[920px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Top Privacy & Action Bar */}
      <div className="bg-surface-low border border-outline-variant rounded-md px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-surface-variant">
              Built strictly from Project-level cards — Private cards and private Understanding Tabs are never included
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-6">
            <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-[11px] font-medium">
              <Hexagon className="w-3 h-3" aria-hidden="true" />
              <span>Project-level only</span>
            </span>
            {brief?.isPublicReadOnlyViewer && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-tertiary-container text-tertiary-on-container px-2.5 py-0.5 text-[11px] font-medium">
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>Public (Read-Only)</span>
              </span>
            )}
            {brief && (
              <span className="font-mono text-[11px] text-surface-variant">
                Last updated {formatTimestamp(brief.lastUpdatedAt)}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleStreamFreshBrief()}
          disabled={isStreaming || aiPaused || project.visibility === "personal"}
          className="inline-flex items-center justify-center gap-2 self-start md:self-center shrink-0 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isStreaming ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Stream Fresh Brief</span>
        </button>
      </div>

      {/* Live Progressive Streaming Shimmer Banner */}
      {isStreaming && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="queinb-shimmer border border-honey-hover rounded-sm px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-primary-on-container"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{streamLabel || "Streaming validated Project Catch-Up Brief…"}</span>
        </div>
      )}

      {/* Refresh Error Recovery Banner (Keeps Last Valid Brief Intact) */}
      {refreshError && (
        <div
          role="alert"
          className="bg-error-container text-error-on-container border border-error/30 rounded-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Couldn&apos;t refresh brief — Retry</p>
              <p className="opacity-90">{refreshError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleStreamFreshBrief()}
            className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Couldn&apos;t refresh brief — Retry</span>
          </button>
        </div>
      )}

      {/* Initial Loading State */}
      {loading && !brief && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="space-y-4 rounded-md border border-outline-variant bg-surface-low p-6"
        >
          <div className="queinb-shimmer h-5 w-1/3 rounded-xs" />
          <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
          <div className="queinb-shimmer h-3.5 w-5/6 rounded-xs" />
        </div>
      )}

      {/* Initial Load Error */}
      {!loading && loadError && !brief && (
        <div
          role="alert"
          className="bg-error-container text-error-on-container border border-error/30 rounded-md p-5 flex items-center justify-between gap-4 text-sm"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadBrief()}
            className="rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium shrink-0"
          >
            Couldn&apos;t refresh brief — Retry
          </button>
        </div>
      )}

      {/* Empty State for Personal Projects or Zero Project-Level Cards */}
      {!loading && isEmptyState && (
        <article className="bg-surface-low border border-outline-variant rounded-md p-8 text-center space-y-3">
          <div
            className="mx-auto w-11 h-11 rounded-pill bg-primary-container text-primary-on-container flex items-center justify-center text-xl"
            aria-hidden="true"
          >
            ⬡
          </div>
          <h2 className="font-serif text-xl font-semibold text-surface-on">
            {project.visibility === "personal"
              ? "This Hive Is Currently Personal"
              : "Awaiting Shared Project-Level Knowledge Cards"}
          </h2>
          <p className="text-sm text-surface-variant max-w-lg mx-auto leading-relaxed">
            {project.visibility === "personal"
              ? "QueinB builds a Project Catch-Up Brief once you share this hive with teammates via Share & Members and members contribute Project-level Knowledge Cards. Your private Understanding Tab remains available right now."
              : "QueinB builds Collective Understanding once members share Project-level Knowledge Cards into this hive. Any bookmarks kept Private stay strictly with their creator."}
          </p>
        </article>
      )}

      {/* Mandala 4-Part Layout */}
      {brief && !isEmptyState && (
        <div className="space-y-8">
          {/* 1. Collective Understanding ("The Hive's Honey" — Centre Hero Card) */}
          <article className="bg-surface-low border border-honey-hover rounded-md p-6 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-primary-container text-primary-on-container text-base font-semibold"
                  aria-hidden="true"
                >
                  ⬡
                </span>
                <div>
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-surface-variant">
                    The Hive&apos;s Honey
                  </span>
                  <h2 className="font-serif text-2xl font-semibold text-surface-on">
                    Collective Understanding
                  </h2>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-pill bg-primary-container text-primary-on-container px-3 py-1 text-xs font-medium">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{brief.sourceCardCount} shared Project-level cards</span>
              </span>
            </div>

            <p className="text-sm leading-relaxed text-surface-on border-t border-outline-variant pt-3.5">
              {brief.collectiveUnderstanding}
            </p>
          </article>

          {/* 2. Where Each Member Stands (Equal-Weight Grid — Strictly Zero Rankings or Scores) */}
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
                  Each collaborator&apos;s current foraging focus and shared context across the hive.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-1 text-xs font-medium">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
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
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-pill bg-secondary-container text-secondary-on-container text-xs font-semibold shrink-0"
                          aria-hidden="true"
                        >
                          {member.avatarInitials}
                        </span>
                        <span className="text-sm font-semibold text-surface-on">
                          {member.displayName}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-pill bg-surface-low border border-outline-variant text-surface-variant px-2.5 py-0.5 text-xs font-medium shrink-0">
                        <Layers className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {member.sharedCardCount} shared{" "}
                          {member.sharedCardCount === 1 ? "card" : "cards"}
                        </span>
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-surface-on">
                      {member.focusSummary}
                    </p>
                  </div>

                  <p className="text-xs text-surface-variant border-t border-outline-variant/70 pt-2.5">
                    {member.recentActivity}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* 3. Your Position & Gaps (Hidden Automatically for Public Read-Only Visitors) */}
          {!brief.isPublicReadOnlyViewer && (
            <section
              aria-labelledby="catchup-your-position"
              className="bg-primary-container/45 border-l-[3px] border-saffron rounded-sm p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="catchup-your-position"
                  className="font-serif text-xl font-semibold text-surface-on"
                >
                  Your Position &amp; Gaps
                </h3>
                <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-xs font-medium">
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tailored to you</span>
                </span>
              </div>

              {brief.viewerPosition && (
                <p className="text-sm leading-relaxed text-surface-on">
                  {brief.viewerPosition}
                </p>
              )}

              {brief.viewerGaps.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-semibold text-primary-on-container">
                    Frontiers to explore next:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-surface-on">
                    {brief.viewerGaps.map((gap, index) => (
                      <li key={`${index}-${gap.slice(0, 24)}`}>{gap}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-surface-variant">
                  You are caught up with every shared Project-level card currently in this hive.
                </p>
              )}
            </section>
          )}

          {/* 4. Suggested Reading Path ("The Waggle Dance") */}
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
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>The Waggle Dance</span>
              </span>
            </div>

            {brief.readingPath.length === 0 ? (
              <div className="bg-surface-low border border-outline-variant rounded-sm p-5 text-xs text-surface-variant">
                No unread teammate Project-level cards remain right now — as collaborators share new cells, QueinB will update your reading path here.
              </div>
            ) : (
              <ol className="space-y-3">
                {brief.readingPath.map((step) => (
                  <li
                    key={`${step.step}-${step.bookmarkId}`}
                    className="bg-surface border border-outline-variant hover:border-honey-hover rounded-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-primary text-primary-on text-xs font-semibold mt-0.5"
                        aria-label={`Step ${step.step}`}
                      >
                        {step.step}
                      </span>
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-surface-on">
                          {step.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-surface-variant">
                          <span className="font-mono text-[11px] text-tertiary">
                            {step.domain}
                          </span>
                          <span aria-hidden="true">·</span>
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
            )}
          </section>
        </div>
      )}
    </section>
  );
}
