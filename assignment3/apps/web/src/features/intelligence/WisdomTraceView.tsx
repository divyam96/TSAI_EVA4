"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LatentWisdomTheme,
  WisdomThemeSeason,
  WisdomTraceSnapshot,
} from "@queinb/contracts";
import {
  Check,
  Compass,
  Edit3,
  GitMerge,
  Lock,
  Pin,
  RefreshCw,
  Sparkles,
  Sprout,
  Trash2,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

export interface WisdomTraceViewProps {
  projectId: string;
  onOpenCardById: (bookmarkId: string) => void;
}

const SEASON_STYLE: Record<WisdomThemeSeason, { label: string; badge: string }> = {
  emerging: {
    label: "Emerging",
    badge: "bg-primary-container text-primary-on-container border-honey-hover/60",
  },
  deepening: {
    label: "Deepening",
    badge: "bg-secondary-container text-secondary-on-container border-secondary/30",
  },
  bridging: {
    label: "Bridging Hives",
    badge: "bg-tertiary-container text-tertiary-on-container border-tertiary/30",
  },
  dormant: {
    label: "Dormant",
    badge: "bg-surface-high text-surface-variant border-outline-variant",
  },
};

export function WisdomTraceView({ projectId, onOpenCardById }: WisdomTraceViewProps) {
  const router = useRouter();
  const { client, refreshWorkspace, showToast } = useHive();
  const [trace, setTrace] = useState<WisdomTraceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [decodingStep, setDecodingStep] = useState<string | null>(null);

  const [questionTitle, setQuestionTitle] = useState("");
  const [questionWhy, setQuestionWhy] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [mergingId, setMergingId] = useState<string | null>(null);

  const loadTrace = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await client.getWisdomTrace(projectId);
      setTrace(snap);
    } finally {
      setLoading(false);
    }
  }, [client, projectId]);

  useEffect(() => {
    void loadTrace();
  }, [loadTrace]);

  const handleDecodeStream = async () => {
    setDecodingStep("Wisdom Tracer Agent scanning 30-day Local Wisdom & User Insights…");
    try {
      const updated = await client.streamDecodeWisdomTrace(projectId, (evt) =>
        setDecodingStep(evt.label)
      );
      setTrace(updated);
      showToast({ message: "Decoded Latent Wisdom Themes from your foraging trail." });
    } finally {
      setDecodingStep(null);
    }
  };

  const handlePinQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questionTitle.trim().length < 4) return;
    const updated = await client.pinGuidingQuestion(projectId, {
      title: questionTitle.trim(),
      whyItMatters:
        questionWhy.trim() || "Personal guiding question pinned to steer the Wisdom Tracer.",
    });
    setTrace(updated);
    setQuestionTitle("");
    setQuestionWhy("");
    showToast({ message: "Pinned guiding question to your Wisdom Constellation." });
  };

  const handleConfirm = async (theme: LatentWisdomTheme) => {
    const { trace: next } = await client.mutateWisdomTheme(projectId, {
      themeId: theme.id,
      action: "confirm",
    });
    setTrace(next);
    showToast({ message: `Confirmed theme "${theme.title}".` });
  };

  const handleRename = async (themeId: string) => {
    if (renameDraft.trim().length < 3) return;
    const { trace: next } = await client.mutateWisdomTheme(projectId, {
      themeId,
      action: "rename",
      newTitle: renameDraft.trim(),
    });
    setTrace(next);
    setRenamingId(null);
    setRenameDraft("");
    showToast({ message: "Renamed Wisdom Theme." });
  };

  const handleMerge = async (sourceId: string, targetId: string) => {
    const { trace: next } = await client.mutateWisdomTheme(projectId, {
      themeId: sourceId,
      action: "merge",
      mergeTargetId: targetId,
    });
    setTrace(next);
    setMergingId(null);
    showToast({ message: "Merged Wisdom Themes together." });
  };

  const handleDismiss = async (theme: LatentWisdomTheme) => {
    const { trace: next } = await client.mutateWisdomTheme(projectId, {
      themeId: theme.id,
      action: "dismiss",
    });
    setTrace(next);
    showToast({
      message: `Dismissed "${theme.title}".`,
      undoLabel: "Undo",
      onUndo: async () => {
        const restored = await client.restoreDismissedWisdomTheme(projectId, theme.id);
        setTrace(restored);
      },
    });
  };

  const handlePromote = async (theme: LatentWisdomTheme) => {
    const { trace: next, promotedProject } = await client.mutateWisdomTheme(projectId, {
      themeId: theme.id,
      action: "promote",
    });
    setTrace(next);
    await refreshWorkspace();
    showToast({
      message: promotedProject
        ? `Promoted "${theme.title}" to new Personal Project Hive!`
        : `Promoted "${theme.title}"!`,
    });
    if (promotedProject) {
      router.push(`/projects/${promotedProject.id}`);
    }
  };

  if (loading && !trace) {
    return (
      <div className="max-w-[920px] mx-auto space-y-4 py-4">
        <div className="queinb-shimmer h-14 rounded-md" />
        <div className="queinb-shimmer h-40 rounded-md" />
      </div>
    );
  }
  if (!trace) return null;

  return (
    <section
      aria-label="Private Wisdom Trace"
      className="max-w-[920px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Private-to-You Guarantee Banner */}
      <div className="bg-surface-low border border-outline-variant rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-surface-variant">
            <strong className="text-surface-on">Private to you:</strong> Your detours, 30-day Local Wisdom stream, and decoded Latent Wisdom Themes stay strictly private until you promote one into a shared hive.
          </p>
        </div>

        <button
          type="button"
          disabled={Boolean(decodingStep)}
          onClick={() => void handleDecodeStream()}
          className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3 py-1.5 text-xs font-medium disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${decodingStep ? "animate-spin" : ""}`} />
          <span>{decodingStep || "Decode Latent Themes"}</span>
        </button>
      </div>

      {decodingStep && (
        <div
          aria-live="polite"
          className="queinb-shimmer border border-honey-hover rounded-sm px-4 py-3 flex items-center gap-2 text-xs font-medium text-primary-on-container"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{decodingStep}</span>
        </div>
      )}

      {/* Pin a Guiding Question */}
      <form
        onSubmit={(e) => void handlePinQuestion(e)}
        className="rounded-md border border-outline-variant bg-surface-low p-4 space-y-2.5"
      >
        <div className="text-xs font-semibold text-surface-on inline-flex items-center gap-1.5">
          <Pin className="h-3.5 w-3.5 text-primary" />
          <span>Pin a Guiding Question</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            type="text"
            value={questionTitle}
            onChange={(e) => setQuestionTitle(e.target.value)}
            placeholder="e.g., How can greywater & rooftop solar work together?"
            className="rounded-sm border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs text-surface-on focus:border-primary focus:outline-none"
          />
          <input
            type="text"
            value={questionWhy}
            onChange={(e) => setQuestionWhy(e.target.value)}
            placeholder="Why this inquiry intrigues you…"
            className="rounded-sm border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs text-surface-on focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-sm bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-on hover:opacity-95"
          >
            Pin Guiding Question
          </button>
        </div>
      </form>

      {/* Two-Column Split: Objective Trace + Wisdom Theme Constellation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Objective Trace Timeline */}
        <div className="lg:col-span-5 space-y-3">
          <div className="rounded-md border border-outline-variant bg-surface-low p-4 space-y-2">
            <h2 className="font-serif text-lg font-semibold inline-flex items-center gap-2 text-surface-on">
              <Compass className="h-4 w-4 text-primary" />
              <span>Objective Trace</span>
            </h2>
            <p className="text-xs text-surface-variant leading-relaxed">
              {trace.objectiveCoverageSummary}
            </p>
          </div>

          <ol className="space-y-2.5">
            {trace.objectiveTrace.map((item) => {
              const alignBadge =
                item.alignment === "strong"
                  ? "bg-secondary-container text-secondary-on-container"
                  : item.alignment === "moderate"
                    ? "bg-primary-container text-primary-on-container"
                    : "bg-surface-high text-surface-variant";
              return (
                <li
                  key={item.id}
                  className="rounded-md border border-outline-variant bg-surface p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-surface-on">{item.title}</span>
                    <span
                      className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold capitalize shrink-0 ${alignBadge}`}
                    >
                      {item.alignment === "detour" ? "Detour toward theme" : `${item.alignment} fit`}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-surface-variant">{item.domain}</div>
                  <p className="text-surface-variant leading-relaxed">{item.localWisdomNote}</p>
                  {item.detourThemeLabel && (
                    <div className="text-[11px] font-medium text-tertiary">
                      Feeds latent theme: {item.detourThemeLabel}
                    </div>
                  )}
                  {item.bookmarkId && (
                    <button
                      type="button"
                      onClick={() => onOpenCardById(item.bookmarkId!)}
                      className="text-[11px] font-semibold text-primary hover:underline"
                    >
                      Open saved card →
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* Right: Wisdom Theme Constellation ("Unspoken Ragas") */}
        <div className="lg:col-span-7 space-y-3">
          <div>
            <h2 className="font-serif text-lg font-semibold inline-flex items-center gap-2 text-surface-on">
              <Sparkles className="h-4 w-4 text-tertiary" />
              <span>Latent Wisdom Theme Constellation</span>
            </h2>
            <p className="text-xs text-surface-variant">
              Recurring curiosities decoded across your bookmarks and unbookmarked 30-day Local Wisdom detours.
            </p>
          </div>

          <div className="space-y-4">
            {trace.themes.map((theme) => {
              const seasonMeta = SEASON_STYLE[theme.season];
              const otherThemes = trace.themes.filter((t) => t.id !== theme.id);

              return (
                <article
                  key={theme.id}
                  data-testid={`latent-theme-${theme.id}`}
                  className="rounded-md border border-outline-variant hover:border-honey-hover bg-surface p-5 space-y-3 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-pill border px-2.5 py-0.5 text-[10px] font-semibold ${seasonMeta.badge}`}
                      >
                        {seasonMeta.label}
                      </span>
                      {theme.isGuidingQuestion && (
                        <span className="rounded-pill bg-primary-container text-primary-on-container px-2 py-0.5 text-[10px] font-semibold">
                          Pinned Guiding Question
                        </span>
                      )}
                      {theme.confirmed && (
                        <span className="rounded-pill bg-secondary-container text-secondary-on-container px-2 py-0.5 text-[10px] font-semibold">
                          Confirmed
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-base font-semibold text-surface-on">
                      {theme.title}
                    </h3>
                  </div>

                  <p className="text-xs text-surface-variant leading-relaxed">
                    {theme.whyItMatters}
                  </p>

                  {theme.projectNames.length > 0 && (
                    <div className="text-[11px] text-surface-variant">
                      Spans hives:{" "}
                      <strong className="text-surface-on">{theme.projectNames.join(" · ")}</strong>
                    </div>
                  )}

                  {theme.evidence.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-surface-variant">
                        Supporting Trail &amp; Insight Evidence
                      </div>
                      <div className="space-y-1.5">
                        {theme.evidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-start justify-between gap-2 rounded-sm border border-outline-variant bg-surface-low px-3 py-2 text-xs"
                          >
                            <div>
                              <div className="font-medium text-surface-on">
                                {ev.title}{" "}
                                <span className="font-mono text-[10px] text-surface-variant">
                                  ({ev.domain} ·{" "}
                                  {ev.sourceType === "unbookmarked_detour"
                                    ? "unbookmarked Local Wisdom detour"
                                    : "bookmark User Insight"}
                                  )
                                </span>
                              </div>
                              <p className="text-[11px] text-surface-variant">{ev.snippet}</p>
                            </div>
                            {ev.bookmarkId && (
                              <button
                                type="button"
                                onClick={() => onOpenCardById(ev.bookmarkId!)}
                                className="shrink-0 text-[11px] font-semibold text-tertiary hover:underline"
                              >
                                View card
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {renamingId === theme.id && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        aria-label="New theme title"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="flex-1 rounded-sm border border-outline bg-surface px-2.5 py-1 text-xs text-surface-on"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRename(theme.id)}
                        className="rounded-sm bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="text-xs text-surface-variant"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {mergingId === theme.id && otherThemes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                      <span className="text-surface-variant">Merge into:</span>
                      {otherThemes.map((target) => (
                        <button
                          key={target.id}
                          type="button"
                          onClick={() => void handleMerge(theme.id, target.id)}
                          className="rounded-sm border border-outline bg-surface-low px-2.5 py-1 font-medium text-surface-on hover:bg-surface-container"
                        >
                          {target.title}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setMergingId(null)}
                        className="text-surface-variant"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Theme Governance Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!theme.confirmed && (
                        <button
                          type="button"
                          onClick={() => void handleConfirm(theme)}
                          className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium text-secondary-on-container hover:bg-secondary-container"
                        >
                          <Check className="h-3.5 w-3.5" /> Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(theme.id);
                          setRenameDraft(theme.title);
                        }}
                        className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium text-surface-on hover:bg-surface-container"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Rename
                      </button>
                      {otherThemes.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMergingId((cur) => (cur === theme.id ? null : theme.id))
                          }
                          className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                        >
                          <GitMerge className="h-3.5 w-3.5" /> Merge
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDismiss(theme)}
                        className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1 text-xs font-medium text-error-on-container hover:bg-error-container"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Dismiss
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handlePromote(theme)}
                      className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-primary-on shadow-sm hover:opacity-95"
                    >
                      <Sprout className="h-3.5 w-3.5" />
                      <span>Promote to New Hive</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
