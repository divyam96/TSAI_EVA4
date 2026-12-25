"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookmarkCardView,
  CorrectionAction,
  UnderstandingCategory,
  UnderstandingStatement,
  UnderstandingTab,
} from "@queinb/contracts";
import {
  BookOpen,
  Check,
  CheckCircle2,
  CircleDot,
  HelpCircle,
  Lock,
  PauseCircle,
  Pen,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

export interface UnderstandingTabViewProps {
  projectId: string;
  cards: BookmarkCardView[];
  onOpenCardById: (bookmarkId: string) => void;
}

const CATEGORY_SECTIONS: {
  key: UnderstandingCategory;
  title: string;
  subtitle: string;
  pillClassName: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "solid_grasp",
    title: "Solid Grasp",
    subtitle: "Concepts and claims well anchored by your highlights, deep reads, and insights.",
    pillClassName: "bg-secondary-container text-secondary-on-container",
    Icon: CheckCircle2,
  },
  {
    key: "partial_view",
    title: "Partial View",
    subtitle: "Areas you have skimmed or touched lightly where deeper synthesis remains open.",
    pillClassName: "bg-primary-container text-primary-on-container",
    Icon: CircleDot,
  },
  {
    key: "unexplored",
    title: "Not Yet Explored",
    subtitle: "Open angles relative to your hive's goal.",
    pillClassName: "bg-surface-high text-surface-variant",
    Icon: HelpCircle,
  },
];

