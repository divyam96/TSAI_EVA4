"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Clock,
  Compass,
  ExternalLink,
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
  initialSection?: "card" | "trail";
  onClose: () => void;
  onUpdated: (card: BookmarkCardView) => void;
  onDeleted: (deletedId: string, restoredCard?: BookmarkCardView) => void;
}

function TrailEventItem({
  event,
  relationLabel,
  isClickLinked = false,
}: {
  event: BrowsingEvent;
  relationLabel: string;
  isClickLinked?: boolean;
}) {
  const lw = event.localWisdom;
  return (
    <li
      className={`rounded-sm border p-3.5 space-y-2 ${
        isClickLinked
          ? "border-tertiary/30 bg-surface"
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
          <span className="rounded-pill bg-surface-container px-2 py-0.5 text-[10px] font-medium text-surface-variant">
            {relationLabel}
          </span>
          {isClickLinked && <ClickLinkedBadge />}
          {event.discoveryOrigin && !isClickLinked && (
            <span className="rounded-pill bg-tertiary-container px-2 py-0.5 font-mono text-[10px] text-tertiary-on-container">
              {event.discoveryOrigin.replace(/_/g, " ")}
            </span>
          )}
          <ReadingDepthBadge depth={event.readingDepth} />
        </div>
      </div>

      <a
        href={event.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary hover:underline"
      >
        <span>{event.title}</span>
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>

      {/* Distilled Local Wisdom Packet (Three Winds — v3) */}
      {lw ? (
        <div
          data-testid={`local-wisdom-${event.id}`}
          className="rounded-r-sm border-l-2 border-saffron bg-surface-container px-3 py-2 space-y-1 text-xs"
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-primary">
            <span className="inline-flex items-center gap-1">
              <Compass className="h-3 w-3" aria-hidden="true" />
              <span>Local Wisdom (In the Moment)</span>
            </span>
            {lw.objectiveAlignment && (
              <span className="uppercase tracking-wider">{lw.objectiveAlignment}</span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-surface-on">{lw.takeaway}</p>
          {lw.honeyRelation && (
            <p className="text-[11px] text-surface-variant">
              <strong className="text-surface-on">Honey awareness:</strong> {lw.honeyRelation}
            </p>
          )}
          {lw.trailThread && (
            <p className="text-[11px] text-surface-variant">
              <strong className="text-surface-on">Trail thread:</strong> {lw.trailThread}
            </p>
          )}
          {lw.emergentThemeHint && (
            <p className="text-[11px] font-medium text-tertiary">
              Emergent motif: {lw.emergentThemeHint}
            </p>
          )}
        </div>
      ) : (
        event.aiTrailSummary && (
          <p className="text-xs leading-[18px] text-surface-on">{event.aiTrailSummary}</p>
        )
      )}

      {event.highlights.length > 0 && (
        <div className="space-y-1">
          {event.highlights.map((hl, idx) => (
            <blockquote
              key={`${event.id}-hl-${idx}`}
              className="flex items-start gap-1.5 rounded-xs border-l-2 border-saffron bg-primary-container/35 px-2 py-1 text-[11px] leading-relaxed text-surface-on"
            >
              <Quote className="mt-0.5 h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
              <span>{hl}</span>
            </blockquote>
          ))}
        </div>
      )}
    </li>
  );
}

export function CardDetailDrawer({
  card,
  initialSection = "card",
  onClose,
  onUpdated,
  onDeleted,
}: CardDetailDrawerProps) {
  const { client, showToast } = useHive();
  const trailSectionRef = useRef<HTMLElement | null>(null);

  const [editingInsight, setEditingInsight] = useState(false);
  const [insightDraft, setInsightDraft] = useState("");
  const [savingInsight, setSavingInsight] = useState(false);

  const [editingField, setEditingField] = useState<PinnableCardField | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");
  const [savingField, setSavingField] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const [regenerating, setRegenerating] = useState(false);
  const [regenLabel, setRegenLabel] = useState("");
  const [regenError, setRegenError] = useState<string | null>(null);

  const [trailLoading, setTrailLoading] = useState(false);
  const [shortTrailHeadline, setShortTrailHeadline] = useState("");
  const [beforeEvents, setBeforeEvents] = useState<BrowsingEvent[]>([]);
  const [afterEvents, setAfterEvents] = useState<BrowsingEvent[]>([]);
  const [clickLinkedEvents, setClickLinkedEvents] = useState<BrowsingEvent[]>([]);
  const [hasMoreBefore, setHasMoreBefore] = useState(false);
  const [hasMoreAfter, setHasMoreAfter] = useState(false);
  const [beforeOffset, setBeforeOffset] = useState(0);
  const [afterOffset, setAfterOffset] = useState(0);

  const activeCardId = card?.id ?? null;

  useEffect(() => {
    setEditingInsight(false);
    setInsightDraft(card?.userInsight ?? "");
    setEditingField(null);
    setFieldDraft("");
    setFieldError(null);
    setRegenError(null);
  }, [activeCardId, card?.userInsight]);

  useEffect(() => {
    if (!card) return;
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [card, onClose]);

  const loadContext = useCallback(
    async (bookmarkId: string, bOff = 0, aOff = 0, appendMode?: "before" | "after") => {
      if (!appendMode) setTrailLoading(true);
      try {
        const win = await client.getContextWindow(bookmarkId, {
          beforeOffset: bOff,
          afterOffset: aOff,
          limit: 5,
        });
        setShortTrailHeadline(win.shortTrailSummary);
        if (appendMode === "before") {
          setBeforeEvents((prev) => [
            ...win.beforeEvents.filter((e) => !prev.some((p) => p.id === e.id)),
            ...prev,
          ]);
        } else if (appendMode === "after") {
          setAfterEvents((prev) => [
            ...prev,
            ...win.afterEvents.filter((e) => !prev.some((p) => p.id === e.id)),
          ]);
        } else {
          setBeforeEvents(win.beforeEvents);
          setAfterEvents(win.afterEvents);
          setClickLinkedEvents(win.clickLinkedEvents);
        }
        setHasMoreBefore(win.hasMoreBefore);
        setHasMoreAfter(win.hasMoreAfter);
        setBeforeOffset(bOff);
        setAfterOffset(aOff);
      } finally {
        setTrailLoading(false);
      }
    },
    [client]
  );

  useEffect(() => {
    if (!activeCardId) return;
    void loadContext(activeCardId, 0, 0);
  }, [activeCardId, loadContext]);

  useEffect(() => {
    if (!card || initialSection !== "trail") return;
    const timer = setTimeout(() => {
      trailSectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
    }, 60);
    return () => clearTimeout(timer);
  }, [card, initialSection]);

  if (!card) return null;
  const kc = card.knowledgeCard;
  const isPinned = (f: PinnableCardField) => Boolean(kc?.pinnedFields.includes(f));

  const handleSaveInsight = async () => {
    if (!card.canEdit || savingInsight) return;
    const prevInsight = card.userInsight;
    setSavingInsight(true);
    onUpdated({ ...card, userInsight: insightDraft });
    try {
      const updated = await client.updateBookmark(card.id, { userInsight: insightDraft });
      onUpdated(updated);
      setEditingInsight(false);
      showToast({
        message: "Saved User Insight.",
        undoLabel: "Revert",
        onUndo: async () => {
          const reverted = await client.updateBookmark(card.id, { userInsight: prevInsight });
          onUpdated(reverted);
        },
      });
    } catch (err) {
      onUpdated({ ...card, userInsight: prevInsight });
      setFieldError(err instanceof Error ? err.message : "Could not save User Insight.");
    } finally {
      setSavingInsight(false);
    }
  };

  const handleToggleVisibility = async () => {
    const nextVis = card.visibility === "private" ? "project_level" : "private";
    const updated = await client.updateBookmark(card.id, { visibility: nextVis });
    onUpdated(updated);
    showToast({
      message:
        nextVis === "private"
          ? "Card switched to Private (excluded from Queen Bee Catch-Up Briefs)."
          : "Card shared at Project-level.",
    });
  };

  const beginFieldEdit = (field: PinnableCardField) => {
    if (!card.canEdit || !kc) return;
    setFieldError(null);
    setEditingField(field);
    if (field === "aiSummary") setFieldDraft(kc.pagePart.aiSummary);
    else if (field === "keyClaims") setFieldDraft(kc.pagePart.keyClaims.join("\n"));
    else if (field === "personalTakeaways")
      setFieldDraft(kc.personalPart.personalTakeaways.join("\n"));
    else if (field === "connections") setFieldDraft(kc.personalPart.connections.join("\n"));
  };

  const handleSavePinnedField = async (field: PinnableCardField) => {
    if (!card.canEdit || savingField) return;
    setSavingField(true);
    setFieldError(null);
    try {
      const value =
        field === "aiSummary"
          ? fieldDraft.trim()
          : fieldDraft
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean);
      const updated = await client.updateKnowledgeCardField(card.id, field, value);
      onUpdated(updated);
      setEditingField(null);
      showToast({ message: `Pinned your edit to ${field} (protected from AI refreshes).` });
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : "Could not save pinned edit.");
    } finally {
      setSavingField(false);
    }
  };

  const handleChangeReadingDepth = async (depth: ReadingDepth) => {
    const updated = await client.updateKnowledgeCardField(card.id, "readingDepth", depth);
    onUpdated(updated);
    showToast({ message: `Pinned Reading Depth as "${depth}".` });
  };

  const handleUnpin = async (field: PinnableCardField) => {
    const updated = await client.unpinKnowledgeCardField(card.id, field);
    onUpdated(updated);
    showToast({ message: `Unpinned ${field}.` });
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    setRegenLabel("Streaming Knowledge Card (preserving pinned edits)…");
    try {
      const nextKc = await client.streamRegenerateCard(card.id, (ev) => setRegenLabel(ev.label));
      onUpdated({ ...card, knowledgeCard: nextKc });
      showToast({ message: "Knowledge Card regenerated cleanly (pinned fields preserved)." });
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : "Couldn't regenerate Knowledge Card.");
    } finally {
      setRegenerating(false);
    }
  };

  const handleDelete = async () => {
    const deletedId = card.id;
    await client.deleteBookmark(deletedId);
    onDeleted(deletedId);
    onClose();
    showToast({
      message: `Deleted "${card.title}".`,
      undoLabel: "Undo",
      onUndo: async () => {
        const restored = await client.restoreBookmark(deletedId);
        onDeleted(deletedId, restored);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        data-testid="card-drawer-backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 transition-opacity"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-drawer-title"
        className="relative z-50 flex h-full w-full max-w-[580px] flex-col overflow-hidden rounded-l-lg border-l border-outline-variant bg-surface shadow-m3-3"
      >
        {/* Header */}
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
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xs text-surface-variant hover:bg-surface-container hover:text-surface-on"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h2 id="card-drawer-title" className="mt-2.5 text-lg font-semibold leading-snug text-surface-on">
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
                      <Layers className="h-3 w-3" />
                      <span>Share to Project-level</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      <span>Make Private</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  className="inline-flex h-7 items-center gap-1 rounded-xs px-2 text-xs font-medium text-error hover:bg-error-container"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {fieldError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-sm bg-error-container px-3 py-2 text-xs text-error-on-container"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{fieldError}</span>
            </div>
          )}

          {/* 1. User Insight */}
          <section aria-label="User Insight">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-surface-on">User Insight</h3>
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
                  <PenLine className="h-3 w-3" />
                  <span>{card.userInsight ? "Edit Insight" : "Add insight"}</span>
                </button>
              )}
            </div>

            <div className="rounded-r-sm border-l-[2.5px] border-saffron bg-primary-container/50 p-3.5">
              {editingInsight ? (
                <div className="space-y-2.5">
                  <textarea
                    aria-label="Edit User Insight"
                    rows={3}
                    value={insightDraft}
                    onChange={(e) => setInsightDraft(e.target.value)}
                    className="w-full rounded-xs border border-outline bg-surface-lowest p-2.5 text-sm text-surface-on focus:border-primary focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingInsight(false)}
                      className="rounded-xs px-2.5 py-1 text-xs font-medium text-surface-variant hover:bg-surface-container"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingInsight}
                      onClick={() => void handleSaveInsight()}
                      className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                    >
                      {savingInsight ? "Saving…" : "Save Insight"}
                    </button>
                  </div>
                </div>
              ) : card.userInsight.trim() ? (
                <p className="text-sm leading-relaxed text-surface-on">{card.userInsight}</p>
              ) : (
                <p className="text-xs italic text-surface-variant">No personal insight added yet.</p>
              )}
            </div>
          </section>

          {/* 2. Living AI Knowledge Card (Page Part + Personal Part) */}
          <section className="space-y-4 border-t border-outline-variant pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-surface-on">Living AI Knowledge Card</h3>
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
                  onClick={() => void handleRegenerate()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-primary-container px-3 text-xs font-semibold text-primary-on-container hover:opacity-95 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? "animate-spin" : ""}`} />
                  <span>{kc ? "Regenerate Unpinned" : "Generate Card"}</span>
                </button>
              )}
            </div>

            {regenerating && (
              <div
                role="status"
                aria-live="polite"
                className="space-y-2 rounded-sm border border-outline-variant bg-surface-low p-3.5"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-primary-on-container">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" />
                  <span>{regenLabel}</span>
                </div>
                <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
              </div>
            )}

            {regenError && (
              <div
                role="alert"
                className="rounded-sm bg-error-container px-3 py-2 text-xs text-error-on-container"
              >
                {regenError}
              </div>
            )}

            {!kc ? (
              <div className="flex items-center gap-2 rounded-sm border border-outline-variant bg-surface-high/50 p-4 text-xs text-surface-variant">
                <PauseCircle className="h-4 w-4 shrink-0" />
                <span>AI Processing was paused when this bookmark was saved.</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Page Part */}
                <div className="space-y-3.5 rounded-md border border-outline-variant bg-surface-lowest p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-surface-on">Page Part</h4>
                      <p className="text-[11px] text-surface-variant">
                        Cached per URL content hash · Reused across the hive
                      </p>
                    </div>
                    <span className="rounded-xs bg-surface-container px-2 py-0.5 font-mono text-[10px] text-surface-variant">
                      {kc.pagePart.contentHash}
                    </span>
                  </div>

                  {/* AI Summary */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">AI Summary</span>
                        {isPinned("aiSummary") && <PinnedBadge />}
                      </div>
                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("aiSummary") && (
                            <button
                              type="button"
                              onClick={() => void handleUnpin("aiSummary")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] text-surface-variant hover:bg-surface-container"
                            >
                              <PinOff className="h-3 w-3" /> Unpin
                            </button>
                          )}
                          {editingField !== "aiSummary" && (
                            <button
                              type="button"
                              onClick={() => beginFieldEdit("aiSummary")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary-container/50"
                            >
                              <PenLine className="h-3 w-3" /> Edit
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "aiSummary" ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          className="w-full rounded-xs border border-outline bg-surface p-2 text-xs text-surface-on"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="text-xs text-surface-variant px-2"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSavePinnedField("aiSummary")}
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                          >
                            Save &amp; Pin
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed text-surface-on">
                        {kc.pagePart.aiSummary}
                      </p>
                    )}
                  </div>

                  {/* Key Claims */}
                  <div className="space-y-1.5 pt-2 border-t border-outline-variant/60">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-surface-on">Key Claims</span>
                        {isPinned("keyClaims") && <PinnedBadge />}
                      </div>
                      {card.canEdit && (
                        <div className="flex items-center gap-1.5">
                          {isPinned("keyClaims") && (
                            <button
                              type="button"
                              onClick={() => void handleUnpin("keyClaims")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] text-surface-variant"
                            >
                              <PinOff className="h-3 w-3" /> Unpin
                            </button>
                          )}
                          {editingField !== "keyClaims" && (
                            <button
                              type="button"
                              onClick={() => beginFieldEdit("keyClaims")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary"
                            >
                              <PenLine className="h-3 w-3" /> Edit
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "keyClaims" ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          className="w-full rounded-xs border border-outline bg-surface p-2 text-xs text-surface-on"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="text-xs text-surface-variant px-2"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSavePinnedField("keyClaims")}
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                          >
                            Save &amp; Pin
                          </button>
                        </div>
                      </div>
                    ) : (
                      <ul className="list-disc pl-4 space-y-1 text-xs text-surface-on">
                        {kc.pagePart.keyClaims.map((claim, i) => (
                          <li key={i}>{claim}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Personal Part */}
                <div className="space-y-3.5 rounded-md border border-outline-variant bg-surface-lowest p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-surface-on">Personal Part</h4>
                      <p className="text-[11px] text-surface-variant">
                        Updated selectively via Selective Synergy (respecting Pinned edits)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ReadingDepthBadge depth={kc.personalPart.readingDepth} />
                      {card.canEdit && (
                        <select
                          aria-label="Pin reading depth"
                          value={kc.personalPart.readingDepth}
                          onChange={(e) =>
                            void handleChangeReadingDepth(e.target.value as ReadingDepth)
                          }
                          className="rounded-xs border border-outline-variant bg-surface-low px-1.5 py-0.5 text-[11px] text-surface-on"
                        >
                          <option value="skimmed">Skimmed</option>
                          <option value="moderate">Moderate</option>
                          <option value="deep">Deep</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Personal Takeaways */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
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
                              onClick={() => void handleUnpin("personalTakeaways")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] text-surface-variant"
                            >
                              <PinOff className="h-3 w-3" /> Unpin
                            </button>
                          )}
                          {editingField !== "personalTakeaways" && (
                            <button
                              type="button"
                              onClick={() => beginFieldEdit("personalTakeaways")}
                              className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary"
                            >
                              <PenLine className="h-3 w-3" /> Edit
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {editingField === "personalTakeaways" ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          className="w-full rounded-xs border border-outline bg-surface p-2 text-xs text-surface-on"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingField(null)}
                            className="text-xs text-surface-variant px-2"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSavePinnedField("personalTakeaways")}
                            className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                          >
                            Save &amp; Pin
                          </button>
                        </div>
                      </div>
                    ) : (
                      <ul className="list-disc pl-4 space-y-1 text-xs text-surface-on">
                        {kc.personalPart.personalTakeaways.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Hive Connections */}
                  {kc.personalPart.connections.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-outline-variant/60">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-surface-on">
                            Hive Connections
                          </span>
                          {isPinned("connections") && <PinnedBadge />}
                        </div>
                        {card.canEdit && editingField !== "connections" && (
                          <button
                            type="button"
                            onClick={() => beginFieldEdit("connections")}
                            className="inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] font-medium text-primary"
                          >
                            <PenLine className="h-3 w-3" /> Edit
                          </button>
                        )}
                      </div>
                      {editingField === "connections" ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={fieldDraft}
                            onChange={(e) => setFieldDraft(e.target.value)}
                            className="w-full rounded-xs border border-outline bg-surface p-2 text-xs text-surface-on"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingField(null)}
                              className="text-xs text-surface-variant px-2"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSavePinnedField("connections")}
                              className="rounded-xs bg-primary px-3 py-1 text-xs font-semibold text-primary-on"
                            >
                              Save &amp; Pin
                            </button>
                          </div>
                        </div>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1 text-xs text-tertiary">
                          {kc.personalPart.connections.map((conn, i) => (
                            <li key={i}>{conn}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 3. Foraging Trail & Local Wisdom (±5 + Click-Links) */}
          <section
            ref={trailSectionRef}
            className="space-y-3 rounded-md border border-outline-variant bg-surface-low p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-surface-on inline-flex items-center gap-1.5">
                <Route className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Foraging Trail &amp; Local Wisdom (±5 + Click-Links)</span>
              </h3>
            </div>

            {trailLoading ? (
              <div className="space-y-2">
                <div className="queinb-shimmer h-12 rounded-sm" />
                <div className="queinb-shimmer h-12 rounded-sm" />
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-surface-variant">{shortTrailHeadline}</p>

                {hasMoreBefore && (
                  <button
                    type="button"
                    onClick={() =>
                      void loadContext(card.id, beforeOffset + 5, afterOffset, "before")
                    }
                    className="text-xs font-medium text-tertiary hover:underline"
                  >
                    Load earlier foraging stops…
                  </button>
                )}

                <ul className="space-y-2.5">
                  {beforeEvents.map((ev) => (
                    <TrailEventItem key={ev.id} event={ev} relationLabel="Before bookmark" />
                  ))}
                  {clickLinkedEvents.map((ev) => (
                    <TrailEventItem
                      key={ev.id}
                      event={ev}
                      relationLabel="Click-linked"
                      isClickLinked
                    />
                  ))}
                  {afterEvents.map((ev) => (
                    <TrailEventItem key={ev.id} event={ev} relationLabel="After bookmark" />
                  ))}
                </ul>

                {beforeEvents.length === 0 &&
                  afterEvents.length === 0 &&
                  clickLinkedEvents.length === 0 && (
                    <p className="text-xs italic text-surface-variant">
                      No surrounding foraging events captured for this card.
                    </p>
                  )}

                {hasMoreAfter && (
                  <button
                    type="button"
                    onClick={() =>
                      void loadContext(card.id, beforeOffset, afterOffset + 5, "after")
                    }
                    className="text-xs font-medium text-tertiary hover:underline"
                  >
                    Load later foraging stops…
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
