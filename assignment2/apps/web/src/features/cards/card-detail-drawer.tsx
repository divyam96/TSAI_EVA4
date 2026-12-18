"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Clock,
  ExternalLink,
  History,
  Layers,
  Lock,
  PauseCircle,
  PenLine,
  PinOff,
  Quote,
  RefreshCw,
  Route,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  BookmarkCardView,
  BrowsingEvent,
  PinnableCardField,
  ReadingDepth,
} from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";
import {
  AiDraftedBadge,
  BookmarkVisibilityBadge,
  ClickLinkedBadge,
  PinnedBadge,
  ReadingDepthBadge,
  ReadOnlyBadge,
  formatDwellMs,
  formatShortUpdated,
} from "./card-badges";

export interface CardDetailDrawerProps {
  card: BookmarkCardView | null;
  open: boolean;
  initialSection?: "card" | "trail";
  onClose: () => void;
  onCardUpdated: (updated: BookmarkCardView) => void;
  onDeleteCard?: (card: BookmarkCardView) => void;
}

function TrailEventItem({
  event,
  isClickLinked = false,
}: {
  event: BrowsingEvent;
  isClickLinked?: boolean;
}) {
  return (
    <div
      className={`rounded-sm border p-3 ${
        isClickLinked
          ? "border-tertiary/25 bg-surface"
          : "border-outline-variant bg-surface"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-surface-variant">
          <span>{event.domain}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>{formatDwellMs(event.dwellMs)}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isClickLinked && <ClickLinkedBadge />}
          <ReadingDepthBadge depth={event.readingDepth} />
        </div>
      </div>

      <a
        href={event.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-tertiary hover:underline"
      >
        <span>{event.title}</span>
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>

      {event.aiTrailSummary && (
        <p className="mt-1 text-xs leading-[18px] text-surface-on">
          {event.aiTrailSummary}
        </p>
      )}

      {event.highlights.length > 0 && (
        <div className="mt-2 space-y-1">
          {event.highlights.map((hl, idx) => (
            <blockquote
              key={`${event.id}-hl-${idx}`}
              className="flex items-start gap-1.5 rounded-xs border-l-2 border-saffron bg-primary-container/35 px-2 py-1 text-[11px] leading-relaxed text-surface-on"
            >
              <Quote
                className="mt-0.5 h-3 w-3 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{hl}</span>
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}

export function CardDetailDrawer({
  card,
  open,
  initialSection = "card",
  onClose,
  onCardUpdated,
  onDeleteCard,
}: CardDetailDrawerProps) {
  const { client, showToast } = useHive();
  const trailSectionRef = useRef<HTMLDivElement | null>(null);

  // User Insight inline editor state
  const [editingInsight, setEditingInsight] = useState(false);
  const [insightDraft, setInsightDraft] = useState("");
  const [savingInsight, setSavingInsight] = useState(false);

  // Knowledge Card field inline editor state
  const [editingField, setEditingField] = useState<PinnableCardField | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");
  const [savingField, setSavingField] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  // Streaming Regenerate state
  const [regenerating, setRegenerating] = useState(false);
  const [regenerateLabel, setRegenerateLabel] = useState<string>("");
  const [regenerateError, setRegenerateError] = useState<string | null>(null);

  // ±5 Trail & Click-Linked Context Window state
  const [trailLoading, setTrailLoading] = useState(false);
  const [trailPaginating, setTrailPaginating] = useState(false);
  const [trailError, setTrailError] = useState<string | null>(null);
  const [shortTrailHeadline, setShortTrailHeadline] = useState("");
  const [beforeEvents, setBeforeEvents] = useState<BrowsingEvent[]>([]);
  const [afterEvents, setAfterEvents] = useState<BrowsingEvent[]>([]);
  const [clickLinkedEvents, setClickLinkedEvents] = useState<BrowsingEvent[]>([]);
  const [hasMoreBefore, setHasMoreBefore] = useState(false);
  const [hasMoreAfter, setHasMoreAfter] = useState(false);
  const [beforeOffset, setBeforeOffset] = useState(0);
  const [afterOffset, setAfterOffset] = useState(0);

  const activeCardId = card?.id ?? null;

  // Reset inline edit states when switching cards or closing
  useEffect(() => {
    setEditingInsight(false);
    setInsightDraft(card?.userInsight ?? "");
    setEditingField(null);
    setFieldDraft("");
    setFieldError(null);
    setRegenerateError(null);
  }, [activeCardId, open]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Load initial ±5 Context Window + Click-Linked pages
  const loadInitialContextWindow = useCallback(async () => {
    if (!open || !activeCardId) return;
    setTrailLoading(true);
    setTrailError(null);
    try {
      const win = await client.getContextWindow(activeCardId, {
        beforeOffset: 0,
        afterOffset: 0,
        limit: 5,
      });
      setShortTrailHeadline(win.shortTrailSummary);
      setBeforeEvents(win.beforeEvents);
      setAfterEvents(win.afterEvents);
      setClickLinkedEvents(win.clickLinkedEvents);
      setHasMoreBefore(win.hasMoreBefore);
      setHasMoreAfter(win.hasMoreAfter);
      setBeforeOffset(0);
      setAfterOffset(0);
    } catch (err) {
      setTrailError(
        err instanceof Error ? err.message : "Failed to load foraging trail."
      );
    } finally {
      setTrailLoading(false);
    }
  }, [client, open, activeCardId]);

  useEffect(() => {
    void loadInitialContextWindow();
  }, [loadInitialContextWindow]);

  // Scroll to trail section when opened via "Expand trail"
  useEffect(() => {
    if (!open || initialSection !== "trail") return;
    const timer = setTimeout(() => {
      trailSectionRef.current?.scrollIntoView?.({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [open, initialSection, activeCardId]);

  if (!open || !card) {
    return null;
  }

  const kc = card.knowledgeCard;
  const isPinned = (field: PinnableCardField) =>
    Boolean(kc?.pinnedFields.includes(field));

  const handleSaveUserInsight = async () => {
    if (!card.canEdit || savingInsight) return;
    const previousInsight = card.userInsight;
    setSavingInsight(true);
    // Optimistic UI update (<100ms)
    onCardUpdated({ ...card, userInsight: insightDraft });
    try {
      const updated = await client.updateBookmark(card.id, {
        userInsight: insightDraft,
      });
      onCardUpdated(updated);
      setEditingInsight(false);
      showToast({
        message: "Saved User Insight.",
        undoLabel: "Revert",
        onUndo: async () => {
          const reverted = await client.updateBookmark(card.id, {
            userInsight: previousInsight,
          });
          onCardUpdated(reverted);
        },
      });
    } catch (err) {
      onCardUpdated({ ...card, userInsight: previousInsight });
      setFieldError(
        err instanceof Error ? err.message : "Could not save User Insight."
      );
    } finally {
      setSavingInsight(false);
    }
  };

  const handleToggleVisibility = async () => {
    if (!card.canEdit) return;
    const nextVisibility =
      card.visibility === "private" ? "project_level" : "private";
    onCardUpdated({ ...card, visibility: nextVisibility });
    try {
      const updated = await client.updateBookmark(card.id, {
        visibility: nextVisibility,
      });
      onCardUpdated(updated);
      showToast({
        message:
          nextVisibility === "private"
            ? "Card switched to Private."
            : "Card shared at Project-level.",
      });
    } catch (err) {
      onCardUpdated(card);
      setFieldError(
        err instanceof Error ? err.message : "Could not change visibility."
      );
    }
  };

  const beginFieldEdit = (field: PinnableCardField) => {
    if (!card.canEdit || !kc) return;
    setFieldError(null);
    setEditingField(field);
    if (field === "aiSummary") {
      setFieldDraft(kc.pagePart.aiSummary);
    } else if (field === "keyClaims") {
      setFieldDraft(kc.pagePart.keyClaims.join("\n"));
    } else if (field === "personalTakeaways") {
      setFieldDraft(kc.personalPart.personalTakeaways.join("\n"));
    } else if (field === "connections") {
      setFieldDraft(kc.personalPart.connections.join("\n"));
    }
  };

  const handleSavePinnedField = async (field: PinnableCardField) => {
    if (!card.canEdit || savingField) return;
    setSavingField(true);
    setFieldError(null);

    try {
      let value: string | string[];
      if (field === "aiSummary") {
        const trimmed = fieldDraft.trim();
        if (trimmed.length < 10) {
          setFieldError("AI Summary must be at least 10 characters.");
          setSavingField(false);
          return;
        }
        value = trimmed;
      } else {
        const lines = fieldDraft
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        if (lines.length === 0 && field !== "connections") {
          setFieldError("Enter at least one item (one per line).");
          setSavingField(false);
          return;
        }
        value = lines;
      }

      const updated = await client.updateKnowledgeCardField(card.id, field, value);
      onCardUpdated(updated);
      setEditingField(null);
      showToast({
        message: "Saved & pinned field edit (protected from future AI refreshes).",
      });
    } catch (err) {
      setFieldError(
        err instanceof Error ? err.message : "Could not save pinned edit."
      );
    } finally {
      setSavingField(false);
    }
  };

  const handleChangeReadingDepth = async (depth: ReadingDepth) => {
    if (!card.canEdit) return;
    setFieldError(null);
    try {
      const updated = await client.updateKnowledgeCardField(
        card.id,
        "readingDepth",
        depth
      );
      onCardUpdated(updated);
      showToast({ message: `Pinned Reading Depth as "${depth}".` });
    } catch (err) {
      setFieldError(
        err instanceof Error ? err.message : "Could not update Reading Depth."
      );
    }
  };

  const handleUnpinField = async (field: PinnableCardField) => {
    if (!card.canEdit) return;
    setFieldError(null);
    try {
      const updated = await client.unpinKnowledgeCardField(card.id, field);
      onCardUpdated(updated);
      showToast({
        message: "Unpinned field — future refreshes can update it again.",
      });
    } catch (err) {
      setFieldError(
        err instanceof Error ? err.message : "Could not unpin field."
      );
    }
  };

  const handleRegenerateCard = async () => {
    if (!card.canEdit || regenerating) return;
    setRegenerating(true);
    setRegenerateError(null);
    setRegenerateLabel(
      "Streaming Knowledge Card from Gemini Flash (preserving pinned edits)…"
    );
    try {
      const updatedKc = await client.streamRegenerateCard(card.id, (ev) => {
        if (ev.label) {
          setRegenerateLabel(ev.label);
        }
      });
      onCardUpdated({
        ...card,
        knowledgeCard: updatedKc,
      });
      showToast({
        message: "Knowledge Card regenerated cleanly (pinned fields preserved).",
      });
    } catch (err) {
      setRegenerateError(
        err instanceof Error
          ? err.message
          : "Couldn't regenerate Knowledge Card."
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleBrowseEarlier = async () => {
    if (trailPaginating || !hasMoreBefore) return;
    const nextBeforeOffset = beforeOffset + 5;
    setTrailPaginating(true);
    setTrailError(null);
    try {
      const win = await client.getContextWindow(card.id, {
        beforeOffset: nextBeforeOffset,
        afterOffset,
        limit: 5,
      });
      setBeforeEvents((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const earlier = win.beforeEvents.filter((e) => !existingIds.has(e.id));
        return [...earlier, ...prev];
      });
      setHasMoreBefore(win.hasMoreBefore);
      setBeforeOffset(nextBeforeOffset);
    } catch (err) {
      setTrailError(
        err instanceof Error
          ? err.message
          : "Failed to load earlier foraging events."
      );
    } finally {
      setTrailPaginating(false);
    }
  };

  const handleBrowseLater = async () => {
    if (trailPaginating || !hasMoreAfter) return;
    const nextAfterOffset = afterOffset + 5;
    setTrailPaginating(true);
    setTrailError(null);
    try {
      const win = await client.getContextWindow(card.id, {
        beforeOffset,
        afterOffset: nextAfterOffset,
        limit: 5,
      });
      setAfterEvents((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const later = win.afterEvents.filter((e) => !existingIds.has(e.id));
        return [...prev, ...later];
      });
      setHasMoreAfter(win.hasMoreAfter);
      setAfterOffset(nextAfterOffset);
    } catch (err) {
      setTrailError(
        err instanceof Error
          ? err.message
          : "Failed to load later foraging events."
      );
    } finally {
      setTrailPaginating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop Scrim */}
      <div
        data-testid="card-drawer-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 transition-opacity"
      />

      {/* M3 Modal Side Sheet (S3) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-drawer-title"
        className="relative z-50 flex h-full w-full max-w-[580px] flex-col overflow-hidden rounded-l-lg border-l border-outline-variant bg-surface shadow-m3-3"
      >
        {/* Drawer Header */}
        <div className="border-b border-outline-variant bg-surface px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <BookmarkVisibilityBadge visibility={card.visibility} />
              {!card.canEdit && <ReadOnlyBadge />}
              <span className="inline-flex items-center gap-1.5 text-xs text-surface-variant">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-pill bg-surface-container text-[10px] font-semibold text-surface-on">
                  {card.creatorInitials}
                </span>
                <span>{card.creatorName}</span>
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close card detail drawer"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xs text-surface-variant transition-colors hover:bg-surface-container hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h2
            id="card-drawer-title"
            className="mt-2.5 text-lg font-semibold leading-snug text-surface-on"
          >
            {card.title}
          </h2>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-tertiary hover:underline"
            >
              <span>{card.domain}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            {card.canEdit && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleToggleVisibility()}
                  className="inline-flex h-7 items-center gap-1 rounded-xs border border-outline-variant bg-surface-low px-2.5 text-xs font-medium text-surface-on hover:bg-surface-container"
                >
                  {card.visibility === "private" ? (
                    <>
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      <span>Share to Project-level</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Make Private</span>
                    </>
                  )}
                </button>

                {onDeleteCard && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCard(card);
                      onClose();
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-xs px-2 text-xs font-medium text-error hover:bg-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {fieldError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-sm bg-error-container px-3 py-2 text-xs text-error-on-container"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{fieldError}</span>
            </div>
          )}

          {/* 1. Human User Insight Block */}
          <section aria-label="User Insight">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-surface-on">
                  User Insight
                </h3>
                <span className="text-[11px] text-surface-variant">
                  Human note · Never overwritten by AI
                </span>
              </div>

              {card.canEdit && !editingInsight && (
                <button
                  type="button"
                  onClick={() => {
                    setInsightDraft(card.userInsight);
                    setEditingInsight(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-xs px-2 py-1 text-xs font-medium text-primary hover:bg-primary-container/50"
                >
                  <PenLine className="h-3 w-3" aria-hidden="true" />
                  <span>{card.userInsight ? "Edit Insight" : "Add insight"}</span>
                </button>
              )}
            </div>

            <div className="rounded-r-sm border-l-[2.5px] border-saffron bg-primary-container/50 p-3.5">
              {editingInsight ? (
                <div className="space-y-2.5">
                  <textarea
                    aria-label="User Insight"
                    rows={3}
                    value={insightDraft}
                    onChange={(e) => setInsightDraft(e.target.value)}
                    placeholder="Capture why this page matters to your research…"
                    className="w-full rounded-xs border border-outline bg-surface-lowest p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInsight(false);
                        setInsightDraft(card.userInsight);
                      }}
                      className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingInsight}
                      onClick={() => void handleSaveUserInsight()}
                      className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on disabled:opacity-50"
                    >
                      {savingInsight ? "Saving…" : "Save Insight"}
                    </button>
                  </div>
                </div>
              ) : card.userInsight.trim().length > 0 ? (
                <p className="text-sm leading-relaxed text-surface-on">
                  {card.userInsight}
                </p>
              ) : (
                <p className="text-xs italic text-surface-variant">
                  No personal insight added yet.
                </p>
              )}
            </div>
          </section>

          {/* 2. Living AI Knowledge Card (Page Part + Personal Part) */}
          <section
            aria-label="Living AI Knowledge Card"
            className="space-y-4 border-t border-outline-variant pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-surface-on">
                  Living AI Knowledge Card
                </h3>
                <AiDraftedBadge />
                {kc && (
                  <span className="font-mono text-[11px] text-surface-variant">
                    Updated {formatShortUpdated(kc.lastUpdatedAt)}
                  </span>
                )}
              </div>

              {card.canEdit && (
                <button
                  type="button"
                  disabled={regenerating}
                  onClick={() => void handleRegenerateCard()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary-container px-3 text-xs font-semibold text-primary-on-container transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>
                    {kc ? "Regenerate Knowledge Card" : "Generate Knowledge Card"}
                  </span>
                </button>
              )}
            </div>

            {regenerating && (
              <div
                role="status"
                aria-live="polite"
                aria-busy="true"
                className="space-y-2 rounded-sm border border-outline-variant bg-surface-low p-3.5"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-primary-on-container">
                  <Sparkles
                    className="h-3.5 w-3.5 animate-pulse text-primary"
                    aria-hidden="true"
                  />
                  <span>{regenerateLabel}</span>
                </div>
                <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
                <div className="queinb-shimmer h-3.5 w-4/5 rounded-xs" />
              </div>
            )}

            {regenerateError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-error-container px-3 py-2.5 text-xs text-error-on-container"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{regenerateError}</span>
                </span>
                {card.canEdit && (
                  <button
                    type="button"
                    onClick={() => void handleRegenerateCard()}
                    className="rounded-xs bg-error px-2.5 py-1 text-[11px] font-semibold text-error-on"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {!kc ? (
              <div className="flex items-center gap-2 rounded-sm border border-outline-variant bg-surface-high/50 p-4 text-xs text-surface-variant">
                <PauseCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  AI Processing was paused when this bookmark was saved. Your
                  bookmark and User Insight are intact.
                </span>
              </div>
            ) : (
              <div className="space-y-5">
                {/* 2A. PAGE PART */}
                <div className="space-y-3.5 rounded-md border border-outline-variant bg-surface-lowest p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2.5">
                    <div>
                      <h4 className="text-sm font-semibold text-surface-on">
                        Page Part
                      </h4>
                      <p className="text-[11px] text-surface-variant">
                        Generated once per URL content hash · Reused across the hive
                      </p>
                    </div>
                    <span className="rounded-xs bg-surface-container px-2 py-0.5 font-mono text-[10px] text-surface-variant">
                      {kc.pagePart.contentHash}
                    </span>
                  </div>

                  {/* AI Summary */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">
                          AI Summary
                        </span>
                        {isPinned("aiSummary") && <PinnedBadge />}
                      </div>

                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("aiSummary") && (
                            <button
                              type="button"
                              aria-label="Unpin AI Summary"
                              onClick={() => void handleUnpinField("aiSummary")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-surface-variant hover:bg-surface-container hover:text-surface-on"
                            >
                              <PinOff className="h-3 w-3" aria-hidden="true" />
                              <span>Unpin</span>
                            </button>
                          )}
                          {editingField !== "aiSummary" && (
                            <button
                              type="button"
                              aria-label="Edit AI Summary"
                              onClick={() => beginFieldEdit("aiSummary")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-container/50"
                            >
                              <PenLine className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "aiSummary" ? (
                      <div className="space-y-2">
                        <textarea
                          aria-label="Edit AI Summary text"
                          rows={4}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          className="w-full rounded-xs border border-outline bg-surface p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingField}
                            onClick={() => void handleSavePinnedField("aiSummary")}
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on disabled:opacity-50"
                          >
                            {savingField ? "Saving…" : "Save & Pin"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm leading-[22px] text-surface-on">
                        {kc.pagePart.aiSummary}
                      </p>
                    )}
                  </div>

                  {/* Key Claims */}
                  <div className="space-y-1.5 border-t border-outline-variant/60 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">
                          Key Claims
                        </span>
                        {isPinned("keyClaims") && <PinnedBadge />}
                      </div>

                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("keyClaims") && (
                            <button
                              type="button"
                              aria-label="Unpin Key Claims"
                              onClick={() => void handleUnpinField("keyClaims")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-surface-variant hover:bg-surface-container hover:text-surface-on"
                            >
                              <PinOff className="h-3 w-3" aria-hidden="true" />
                              <span>Unpin</span>
                            </button>
                          )}
                          {editingField !== "keyClaims" && (
                            <button
                              type="button"
                              aria-label="Edit Key Claims"
                              onClick={() => beginFieldEdit("keyClaims")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-container/50"
                            >
                              <PenLine className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "keyClaims" ? (
                      <div className="space-y-2">
                        <textarea
                          aria-label="Edit Key Claims list"
                          rows={4}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          placeholder="One key claim per line"
                          className="w-full rounded-xs border border-outline bg-surface p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingField}
                            onClick={() => void handleSavePinnedField("keyClaims")}
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on disabled:opacity-50"
                          >
                            {savingField ? "Saving…" : "Save & Pin"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <ul className="list-disc space-y-1.5 pl-4 text-sm leading-[21px] text-surface-on">
                        {kc.pagePart.keyClaims.map((claim, idx) => (
                          <li key={idx}>{claim}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* 2B. PERSONAL PART */}
                <div className="space-y-4 rounded-md border border-outline-variant bg-surface-lowest p-4">
                  <div className="border-b border-outline-variant pb-2.5">
                    <h4 className="text-sm font-semibold text-surface-on">
                      Personal Part
                    </h4>
                    <p className="text-[11px] text-surface-variant">
                      Living synthesis · Refreshed in project synergy around your
                      attention & trail
                    </p>
                  </div>

                  {/* Personal Takeaways */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">
                          Personal Takeaways
                        </span>
                        {isPinned("personalTakeaways") && <PinnedBadge />}
                      </div>

                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("personalTakeaways") && (
                            <button
                              type="button"
                              aria-label="Unpin Personal Takeaways"
                              onClick={() =>
                                void handleUnpinField("personalTakeaways")
                              }
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-surface-variant hover:bg-surface-container hover:text-surface-on"
                            >
                              <PinOff className="h-3 w-3" aria-hidden="true" />
                              <span>Unpin</span>
                            </button>
                          )}
                          {editingField !== "personalTakeaways" && (
                            <button
                              type="button"
                              aria-label="Edit Personal Takeaways"
                              onClick={() => beginFieldEdit("personalTakeaways")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-container/50"
                            >
                              <PenLine className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "personalTakeaways" ? (
                      <div className="space-y-2">
                        <textarea
                          aria-label="Edit Personal Takeaways list"
                          rows={4}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          placeholder="One personal takeaway per line"
                          className="w-full rounded-xs border border-outline bg-surface p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingField}
                            onClick={() =>
                              void handleSavePinnedField("personalTakeaways")
                            }
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on disabled:opacity-50"
                          >
                            {savingField ? "Saving…" : "Save & Pin"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <ul className="list-disc space-y-1.5 pl-4 text-sm leading-[21px] text-surface-on">
                        {kc.personalPart.personalTakeaways.map((takeaway, idx) => (
                          <li key={idx}>{takeaway}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Key Concepts with Turquoise/Saffron Attention Weight Bars (0–100%) */}
                  <div className="space-y-2 border-t border-outline-variant/60 pt-3">
                    <span className="block text-xs font-semibold text-surface-on">
                      Key Concepts & Attention Weights
                    </span>
                    <div className="space-y-2">
                      {kc.personalPart.concepts.map((concept) => {
                        const pct = Math.round(concept.weight * 100);
                        const highWeight = concept.weight >= 0.85;
                        return (
                          <div key={concept.name} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-surface-on">
                                {concept.name}
                              </span>
                              <span className="font-mono text-[11px] text-surface-variant">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-container">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full rounded-pill ${
                                  highWeight ? "bg-turquoise" : "bg-saffron"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reading Depth Selector */}
                  <div className="space-y-2 border-t border-outline-variant/60 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">
                          Reading Depth
                        </span>
                        <ReadingDepthBadge depth={kc.personalPart.readingDepth} />
                        {isPinned("readingDepth") && <PinnedBadge />}
                      </div>

                      {card.canEdit && isPinned("readingDepth") && (
                        <button
                          type="button"
                          aria-label="Unpin Reading Depth"
                          onClick={() => void handleUnpinField("readingDepth")}
                          className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-surface-variant hover:bg-surface-container hover:text-surface-on"
                        >
                          <PinOff className="h-3 w-3" aria-hidden="true" />
                          <span>Unpin</span>
                        </button>
                      )}
                    </div>

                    {card.canEdit && (
                      <div
                        role="group"
                        aria-label="Select Reading Depth"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        {(
                          [
                            { value: "skimmed", label: "Skimmed" },
                            { value: "moderate", label: "Moderate" },
                            { value: "deep", label: "Deep Read" },
                          ] as const
                        ).map((opt) => {
                          const active =
                            kc.personalPart.readingDepth === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                void handleChangeReadingDepth(opt.value)
                              }
                              className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors ${
                                active
                                  ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                                  : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Connections to Other Project Cards */}
                  <div className="space-y-1.5 border-t border-outline-variant/60 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">
                          Connections
                        </span>
                        {isPinned("connections") && <PinnedBadge />}
                      </div>

                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("connections") && (
                            <button
                              type="button"
                              aria-label="Unpin Connections"
                              onClick={() => void handleUnpinField("connections")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-surface-variant hover:bg-surface-container hover:text-surface-on"
                            >
                              <PinOff className="h-3 w-3" aria-hidden="true" />
                              <span>Unpin</span>
                            </button>
                          )}
                          {editingField !== "connections" && (
                            <button
                              type="button"
                              aria-label="Edit Connections"
                              onClick={() => beginFieldEdit("connections")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-container/50"
                            >
                              <PenLine className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "connections" ? (
                      <div className="space-y-2">
                        <textarea
                          aria-label="Edit Connections list"
                          rows={3}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          placeholder="One cross-card connection per line"
                          className="w-full rounded-xs border border-outline bg-surface p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingField}
                            onClick={() =>
                              void handleSavePinnedField("connections")
                            }
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on disabled:opacity-50"
                          >
                            {savingField ? "Saving…" : "Save & Pin"}
                          </button>
                        </div>
                      </div>
                    ) : kc.personalPart.connections.length > 0 ? (
                      <ul className="list-disc space-y-1 pl-4 text-sm leading-[21px] text-surface-on">
                        {kc.personalPart.connections.map((conn, idx) => (
                          <li key={idx}>{conn}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs italic text-surface-variant">
                        No cross-card connections synthesized yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 3. Context Window (±5 Foraging Trail & Click-Linked Pages) */}
          <section
            ref={trailSectionRef}
            aria-label="Foraging Trail and Click-Linked Pages"
            className="space-y-4 rounded-md border border-outline-variant bg-surface-low p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <Route className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-surface-on">
                  Context Window (±5 Foraging Trail)
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-surface-variant">
                {shortTrailHeadline || card.shortTrailSummary}
              </p>
            </div>

            {trailError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-sm bg-error-container px-3 py-2 text-xs text-error-on-container"
              >
                <span>{trailError}</span>
                <button
                  type="button"
                  onClick={() => void loadInitialContextWindow()}
                  className="rounded-xs bg-error px-2.5 py-1 font-semibold text-error-on"
                >
                  Retry
                </button>
              </div>
            )}

            {trailLoading ? (
              <div className="space-y-2.5" aria-busy="true">
                <div className="queinb-shimmer h-16 w-full rounded-sm" />
                <div className="queinb-shimmer h-16 w-full rounded-sm" />
              </div>
            ) : (
              <div className="space-y-3">
                {hasMoreBefore ? (
                  <button
                    type="button"
                    disabled={trailPaginating}
                    onClick={() => void handleBrowseEarlier()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-outline bg-surface px-3 text-xs font-medium text-surface-on hover:bg-surface-container disabled:opacity-50"
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {trailPaginating ? "Loading earlier…" : "Browse earlier"}
                    </span>
                  </button>
                ) : (
                  beforeEvents.length > 0 && (
                    <div className="text-[11px] font-medium text-surface-variant">
                      Start of captured session
                    </div>
                  )
                )}

                {/* Vertical ±5 Timeline */}
                <div className="relative space-y-3 border-l border-outline-variant pl-4">
                  {beforeEvents.map((evt) => (
                    <div key={evt.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-3.5 h-2.5 w-2.5 rounded-pill border border-outline bg-surface"
                      />
                      <TrailEventItem event={evt} />
                    </div>
                  ))}

                  {/* Anchor Bookmark Marker */}
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[22px] top-3.5 h-3 w-3 rounded-pill bg-primary"
                    />
                    <div className="rounded-sm border border-honey-hover bg-primary-container/60 p-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-primary-on-container">
                        <span>⬡ Anchor Bookmark</span>
                        <span className="font-mono">{card.domain}</span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-surface-on">
                        {card.title}
                      </div>
                    </div>
                  </div>

                  {afterEvents.map((evt) => (
                    <div key={evt.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-3.5 h-2.5 w-2.5 rounded-pill border border-outline bg-surface"
                      />
                      <TrailEventItem event={evt} />
                    </div>
                  ))}
                </div>

                {beforeEvents.length === 0 && afterEvents.length === 0 && (
                  <p className="text-xs italic text-surface-variant">
                    No surrounding ±5 foraging events were captured around this
                    bookmark.
                  </p>
                )}

                {hasMoreAfter ? (
                  <button
                    type="button"
                    disabled={trailPaginating}
                    onClick={() => void handleBrowseLater()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-outline bg-surface px-3 text-xs font-medium text-surface-on hover:bg-surface-container disabled:opacity-50"
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {trailPaginating ? "Loading later…" : "Browse later"}
                    </span>
                  </button>
                ) : (
                  afterEvents.length > 0 && (
                    <div className="text-[11px] font-medium text-surface-variant">
                      End of captured session
                    </div>
                  )
                )}

                {/* Dedicated Click-Linked Pages Section */}
                <div className="space-y-2.5 border-t border-outline-variant pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-semibold text-surface-on">
                        Click-Linked Pages
                      </h4>
                      <ClickLinkedBadge />
                    </div>
                    <span className="text-[11px] text-surface-variant">
                      Outbound / inbound links outside the ±5 window
                    </span>
                  </div>

                  {clickLinkedEvents.length > 0 ? (
                    <div className="space-y-2.5">
                      {clickLinkedEvents.map((evt) => (
                        <TrailEventItem
                          key={evt.id}
                          event={evt}
                          isClickLinked
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs italic text-surface-variant">
                      No click-linked pages outside the ±5 window.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
