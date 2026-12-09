'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  ExternalLink,
  Highlighter,
  Layers,
  Lock,
  RefreshCw,
  RotateCcw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BookmarkCard,
  BookmarkVisibility,
  BrowsingEvent,
  ContextWindow,
  QueinbApiClient,
  Task,
} from '@queinb/contracts';
import {
  extractDomain,
  formatDwellMs,
  formatRelativeDate,
  formatTimeShort,
  useQueinbClient,
} from '@/lib/client/api-client';
import { BookmarkVisibilityBadge } from './Badges';

export interface CardDetailDrawerProps {
  card: BookmarkCard | null;
  tasks: Task[];
  readOnly?: boolean;
  focusInsightOnOpen?: boolean;
  client?: QueinbApiClient;
  onClose: () => void;
  onCardUpdated: (updated: BookmarkCard) => void;
  onDeleteCard?: (card: BookmarkCard) => void;
}

export function CardDetailDrawer({
  card,
  tasks,
  readOnly = false,
  focusInsightOnOpen = false,
  client: clientProp,
  onClose,
  onCardUpdated,
  onDeleteCard,
}: CardDetailDrawerProps) {
  const client = useQueinbClient(clientProp);
  const insightRef = useRef<HTMLTextAreaElement | null>(null);

  // Editable fields (creator-only)
  const [userInsight, setUserInsight] = useState('');
  const [previousSavedInsight, setPreviousSavedInsight] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<BookmarkVisibility>('private');
  const [taskId, setTaskId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Extended ±5 Context Window state
  const [beforeEvents, setBeforeEvents] = useState<BrowsingEvent[]>([]);
  const [afterEvents, setAfterEvents] = useState<BrowsingEvent[]>([]);
  const [hasMoreBefore, setHasMoreBefore] = useState(false);
  const [hasMoreAfter, setHasMoreAfter] = useState(false);
  const [beforeCursor, setBeforeCursor] = useState<string | null>(null);
  const [afterCursor, setAfterCursor] = useState<string | null>(null);
  const [loadingContext, setLoadingContext] = useState(false);
  const [contextError, setContextError] = useState<string | null>(null);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [earlierError, setEarlierError] = useState<string | null>(null);
  const [loadingLater, setLoadingLater] = useState(false);
  const [laterError, setLaterError] = useState<string | null>(null);

  const canModify = Boolean(card?.canEdit && !readOnly);

  // Sync form state when card changes
  useEffect(() => {
    if (!card) return;
    setUserInsight(card.userInsight);
    setPreviousSavedInsight(null);
    setVisibility(card.visibility);
    setTaskId(card.taskId ?? '');
    setSaveError(null);
    setSaveSuccess(false);
  }, [card?.id]);

  // Focus insight editor if opened via Edit / Add insight
  useEffect(() => {
    if (card && focusInsightOnOpen && canModify) {
      const id = window.setTimeout(() => insightRef.current?.focus(), 50);
      return () => window.clearTimeout(id);
    }
  }, [card?.id, focusInsightOnOpen, canModify]);

  // Escape key closes drawer
  useEffect(() => {
    if (!card) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  // Fetch initial ±5 context window
  useEffect(() => {
    if (!card) return;
    let active = true;
    setLoadingContext(true);
    setContextError(null);
    setEarlierError(null);
    setLaterError(null);

    client
      .getBookmarkContext(card.id, { limit: 5 })
      .then((ctx: ContextWindow) => {
        if (!active) return;
        setBeforeEvents(ctx.beforeEvents);
        setAfterEvents(ctx.afterEvents);
        setHasMoreBefore(ctx.hasMoreBefore);
        setHasMoreAfter(ctx.hasMoreAfter);
        setBeforeCursor(ctx.beforeCursor ?? ctx.beforeEvents[0]?.id ?? null);
        setAfterCursor(
          ctx.afterCursor ?? ctx.afterEvents[ctx.afterEvents.length - 1]?.id ?? null
        );
      })
      .catch((err) => {
        if (!active) return;
        setContextError(
          err instanceof Error ? err.message : 'Failed to load ±5 context window'
        );
      })
      .finally(() => {
        if (active) setLoadingContext(false);
      });

    return () => {
      active = false;
    };
  }, [card?.id, client]);

  if (!card) return null;

  const isDirty =
    userInsight !== card.userInsight ||
    visibility !== card.visibility ||
    (taskId || null) !== (card.taskId ?? null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!card || !canModify) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    const prevInsight = card.userInsight;

    try {
      const updated = await client.updateBookmark(card.id, {
        userInsight,
        visibility,
        taskId: taskId || null,
      });
      if (prevInsight !== userInsight) {
        setPreviousSavedInsight(prevInsight);
      }
      onCardUpdated(updated);
      setSaveSuccess(true);
      window.setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save changes. Please retry.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUndoInsight() {
    if (!card || !canModify || previousSavedInsight === null) return;
    const revertTo = previousSavedInsight;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await client.updateBookmark(card.id, {
        userInsight: revertTo,
      });
      setUserInsight(revertTo);
      setPreviousSavedInsight(null);
      onCardUpdated(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Undo failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleLoadEarlier() {
    if (!card || !beforeCursor || loadingEarlier) return;
    setLoadingEarlier(true);
    setEarlierError(null);
    try {
      const ctx = await client.getBookmarkContext(card.id, {
        beforeCursor,
        limit: 5,
      });
      setBeforeEvents((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const fresh = ctx.beforeEvents.filter((e) => !existingIds.has(e.id));
        return [...fresh, ...prev];
      });
      setHasMoreBefore(ctx.hasMoreBefore);
      setBeforeCursor(ctx.beforeCursor ?? ctx.beforeEvents[0]?.id ?? null);
    } catch (err) {
      setEarlierError(
        err instanceof Error ? err.message : 'Failed to load earlier events'
      );
    } finally {
      setLoadingEarlier(false);
    }
  }

  async function handleLoadLater() {
    if (!card || !afterCursor || loadingLater) return;
    setLoadingLater(true);
    setLaterError(null);
    try {
      const ctx = await client.getBookmarkContext(card.id, {
        afterCursor,
        limit: 5,
      });
      setAfterEvents((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const fresh = ctx.afterEvents.filter((e) => !existingIds.has(e.id));
        return [...prev, ...fresh];
      });
      setHasMoreAfter(ctx.hasMoreAfter);
      setAfterCursor(
        ctx.afterCursor ?? ctx.afterEvents[ctx.afterEvents.length - 1]?.id ?? null
      );
    } catch (err) {
      setLaterError(
        err instanceof Error ? err.message : 'Failed to load later events'
      );
    } finally {
      setLoadingLater(false);
    }
  }

  const assignedTask = tasks.find((t) => t.id === card.taskId);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Bookmark details: ${card.title}`}
    >
      {/* M3 Scrim */}
      <div
        className="fixed inset-0 bg-[#17191E]/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* M3 Side Sheet */}
      <aside className="relative z-10 flex h-full w-full max-w-[540px] flex-col rounded-l-[16px] border-l border-md-outline-variant bg-md-surface shadow-[0_12px_32px_rgba(23,25,30,0.12)]">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-md-outline-variant px-6 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold leading-[24px] text-md-on-surface break-words">
              {card.title}
            </h2>
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-md-primary hover:underline break-all"
            >
              <span>{extractDomain(card.url)}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-md-on-surface-variant">
              <span>Saved by {card.creatorName ?? card.creatorEmail ?? 'Member'}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={card.createdAt}>{formatRelativeDate(card.createdAt)}</time>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close card detail drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-md-on-surface-variant transition-colors hover:bg-md-surface-container hover:text-md-on-surface"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* User Insight + Tags + Visibility Section */}
          {canModify ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="drawer-user-insight"
                    className="text-[12px] font-semibold uppercase tracking-wide text-md-tertiary"
                  >
                    User Insight
                  </label>
                  {previousSavedInsight !== null && (
                    <button
                      type="button"
                      onClick={() => void handleUndoInsight()}
                      className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-medium text-md-primary hover:bg-md-primary-container"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Undo insight change</span>
                    </button>
                  )}
                </div>
                <textarea
                  ref={insightRef}
                  id="drawer-user-insight"
                  rows={4}
                  value={userInsight}
                  onChange={(e) => setUserInsight(e.target.value)}
                  placeholder="Why did this page matter? Capture your key takeaway, benchmark, or next question..."
                  className="w-full rounded-[8px] border border-md-outline-variant border-l-[2.5px] border-l-accent-saffron bg-md-tertiary-container/40 px-3 py-2.5 text-[14px] leading-[21px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary focus:bg-md-surface-lowest"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Task Selector */}
                <div>
                  <label
                    htmlFor="drawer-task-select"
                    className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
                  >
                    Task (Optional)
                  </label>
                  <select
                    id="drawer-task-select"
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    className="h-9 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-2.5 text-[13px] text-md-on-surface focus:border-md-primary"
                  >
                    <option value="">No Task</option>
                    {tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Visibility Toggle */}
                <div>
                  <span className="mb-1 block text-[12px] font-medium text-md-on-surface-variant">
                    Entry Visibility
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-[8px] border border-md-outline-variant bg-md-surface-low p-1">
                    <button
                      type="button"
                      onClick={() => setVisibility('private')}
                      aria-pressed={visibility === 'private'}
                      className={`inline-flex items-center justify-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium transition-colors ${
                        visibility === 'private'
                          ? 'bg-md-surface-lowest text-md-on-surface shadow-sm'
                          : 'text-md-on-surface-variant hover:text-md-on-surface'
                      }`}
                    >
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Private</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('project_level')}
                      aria-pressed={visibility === 'project_level'}
                      className={`inline-flex items-center justify-center gap-1 rounded-[6px] px-2 py-1 text-[12px] font-medium transition-colors ${
                        visibility === 'project_level'
                          ? 'bg-md-primary-container text-md-on-primary-container shadow-sm'
                          : 'text-md-on-surface-variant hover:text-md-on-surface'
                      }`}
                    >
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      <span>Project-level</span>
                    </button>
                  </div>
                </div>
              </div>

              {saveError && (
                <div
                  role="alert"
                  className="rounded-[8px] bg-md-error-container px-3 py-2 text-[12px] text-md-on-error-container"
                >
                  {saveError}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving || !isDirty}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-4 text-[13px] font-medium text-md-on-primary transition-opacity hover:opacity-95 disabled:opacity-40"
                  >
                    <span>{saving ? 'Saving…' : 'Save Changes'}</span>
                  </button>
                  {saveSuccess && (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-md-secondary">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Saved</span>
                    </span>
                  )}
                </div>

                {onDeleteCard && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCard(card);
                      onClose();
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium text-md-error transition-colors hover:bg-md-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <BookmarkVisibilityBadge visibility={card.visibility} />
                {assignedTask && (
                  <span className="inline-flex items-center gap-1 rounded-[8px] border border-md-outline-variant bg-md-surface-low px-2.5 py-1 text-[12px] font-medium text-md-on-surface-variant">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    <span>{assignedTask.name}</span>
                  </span>
                )}
              </div>
              <div className="rounded-[8px] border-l-[2.5px] border-l-accent-saffron bg-md-tertiary-container/60 px-3.5 py-3">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-md-tertiary">
                  User Insight
                </p>
                <p className="whitespace-pre-wrap text-[14px] leading-[21px] text-md-on-surface">
                  {card.userInsight.trim() || 'No insight added.'}
                </p>
              </div>
            </div>
          )}

          {/* ±5 Browsing Context Window Timeline */}
          <section
            aria-label="Surrounding ±5 browsing trail"
            className="rounded-[12px] border border-md-outline-variant bg-md-surface-low p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold text-md-on-surface">
                  Surrounding Browsing Trail (±5)
                </h3>
                <p className="text-[12px] text-md-on-surface-variant">
                  Pages visited immediately before and after this bookmark
                </p>
              </div>
            </div>

            {loadingContext && (
              <div className="space-y-2.5" aria-label="Loading context events">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-[8px] bg-md-surface-container"
                  />
                ))}
              </div>
            )}

            {contextError && !loadingContext && (
              <div className="flex items-center justify-between gap-2 rounded-[8px] bg-md-error-container px-3 py-2.5 text-[12px] text-md-on-error-container">
                <span>{contextError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setLoadingContext(true);
                    setContextError(null);
                    client
                      .getBookmarkContext(card.id, { limit: 5 })
                      .then((ctx) => {
                        setBeforeEvents(ctx.beforeEvents);
                        setAfterEvents(ctx.afterEvents);
                        setHasMoreBefore(ctx.hasMoreBefore);
                        setHasMoreAfter(ctx.hasMoreAfter);
                        setBeforeCursor(ctx.beforeCursor ?? ctx.beforeEvents[0]?.id ?? null);
                        setAfterCursor(
                          ctx.afterCursor ??
                            ctx.afterEvents[ctx.afterEvents.length - 1]?.id ??
                            null
                        );
                      })
                      .catch((err) =>
                        setContextError(
                          err instanceof Error ? err.message : 'Retry failed'
                        )
                      )
                      .finally(() => setLoadingContext(false));
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-md-surface-lowest px-2.5 py-1 text-[11px] font-semibold text-md-error"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {!loadingContext && !contextError && (
              <div className="space-y-3">
                {/* Browse Earlier Control */}
                <div className="flex items-center justify-between gap-2">
                  {hasMoreBefore ? (
                    <button
                      type="button"
                      onClick={() => void handleLoadEarlier()}
                      disabled={loadingEarlier}
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-md-outline bg-md-surface-lowest px-3 py-1.5 text-[12px] font-medium text-md-on-surface transition-colors hover:bg-md-surface-container disabled:opacity-50"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{loadingEarlier ? 'Loading earlier…' : 'Browse earlier'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] italic text-md-on-surface-variant">
                      Start of captured session
                    </span>
                  )}
                </div>

                {earlierError && (
                  <div className="flex items-center justify-between gap-2 rounded-[8px] bg-md-error-container px-3 py-2 text-[12px] text-md-on-error-container">
                    <span>{earlierError}</span>
                    <button
                      type="button"
                      onClick={() => void handleLoadEarlier()}
                      className="font-semibold underline"
                    >
                      Retry loading older events
                    </button>
                  </div>
                )}

                {/* Vertical Timeline */}
                <ol className="relative space-y-3 border-l-2 border-md-outline-variant pl-4">
                  {beforeEvents.map((evt) => (
                    <TimelineEventItem key={evt.id} event={evt} phase="before" />
                  ))}

                  {/* Anchor Bookmark */}
                  <li className="relative rounded-[8px] border border-md-primary/30 bg-md-primary-container px-3 py-2.5">
                    <span
                      className="absolute -left-[23px] top-3 h-3 w-3 rounded-full bg-md-primary ring-2 ring-md-surface-low"
                      aria-hidden="true"
                    />
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-md-on-primary-container">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Bookmarked Page</span>
                    </div>
                    <p className="mt-0.5 text-[13px] font-semibold text-md-on-primary-container">
                      {card.title}
                    </p>
                    <p className="font-mono text-[11px] text-md-on-primary-container/80">
                      {extractDomain(card.url)}
                    </p>
                  </li>

                  {afterEvents.map((evt) => (
                    <TimelineEventItem key={evt.id} event={evt} phase="after" />
                  ))}
                </ol>

                {laterError && (
                  <div className="flex items-center justify-between gap-2 rounded-[8px] bg-md-error-container px-3 py-2 text-[12px] text-md-on-error-container">
                    <span>{laterError}</span>
                    <button
                      type="button"
                      onClick={() => void handleLoadLater()}
                      className="font-semibold underline"
                    >
                      Retry loading newer events
                    </button>
                  </div>
                )}

                {/* Browse Later Control */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {hasMoreAfter ? (
                    <button
                      type="button"
                      onClick={() => void handleLoadLater()}
                      disabled={loadingLater}
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-md-outline bg-md-surface-lowest px-3 py-1.5 text-[12px] font-medium text-md-on-surface transition-colors hover:bg-md-surface-container disabled:opacity-50"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{loadingLater ? 'Loading later…' : 'Browse later'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] italic text-md-on-surface-variant">
                      End of captured session
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

function TimelineEventItem({
  event,
  phase,
}: {
  event: BrowsingEvent;
  phase: 'before' | 'after';
}) {
  return (
    <li className="relative rounded-[8px] border border-md-outline-variant bg-md-surface-lowest p-3">
      <span
        className={`absolute -left-[22px] top-3.5 h-2.5 w-2.5 rounded-full ring-2 ring-md-surface-low ${
          phase === 'before' ? 'bg-md-outline' : 'bg-md-secondary'
        }`}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-2">
        <a
          href={event.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[13px] font-medium leading-[18px] text-md-on-surface hover:text-md-primary"
        >
          {event.title || event.domain}
        </a>
        <span className="shrink-0 font-mono text-[11px] text-md-on-surface-variant">
          {formatDwellMs(event.dwellMs)}
        </span>
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-md-on-surface-variant">
        <span>{event.domain}</span>
        <span aria-hidden="true">·</span>
        <span>
          {formatTimeShort(event.startedAt)}–{formatTimeShort(event.endedAt)}
        </span>
      </div>
      {event.highlights.length > 0 && (
        <div className="mt-2 space-y-1">
          {event.highlights.map((hl, idx) => (
            <p
              key={idx}
              className="flex items-start gap-1.5 rounded-[6px] bg-md-tertiary-container/70 px-2 py-1 text-[12px] text-md-on-tertiary-container"
            >
              <Highlighter className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span>&ldquo;{hl}&rdquo;</span>
            </p>
          ))}
        </div>
      )}
      {event.pageExcerpt && (
        <p className="mt-1.5 line-clamp-2 text-[12px] leading-[18px] text-md-on-surface-variant">
          {event.pageExcerpt}
        </p>
      )}
    </li>
  );
}
