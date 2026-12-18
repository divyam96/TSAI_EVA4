"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AiStreamEvent,
  BookmarkCardView,
  CorrectionAction,
  Project,
  UnderstandingCategory,
  UnderstandingStatement,
  UnderstandingTab,
} from "@queinb/contracts";
import {
  AlertCircle,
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
  Sparkles,
  XCircle,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

const CATEGORY_SECTIONS: Array<{
  category: UnderstandingCategory;
  title: string;
  pillLabel: string;
  subtitle: string;
  pillClassName: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}> = [
  {
    category: "solid_grasp",
    title: "Solid Grasp",
    pillLabel: "Solid Grasp",
    subtitle: "Concepts and claims well anchored by your highlights, deep reads, and insights.",
    pillClassName: "bg-secondary-container text-secondary-on-container",
    Icon: CheckCircle2,
  },
  {
    category: "partial_view",
    title: "Partial View",
    pillLabel: "Partial View",
    subtitle: "Areas you have skimmed or touched lightly where deeper synthesis remains open.",
    pillClassName: "bg-primary-container text-primary-on-container",
    Icon: CircleDot,
  },
  {
    category: "unexplored",
    title: "Not Yet Explored",
    pillLabel: "Not Yet Explored",
    subtitle: "Frontiers relative to the Project goal or teammates' shared research not yet covered.",
    pillClassName: "bg-surface-high text-surface-variant",
    Icon: HelpCircle,
  },
];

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

function getDisplayedStatementText(statement: UnderstandingStatement): string {
  if (statement.correction?.action === "rewritten" && statement.correction.userText?.trim()) {
    return statement.correction.userText.trim();
  }
  return statement.text;
}

export function UnderstandingTabView({
  project,
  cards,
  onOpenCardById,
}: {
  project: Project;
  cards?: BookmarkCardView[];
  onOpenCardById: (bookmarkId: string) => void;
}) {
  const { client, workspace, showToast } = useHive();

  const [tab, setTab] = useState<UnderstandingTab | null>(null);
  const [fallbackCards, setFallbackCards] = useState<BookmarkCardView[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamLabel, setStreamLabel] = useState<string>("");
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const [editingStatementId, setEditingStatementId] = useState<string | null>(null);
  const [rewriteDraft, setRewriteDraft] = useState<string>("");
  const [rewriteValidationError, setRewriteValidationError] = useState<string | null>(null);
  const [busyStatementId, setBusyStatementId] = useState<string | null>(null);

  const aiPaused = workspace?.privacy.aiEnabled === false;
  const activeUserId = workspace?.currentUser.id;

  const loadUnderstanding = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await client.getUnderstandingTab(project.id);
      setTab(data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load your Private Understanding Tab."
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
    setEditingStatementId(null);

    client
      .getUnderstandingTab(project.id)
      .then((data) => {
        if (!cancelled) {
          setTab(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load your Private Understanding Tab."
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

  useEffect(() => {
    if (cards !== undefined) return;
    let cancelled = false;
    client
      .getProjectCards(project.id)
      .then((res) => {
        if (!cancelled) {
          setFallbackCards(res.cards);
        }
      })
      .catch(() => {
        // Non-critical lookup for human-readable supporting card titles
      });
    return () => {
      cancelled = true;
    };
  }, [cards, client, project.id, activeUserId]);

  const cardTitleById = useMemo(() => {
    const source = cards ?? fallbackCards;
    const map = new Map<string, string>();
    for (const item of source) {
      map.set(item.id, item.title);
    }
    return map;
  }, [cards, fallbackCards]);

  const handleRefresh = useCallback(async () => {
    setIsStreaming(true);
    setRefreshError(null);
    setStreamLabel("Preparing your Understanding Tab synthesis…");

    const handleStreamEvent = (event: AiStreamEvent<UnderstandingTab>) => {
      if (event.label) {
        setStreamLabel(event.label);
      }
      if (event.stage === "complete" && event.payload) {
        setTab(event.payload);
      }
    };

    try {
      const updated = await client.streamRefreshUnderstandingTab(project.id, handleStreamEvent);
      setTab(updated);
    } catch (err) {
      // Preserve last valid `tab` intact on error!
      setRefreshError(
        err instanceof Error ? err.message : "Validation or AI refresh failed."
      );
    } finally {
      setIsStreaming(false);
      setStreamLabel("");
    }
  }, [client, project.id]);

  const handleSaveCorrection = useCallback(
    async (statementId: string, action: CorrectionAction, userText?: string) => {
      if (action === "rewritten") {
        const trimmed = userText?.trim() ?? "";
        if (trimmed.length < 5) {
          setRewriteValidationError("Please enter at least 5 characters describing your understanding.");
          return;
        }
      }

      setBusyStatementId(statementId);
      setRewriteValidationError(null);
      try {
        const updated = await client.saveUnderstandingCorrection(
          project.id,
          statementId,
          action,
          action === "rewritten" ? userText?.trim() : undefined
        );
        setTab(updated);
        if (editingStatementId === statementId) {
          setEditingStatementId(null);
          setRewriteDraft("");
        }
        showToast({
          message: "Understanding correction saved — future AI updates will adapt to this.",
        });
      } catch (err) {
        showToast({
          message:
            err instanceof Error ? err.message : "Couldn't save your understanding correction.",
        });
      } finally {
        setBusyStatementId(null);
      }
    },
    [client, editingStatementId, project.id, showToast]
  );

  const handleResetCorrection = useCallback(
    async (statement: UnderstandingStatement) => {
      const previousCorrection = statement.correction;
      setBusyStatementId(statement.id);
      try {
        const updated = await client.clearUnderstandingCorrection(project.id, statement.id);
        setTab(updated);
        if (editingStatementId === statement.id) {
          setEditingStatementId(null);
          setRewriteDraft("");
        }
        showToast({
          message: "Understanding correction reset.",
          undoLabel: previousCorrection ? "Undo" : undefined,
          onUndo: previousCorrection
            ? async () => {
                const restored = await client.saveUnderstandingCorrection(
                  project.id,
                  statement.id,
                  previousCorrection.action,
                  previousCorrection.userText
                );
                setTab(restored);
              }
            : undefined,
        });
      } catch (err) {
        showToast({
          message: err instanceof Error ? err.message : "Couldn't reset correction.",
        });
      } finally {
        setBusyStatementId(null);
      }
    },
    [client, editingStatementId, project.id, showToast]
  );

  const openRewriteEditor = (statement: UnderstandingStatement) => {
    setEditingStatementId(statement.id);
    setRewriteDraft(getDisplayedStatementText(statement));
    setRewriteValidationError(null);
  };

  return (
    <section
      aria-label="Private Understanding Tab"
      className="max-w-[740px] mx-auto space-y-6 py-2 text-surface-on"
    >
      {/* Top Guard-Bee Privacy Banner */}
      <div className="bg-surface-low border border-outline-variant rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-surface-variant">
            Private to you — teammates never see your Understanding Tab or your corrections; only shared Project-level cards inform the Catch-Up Brief.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-pill bg-surface-high text-surface-variant px-2.5 py-1 text-xs font-medium">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Private to you</span>
        </span>
      </div>

      {/* Pecha Folio Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>AI-drafted · Pecha Folio</span>
            </span>
            {tab && (
              <span className="font-mono text-[11px] text-surface-variant">
                Last updated {formatTimestamp(tab.lastUpdatedAt)}
              </span>
            )}
          </div>
          <h2 className="font-serif text-2xl font-semibold text-surface-on tracking-tight">
            Your Understanding in This Hive
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={isStreaming || aiPaused}
          className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary-container text-primary-on-container border border-outline-variant hover:border-honey-hover px-3.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isStreaming ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh Understanding Tab</span>
        </button>
      </header>

      {/* AI Paused Degraded Banner */}
      {aiPaused && (
        <div
          role="status"
          className="bg-surface-high text-surface-variant border border-outline-variant rounded-sm px-4 py-3 flex items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>AI Processing paused — turn AI On in Settings to refresh</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-pill bg-surface text-surface-variant border border-outline-variant px-2.5 py-0.5 text-[11px] font-medium shrink-0">
            <PauseCircle className="w-3 h-3" aria-hidden="true" />
            <span>AI Paused</span>
          </span>
        </div>
      )}

      {/* Progressive Streaming Shimmer Status (Never Exposes Raw JSON) */}
      {isStreaming && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="queinb-shimmer border border-honey-hover rounded-sm px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-primary-on-container"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{streamLabel || "Streaming validated understanding narrative…"}</span>
        </div>
      )}

      {/* Refresh Error Recovery Banner (Preserves Last Valid Narrative) */}
      {refreshError && (
        <div
          role="alert"
          className="bg-error-container text-error-on-container border border-error/30 rounded-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Couldn&apos;t refresh — Retry</p>
              <p className="opacity-90">{refreshError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Couldn&apos;t refresh — Retry</span>
          </button>
        </div>
      )}

      {/* Initial Load Skeleton */}
      {loading && !tab && (
        <div
          aria-live="polite"
          aria-busy="true"
          className="space-y-3 rounded-md border border-outline-variant bg-surface-low p-6"
        >
          <div className="queinb-shimmer h-4 w-2/5 rounded-xs" />
          <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
          <div className="queinb-shimmer h-3.5 w-4/5 rounded-xs" />
        </div>
      )}

      {/* Initial Load Error */}
      {!loading && loadError && !tab && (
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
            onClick={() => void loadUnderstanding()}
            className="rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium shrink-0"
          >
            Couldn&apos;t refresh — Retry
          </button>
        </div>
      )}

      {/* Main Pecha Content */}
      {tab && (
        <>
          {/* Plain-Words Overview Card Relative to Project Goal */}
          <article className="bg-surface-low border border-outline-variant rounded-md p-5 space-y-2.5">
            {project.goal && (
              <div className="text-xs text-surface-variant flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-surface-on">Project Goal:</span>
                <span>{project.goal}</span>
              </div>
            )}
            <p className="text-sm leading-relaxed text-surface-on">{tab.overview}</p>
          </article>

          {/* Empty State When User Has Saved Zero Bookmarks in Project */}
          {tab.statements.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-8 text-center space-y-2.5">
              <div
                className="mx-auto w-10 h-10 rounded-pill bg-primary-container text-primary-on-container flex items-center justify-center text-lg"
                aria-hidden="true"
              >
                ⬡
              </div>
              <h3 className="font-serif text-lg font-semibold text-surface-on">
                Your Understanding Folio Awaits First Nectar
              </h3>
              <p className="text-xs text-surface-variant max-w-md mx-auto leading-relaxed">
                Save your first bookmark in <strong className="text-surface-on">{project.name}</strong> from the QueinB extension or dashboard. QueinB will describe what you have understood in plain words — privately and ready for your corrections.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {CATEGORY_SECTIONS.map(({ category, title, pillLabel, subtitle, pillClassName, Icon }) => {
                const items = tab.statements.filter((stmt) => stmt.category === category);
                return (
                  <div
                    key={category}
                    className="border-t border-outline-variant pt-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-surface-on">
                          {title}
                        </h3>
                        <p className="text-xs text-surface-variant">{subtitle}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 self-start rounded-pill px-2.5 py-1 text-xs font-medium ${pillClassName}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden={true} />
                        <span>{pillLabel} ({items.length})</span>
                      </span>
                    </div>

                    {items.length === 0 ? (
                      <p className="text-xs italic text-surface-variant pl-1">
                        No statements currently in {title.toLowerCase()}.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {items.map((stmt) => {
                          const displayedText = getDisplayedStatementText(stmt);
                          const isEditing = editingStatementId === stmt.id;
                          const isBusy = busyStatementId === stmt.id;
                          const correction = stmt.correction ?? null;

                          return (
                            <article
                              key={stmt.id}
                              className="bg-surface border border-outline-variant hover:border-honey-hover rounded-md p-4 space-y-3 transition-colors"
                            >
                              {/* Active Correction Badge Row */}
                              {correction && (
                                <div className="flex items-center justify-between gap-2">
                                  {correction.action === "confirmed" && (
                                    <span className="inline-flex items-center gap-1.5 rounded-pill bg-secondary-container text-secondary-on-container px-2.5 py-0.5 text-xs font-medium">
                                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Confirmed</span>
                                    </span>
                                  )}
                                  {correction.action === "rewritten" && (
                                    <span className="inline-flex items-center gap-1.5 rounded-pill bg-primary-container text-primary-on-container px-2.5 py-0.5 text-xs font-medium">
                                      <Pen className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>User-corrected</span>
                                    </span>
                                  )}
                                  {correction.action === "disputed" && (
                                    <span className="inline-flex items-center gap-1.5 rounded-pill bg-error-container text-error-on-container px-2.5 py-0.5 text-xs font-medium">
                                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Disputed</span>
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px] text-surface-variant">
                                    Pinned for future updates
                                  </span>
                                </div>
                              )}

                              {/* Statement Prose or Inline Rewrite Editor */}
                              {isEditing ? (
                                <div className="space-y-2.5">
                                  <label
                                    htmlFor={`rewrite-${stmt.id}`}
                                    className="block text-xs font-medium text-surface-variant"
                                  >
                                    Rewrite how QueinB should record your understanding:
                                  </label>
                                  <textarea
                                    id={`rewrite-${stmt.id}`}
                                    rows={3}
                                    value={rewriteDraft}
                                    onChange={(e) => setRewriteDraft(e.target.value)}
                                    className="w-full rounded-sm border border-outline bg-surface px-3 py-2 text-sm text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
                                  />
                                  {rewriteValidationError && (
                                    <p role="alert" className="text-xs text-error">
                                      {rewriteValidationError}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handleSaveCorrection(stmt.id, "rewritten", rewriteDraft)
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-sm bg-primary text-primary-on px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                                    >
                                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Save Correction</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => {
                                        setEditingStatementId(null);
                                        setRewriteDraft("");
                                        setRewriteValidationError(null);
                                      }}
                                      className="inline-flex items-center rounded-sm border border-outline px-3 py-1.5 text-xs font-medium text-surface-variant hover:bg-surface-low"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-sm leading-relaxed text-surface-on">
                                  {displayedText}
                                </p>
                              )}

                              {/* Supporting Card Reference Chips */}
                              {stmt.supportingBookmarkIds.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  <span className="text-[11px] font-medium text-surface-variant">
                                    Supporting cards:
                                  </span>
                                  {stmt.supportingBookmarkIds.map((bmId) => {
                                    const resolvedTitle = cardTitleById.get(bmId) ?? bmId;
                                    return (
                                      <button
                                        key={bmId}
                                        type="button"
                                        onClick={() => onOpenCardById(bmId)}
                                        className="inline-flex items-center gap-1.5 rounded-sm bg-surface-low hover:bg-primary-container border border-outline-variant hover:border-honey-hover px-2.5 py-1 text-xs text-surface-on transition-colors"
                                      >
                                        <BookOpen
                                          className="w-3 h-3 text-primary shrink-0"
                                          aria-hidden="true"
                                        />
                                        <span className="truncate max-w-[260px]">
                                          {resolvedTitle}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Inline Understanding Correction Controls */}
                              {!isEditing && (
                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/70">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleSaveCorrection(stmt.id, "confirmed")}
                                    className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-secondary-on-container hover:bg-secondary-container transition-colors min-h-[32px] disabled:opacity-50"
                                  >
                                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Confirm ✓</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => openRewriteEditor(stmt)}
                                    className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-primary-on-container hover:bg-primary-container transition-colors min-h-[32px] disabled:opacity-50"
                                  >
                                    <Pen className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Rewrite</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleSaveCorrection(stmt.id, "disputed")}
                                    className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-error-on-container hover:bg-error-container transition-colors min-h-[32px] disabled:opacity-50"
                                  >
                                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Dispute ✗</span>
                                  </button>

                                  {correction && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void handleResetCorrection(stmt)}
                                      className="inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-medium text-surface-variant hover:bg-surface-high transition-colors min-h-[32px] ml-auto disabled:opacity-50"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Reset</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
