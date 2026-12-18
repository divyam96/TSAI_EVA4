"use client";

import React from "react";
import {
  AlertCircle,
  ExternalLink,
  Layers,
  Lock,
  PauseCircle,
  PenLine,
  Route,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { BookmarkCardView } from "@queinb/contracts";
import {
  AiDraftedBadge,
  BookmarkVisibilityBadge,
  PinnedBadge,
  ReadingDepthBadge,
  ReadOnlyBadge,
  formatShortUpdated,
} from "./card-badges";

export interface BookmarkTileProps {
  card: BookmarkCardView;
  taskName?: string | null;
  streamingState?: { streaming: boolean; label: string };
  onSelectCard: (card: BookmarkCardView) => void;
  onExpandTrail?: (card: BookmarkCardView) => void;
  onDeleteCard?: (card: BookmarkCardView) => void;
  onToggleVisibility?: (card: BookmarkCardView) => void;
  onRegenerateCard?: (card: BookmarkCardView) => void;
}

export function BookmarkTile({
  card,
  taskName,
  streamingState,
  onSelectCard,
  onExpandTrail,
  onDeleteCard,
  onToggleVisibility,
  onRegenerateCard,
}: BookmarkTileProps) {
  const kc = card.knowledgeCard;
  const isStreaming = Boolean(streamingState?.streaming) || kc?.status === "streaming";
  const isError = !isStreaming && kc?.status === "error";
  const hasPinnedFields = Boolean(kc && kc.pinnedFields.length > 0);

  return (
    <article
      aria-label={`Bookmark card: ${card.title}`}
      className="flex flex-col justify-between overflow-hidden rounded-md border border-outline-variant bg-surface-lowest transition-all duration-150 hover:border-honey-hover hover:shadow-m3-1"
    >
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Header: Domain + External Link, Contributor, Ownership & Visibility Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <a
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-tertiary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="truncate max-w-[160px]">{card.domain}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>

            <span className="text-outline-variant" aria-hidden="true">
              ·
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs text-surface-variant">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-pill bg-surface-container text-[10px] font-semibold text-surface-on">
                {card.creatorInitials}
              </span>
              <span className="truncate max-w-[120px]">{card.creatorName}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <BookmarkVisibilityBadge visibility={card.visibility} />
            {!card.canEdit && <ReadOnlyBadge />}
          </div>
        </div>

        {/* Title & Optional Task Chip */}
        <div>
          <button
            type="button"
            onClick={() => onSelectCard(card)}
            className="text-left text-base font-semibold leading-6 text-surface-on transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {card.title}
          </button>

          {taskName && (
            <div className="mt-1.5">
              <span className="inline-flex items-center gap-1 rounded-xs bg-surface-container px-2 py-0.5 text-[11px] font-medium text-surface-variant">
                <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{taskName}</span>
              </span>
            </div>
          )}
        </div>

        {/* User Insight Block — Human Note with Saffron 2.5px Margin (Never Overwritten by AI) */}
        <div
          data-testid={`user-insight-${card.id}`}
          className="rounded-r-sm border-l-[2.5px] border-saffron bg-primary-container/50 px-3 py-2.5"
        >
          {card.userInsight.trim().length > 0 ? (
            <p className="text-sm leading-[21px] text-surface-on">{card.userInsight}</p>
          ) : card.canEdit ? (
            <button
              type="button"
              onClick={() => onSelectCard(card)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add insight</span>
            </button>
          ) : (
            <p className="text-xs italic text-surface-variant">
              No personal insight attached.
            </p>
          )}
        </div>

        {/* Living AI Knowledge Card Block */}
        <div className="flex-1 pt-0.5">
          {isStreaming ? (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="space-y-2 rounded-sm border border-outline-variant/70 bg-surface-low p-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-primary-on-container">
                <Sparkles
                  className="h-3.5 w-3.5 shrink-0 animate-pulse text-primary"
                  aria-hidden="true"
                />
                <span>
                  {streamingState?.label ||
                    "Streaming validated Living Knowledge Card…"}
                </span>
              </div>
              <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
              <div className="queinb-shimmer h-3.5 w-11/12 rounded-xs" />
              <div className="queinb-shimmer h-3.5 w-3/4 rounded-xs" />
            </div>
          ) : isError ? (
            <div className="space-y-2">
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-error-container px-3 py-2 text-xs text-error-on-container"
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{kc?.errorMessage || "Couldn't generate Knowledge Card"}</span>
                </span>
                {card.canEdit && onRegenerateCard && (
                  <button
                    type="button"
                    onClick={() => onRegenerateCard(card)}
                    className="rounded-xs bg-error px-2.5 py-1 text-[11px] font-semibold text-error-on hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
                  >
                    Couldn&apos;t generate — Retry
                  </button>
                )}
              </div>

              {kc?.pagePart?.aiSummary && (
                <p className="line-clamp-3 text-sm leading-[22px] text-surface-on">
                  {kc.pagePart.aiSummary}
                </p>
              )}
            </div>
          ) : kc === null ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-outline-variant bg-surface-high/50 px-3 py-2.5 text-xs text-surface-variant">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <PauseCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>AI paused when saved</span>
              </span>
              {card.canEdit && onRegenerateCard && (
                <button
                  type="button"
                  onClick={() => onRegenerateCard(card)}
                  className="inline-flex items-center gap-1 rounded-xs bg-primary-container px-2.5 py-1 text-[11px] font-semibold text-primary-on-container hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>Generate Card</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <AiDraftedBadge />
                <ReadingDepthBadge depth={kc.personalPart.readingDepth} />
                {hasPinnedFields && <PinnedBadge />}
              </div>

              <p className="line-clamp-4 text-sm leading-[22px] text-surface-on">
                {kc.pagePart.aiSummary}
              </p>

              {kc.personalPart.concepts.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {kc.personalPart.concepts.slice(0, 3).map((concept) => (
                    <span
                      key={concept.name}
                      className="inline-flex items-center gap-1 rounded-xs border border-outline-variant bg-surface-low px-2 py-0.5 text-[11px] text-surface-variant"
                    >
                      <span>{concept.name}</span>
                      <span className="font-mono text-[10px] text-primary">
                        {Math.round(concept.weight * 100)}%
                      </span>
                    </span>
                  ))}
                </div>
              )}

              <div className="font-mono text-[11px] text-surface-variant">
                Updated {formatShortUpdated(kc.lastUpdatedAt)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Collapsed 1-Line AI Trail Strip + Creator Quick Actions */}
      <div className="border-t border-outline-variant">
        <button
          type="button"
          onClick={() => (onExpandTrail ? onExpandTrail(card) : onSelectCard(card))}
          className="flex w-full items-center justify-between gap-2 bg-surface-container px-4 py-2 text-left text-xs text-surface-variant transition-colors hover:bg-surface-high hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <Route className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">
              {card.shortTrailSummary} — Expand trail
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-lowest px-4 py-2 text-xs">
          <button
            type="button"
            onClick={() => onSelectCard(card)}
            className="min-h-[32px] rounded-xs px-2 py-1 font-semibold text-primary transition-colors hover:bg-primary-container/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Open Detail
          </button>

          {card.canEdit && (
            <div className="flex items-center gap-1">
              {onToggleVisibility && (
                <button
                  type="button"
                  onClick={() => onToggleVisibility(card)}
                  aria-label={
                    card.visibility === "private"
                      ? "Switch visibility to Project-level"
                      : "Switch visibility to Private"
                  }
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-xs px-2 py-1 font-medium text-surface-variant transition-colors hover:bg-surface-container hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {card.visibility === "private" ? (
                    <>
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Make Project-level</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Make Private</span>
                    </>
                  )}
                </button>
              )}

              {onDeleteCard && (
                <button
                  type="button"
                  onClick={() => onDeleteCard(card)}
                  aria-label={`Delete bookmark ${card.title}`}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-xs px-2 py-1 font-medium text-error transition-colors hover:bg-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