export function UnderstandingTabView({
  projectId,
  cards,
  onOpenCardById,
}: UnderstandingTabViewProps) {
  const { client, workspace, showToast } = useHive();
  const [tab, setTab] = useState<UnderstandingTab | null>(null);
  const [loading, setLoading] = useState(true);
  const [streamingStep, setStreamingStep] = useState<string | null>(null);
  const [rewritingId, setRewritingId] = useState<string | null>(null);
  const [rewriteText, setRewriteText] = useState("");

  const aiPaused = workspace?.privacy.aiEnabled === false;

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      const data = await client.getUnderstandingTab(projectId);
      setTab(data);
    } finally {
      setLoading(false);
    }
  }, [client, projectId]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  const handleCorrection = async (
    st: UnderstandingStatement,
    action: CorrectionAction,
    userText?: string
  ) => {
    const updated = await client.saveUnderstandingCorrection(
      projectId,
      st.id,
      action,
      userText
    );
    setTab(updated);
    setRewritingId(null);
    setRewriteText("");
    showToast({
      message: `Understanding Calibration Agent recorded "${action}" and retuned concept weights.`,
    });
  };

  const handleClear = async (statementId: string) => {
    const updated = await client.clearUnderstandingCorrection(projectId, statementId);
    setTab(updated);
    showToast({ message: "Understanding correction reset." });
  };

  const handleStreamRefresh = async () => {
    setStreamingStep("Starting Understanding Calibration Agent…");
    try {
      const updated = await client.streamRefreshUnderstandingTab(projectId, (evt) =>
        setStreamingStep(evt.label)
      );
      setTab(updated);
      showToast({ message: "Refreshed private Understanding folio." });
    } finally {
      setStreamingStep(null);
    }
  };

  if (loading && !tab) {
    return (
      <div className="max-w-[740px] mx-auto space-y-3 py-4">
        <div className="queinb-shimmer h-14 rounded-md" />
        <div className="queinb-shimmer h-28 rounded-md" />
      </div>
    );
  }
  if (!tab) return null;

  return (
    <section
      aria-label="Private Understanding Tab"
      className="max-w-[740px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Private-to-You Guard-Bee Banner */}
      <div className="bg-surface-low border border-outline-variant rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-surface-variant">
            <strong className="text-surface-on">Private to you:</strong> Teammates and Project Admins can never view your personal Understanding Tab or calibration corrections.
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(streamingStep) || aiPaused}
          onClick={() => void handleStreamRefresh()}
          className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3 py-1.5 text-xs font-medium disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${streamingStep ? "animate-spin" : ""}`} />
          <span>{streamingStep || "Recalibrate Understanding"}</span>
        </button>
      </div>

      {aiPaused && (
        <div
          role="status"
          className="bg-surface-high text-surface-variant border border-outline-variant rounded-sm px-4 py-3 flex items-center gap-2 text-xs"
        >
          <PauseCircle className="w-4 h-4 shrink-0" />
          <span>AI Processing paused — turn AI On in Settings to refresh.</span>
        </div>
      )}

      {streamingStep && (
        <div
          aria-live="polite"
          className="queinb-shimmer border border-honey-hover rounded-sm px-4 py-3 flex items-center gap-2 text-xs font-medium text-primary-on-container"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{streamingStep}</span>
        </div>
      )}

      {/* Plain-Words Pecha Overview */}
      <article className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-2">
        <div className="inline-flex items-center gap-1 rounded-xs bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
          <Sparkles className="w-3 h-3" />
          <span>Personal Understanding Overview · Pecha Folio</span>
        </div>
        <p className="font-serif text-base leading-relaxed text-surface-on">{tab.overview}</p>
      </article>

      {/* Three Plain-Words Sections */}
      <div className="space-y-6">
        {CATEGORY_SECTIONS.map(({ key, title, subtitle, pillClassName, Icon }) => {
          const items = tab.statements.filter((s) => s.category === key);
          return (
            <div key={key} className="border-t border-outline-variant pt-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-surface-on">{title}</h2>
                  <p className="text-xs text-surface-variant">{subtitle}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 self-start rounded-pill px-2.5 py-1 text-xs font-medium ${pillClassName}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>
                    {title} ({items.length})
                  </span>
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs italic text-surface-variant pl-1">
                  No statements in this section yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {items.map((st) => {
                    const corr = st.correction;
                    return (
                      <article
                        key={st.id}
                        className="bg-surface border border-outline-variant hover:border-honey-hover rounded-md p-4 space-y-3 transition-colors"
                      >
                        <p className="text-sm leading-relaxed text-surface-on">
                          {corr?.action === "rewritten" && corr.userText ? corr.userText : st.text}
                        </p>

                        {st.supportingBookmarkIds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-surface-variant">
                              Supporting cards:
                            </span>
                            {st.supportingBookmarkIds.map((bmId) => {
                              const found = cards.find((c) => c.id === bmId);
                              return (
                                <button
                                  key={bmId}
                                  type="button"
                                  onClick={() => onOpenCardById(bmId)}
                                  className="inline-flex items-center gap-1.5 rounded-sm bg-surface-low hover:bg-primary-container border border-outline-variant hover:border-honey-hover px-2.5 py-1 text-xs text-surface-on transition-colors"
                                >
                                  <BookOpen className="w-3 h-3 text-primary shrink-0" />
                                  <span className="truncate max-w-[240px]">
                                    {found ? found.title : bmId}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {corr && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-primary-container/50 border border-honey-hover/60 px-3 py-2 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Sliders className="h-3.5 w-3.5 text-primary" />
                              <span className="font-semibold capitalize text-primary-on-container">
                                {corr.action} by you
                              </span>
                              {corr.calibratedConcepts && corr.calibratedConcepts.length > 0 && (
                                <span className="text-surface-variant">
                                  · Retuned concepts:{" "}
                                  <strong className="text-surface-on">
                                    {corr.calibratedConcepts.join(", ")}
                                  </strong>
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleClear(st.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-surface-variant hover:text-surface-on"
                            >
                              <RotateCcw className="h-3 w-3" /> Reset
                            </button>
                          </div>
                        )}

                        {rewritingId === st.id && (
                          <div className="space-y-2 pt-1">
                            <textarea
                              aria-label="Rewrite understanding statement"
                              rows={2}
                              value={rewriteText}
                              onChange={(e) => setRewriteText(e.target.value)}
                              className="w-full rounded-sm border border-outline bg-surface px-3 py-2 text-sm text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => void handleCorrection(st, "rewritten", rewriteText)}
                                className="rounded-sm bg-primary px-3 py-1.5 text-xs font-semibold text-primary-on"
                              >
                                Save Rewrite &amp; Calibrate
                              </button>
                              <button
                                type="button"
                                onClick={() => setRewritingId(null)}
                                className="rounded-sm border border-outline px-3 py-1.5 text-xs text-surface-variant"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/70">
                          <button
                            type="button"
                            onClick={() => void handleCorrection(st, "confirmed")}
                            className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-secondary-on-container hover:bg-secondary-container transition-colors"
                          >
                            <Check className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRewritingId(st.id);
                              setRewriteText(corr?.userText || st.text);
                            }}
                            className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-primary-on-container hover:bg-primary-container transition-colors"
                          >
                            <Pen className="h-3.5 w-3.5" /> Rewrite
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCorrection(st, "disputed")}
                            className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-error-on-container hover:bg-error-container transition-colors"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Dispute
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
