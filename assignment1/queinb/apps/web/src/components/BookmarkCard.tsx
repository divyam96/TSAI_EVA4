'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Highlighter,
  Maximize2,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  BookmarkCard as BookmarkCardModel,
  ContextWindow,
  QueinbApiClient,
} from '@queinb/contracts';
import {
  extractDomain,
  formatDwellMs,
  formatRelativeDate,
  formatTimeShort,
  getInitials,
  useQueinbClient,
} from '@/lib/client/api-client';
import { BookmarkVisibilityBadge } from './Badges';

export interface BookmarkCardProps {
  card: BookmarkCardModel;
  taskName?: string | null;
  projectName?: string | null;
  readOnly?: boolean;
  client?: QueinbApiClient;
  onOpenDetail: (card: BookmarkCardModel, focusInsight?: boolean) => void;
  onDelete?: (card: BookmarkCardModel) => void;
}

export function BookmarkCard({
  card,
  taskName,
  projectName,
  readOnly = false,
  client: clientProp,
  onOpenDetail,
  onDelete,
}: BookmarkCardProps) {
  const client = useQueinbClient(clientProp);
  const [expanded, setExpanded] = useState(false);
  const [context, setContext] = useState<ContextWindow | null>(null);
  const [loadingTrail, setLoadingTrail] = useState(false);
  const [trailError, setTrailError] = useState<string | null>(null);

  const canModify = card.canEdit && !readOnly;
  const domain = extractDomain(card.url);
  const hasInsight = card.userInsight.trim().length > 0;

  async function loadTrail() {
    setLoadingTrail(true);
    setTrailError(null);
    try {
      const ctx = await client.getBookmarkContext(card.id, { limit: 5 });
      setContext(ctx);
    } catch (err) {
      setTrailError(
        err instanceof Error ? err.message : 'Unable to load ±5 browsing trail'
      );
    } finally {
      setLoadingTrail(false);
    }
  }

  function handleToggleTrail() {
    const next = !expanded;
    setExpanded(next);
    if (next && !context && !loadingTrail) {
      void loadTrail();
    }
  }

  return (
    <article
      aria-label={`Bookmark card: ${card.title}`}
      className="group flex flex-col justify-between rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-4 transition-all duration-150 hover:border-[#E6C97A] hover:shadow-[0_2px_10px_rgba(166,105,0,0.07)]"
    >
      <div>
        {/* Card Header: Title, Domain Link, Creator Actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-start gap-1.5 text-[16px] font-semibold leading-[24px] text-md-on-surface transition-colors hover:text-md-primary"
            >
              <span className="line-clamp-2 break-words">{card.title}</span>
              <ExternalLink
                className="mt-1 h-3.5 w-3.5 shrink-0 text-md-on-surface-variant"
                aria-hidden="true"
              />
            </a>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-medium leading-[14px] text-md-on-surface-variant">
              <span className="truncate max-w-[200px]">{domain}</span>
              {projectName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[160px] font-sans">{projectName}</span>
                </>
              )}
            </div>
          </div>

          {canModify && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onOpenDetail(card, true)}
                aria-label={`Edit ${card.title}`}
                title="Edit bookmark"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant transition-colors hover:bg-md-surface-container hover:text-md-on-surface"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(card)}
                  aria-label={`Delete ${card.title}`}
                  title="Delete bookmark"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant transition-colors hover:bg-md-error-container hover:text-md-error"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Metadata & Badges Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-md-surface-high text-[10px] font-semibold text-md-on-surface-variant"
              aria-hidden="true"
            >
              {getInitials(card.creatorName, card.creatorEmail)}
            </span>
            <span className="truncate text-[12px] text-md-on-surface-variant">
              {card.creatorName ?? card.creatorEmail ?? 'Member'}
            </span>
            <span className="text-[11px] text-md-on-surface-variant" aria-hidden="true">
              ·
            </span>
            <time
              dateTime={card.createdAt}
              className="shrink-0 font-mono text-[11px] text-md-on-surface-variant"
            >
              {formatRelativeDate(card.createdAt)}
            </time>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {taskName && (
              <span className="inline-flex items-center gap-1 rounded-[8px] border border-md-outline-variant bg-md-surface-low px-2 py-0.5 text-[11px] font-medium leading-[14px] text-md-on-surface-variant">
                <Tag className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                <span>{taskName}</span>
              </span>
            )}
            <BookmarkVisibilityBadge visibility={card.visibility} compact />
          </div>
        </div>

        {/* Primary Body: Creator's User Insight (V1 — No AI Summary) */}
        <div className="mt-3">
          {hasInsight ? (
            <div
              data-testid="user-insight-block"
              className="rounded-[8px] border-l-[2.5px] border-l-accent-saffron bg-md-primary-container/55 px-3 py-2.5"
            >
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-md-primary">
                User Insight
              </p>
              <p className="whitespace-pre-wrap text-[14px] leading-[21px] text-md-on-surface">
                {card.userInsight}
              </p>
            </div>
          ) : canModify ? (
            <button
              type="button"
              onClick={() => onOpenDetail(card, true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-md-outline-variant bg-md-surface-low px-3 py-2.5 text-[12px] font-medium text-md-on-surface-variant transition-colors hover:border-md-primary hover:bg-md-primary-container/40 hover:text-md-primary"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add insight</span>
            </button>
          ) : (
            <div className="rounded-[8px] bg-md-surface-low px-3 py-2 text-[12px] italic text-md-on-surface-variant">
              No insight added
            </div>
          )}
        </div>
      </div>

      {/* Bottom Strip: Collapsed/Expanded ±5 Browsing Trail */}
      <div className="mt-4 rounded-[8px] bg-md-surface-low border border-md-outline-variant/70">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            onClick={handleToggleTrail}
            aria-expanded={expanded}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[12px] font-medium text-md-on-surface-variant transition-colors hover:text-md-on-surface"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-md-primary" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-md-primary" aria-hidden="true" />
            )}
            <span className="truncate">{card.shortTrailSummary}</span>
            <span className="shrink-0 text-[11px] font-semibold text-md-primary">
              {expanded ? 'Hide trail' : 'Expand trail'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(card, false)}
            aria-label={`Open full details for ${card.title}`}
            title="Open full ±5 context drawer"
            className="inline-flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium text-md-on-surface-variant transition-colors hover:bg-md-surface-container hover:text-md-on-surface"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            <span>Details</span>
          </button>
        </div>

        {/* Inline Expanded ±5 Context Timeline */}
        {expanded && (
          <div className="border-t border-md-outline-variant px-3 py-2.5">
            {loadingTrail && (
              <div className="space-y-2" aria-label="Loading browsing trail">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-6 animate-pulse rounded-[6px] bg-md-surface-container"
                  />
                ))}
              </div>
            )}

            {trailError && !loadingTrail && (
              <div className="flex items-center justify-between gap-2 rounded-[8px] bg-md-error-container px-2.5 py-2 text-[12px] text-md-on-error-container">
                <span>{trailError}</span>
                <button
                  type="button"
                  onClick={() => void loadTrail()}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-md-surface-lowest px-2 py-1 text-[11px] font-semibold text-md-error"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {context && !loadingTrail && (
              <div className="space-y-2">
                {context.beforeEvents.length === 0 && context.afterEvents.length === 0 ? (
                  <p className="text-[12px] text-md-on-surface-variant">
                    Start/end of captured session — no surrounding events recorded.
                  </p>
                ) : (
                  <ol className="relative space-y-2 border-l border-md-outline-variant pl-3">
                    {context.beforeEvents.map((evt) => (
                      <li key={evt.id} className="relative text-[12px]">
                        <span
                          className="absolute -left-[16.5px] top-1.5 h-2 w-2 rounded-full bg-md-outline"
                          aria-hidden="true"
                        />
                        <div className="flex items-baseline justify-between gap-2">
                          <a
                            href={evt.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate font-medium text-md-on-surface hover:text-md-primary"
                          >
                            {evt.title || evt.domain}
                          </a>
                          <span className="shrink-0 font-mono text-[10px] text-md-on-surface-variant">
                            {formatTimeShort(evt.startedAt)} · {formatDwellMs(evt.dwellMs)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-md-on-surface-variant">
                          <span>{evt.domain}</span>
                          {evt.highlights.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-md-tertiary">
                              <Highlighter className="h-2.5 w-2.5" aria-hidden="true" />
                              {evt.highlights.length} highlight
                            </span>
                          )}
                        </div>
                      </li>
                    ))}

                    {/* Anchor Bookmark Marker */}
                    <li className="relative rounded-[6px] bg-md-primary-container/60 px-2 py-1 text-[11px] font-semibold text-md-on-primary-container">
                      <span
                        className="absolute -left-[17px] top-2 h-2.5 w-2.5 rounded-full bg-md-primary ring-2 ring-md-surface-low"
                        aria-hidden="true"
                      />
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Bookmarked: {card.title}
                      </span>
                    </li>

                    {context.afterEvents.map((evt) => (
                      <li key={evt.id} className="relative text-[12px]">
                        <span
                          className="absolute -left-[16.5px] top-1.5 h-2 w-2 rounded-full bg-md-secondary"
                          aria-hidden="true"
                        />
                        <div className="flex items-baseline justify-between gap-2">
                          <a
                            href={evt.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate font-medium text-md-on-surface hover:text-md-primary"
                          >
                            {evt.title || evt.domain}
                          </a>
                          <span className="shrink-0 font-mono text-[10px] text-md-on-surface-variant">
                            {formatTimeShort(evt.startedAt)} · {formatDwellMs(evt.dwellMs)}
                          </span>
                        </div>
                        <div className="font-mono text-[10px] text-md-on-surface-variant">
                          {evt.domain}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                {(context.hasMoreBefore || context.hasMoreAfter) && (
                  <button
                    type="button"
                    onClick={() => onOpenDetail(card, false)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-md-primary hover:underline"
                  >
                    <span>Browse earlier / later events in full drawer</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
