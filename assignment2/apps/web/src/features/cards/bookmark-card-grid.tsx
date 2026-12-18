"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { BookmarkCardView, BookmarkVisibility, Task } from "@queinb/contracts";
import { BookmarkTile } from "./bookmark-tile";

export interface BookmarkCardGridProps {
  cards: BookmarkCardView[];
  tasks: Task[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelectCard: (card: BookmarkCardView) => void;
  onExpandTrail?: (card: BookmarkCardView) => void;
  onDeleteCard?: (card: BookmarkCardView) => void;
  onToggleVisibility?: (card: BookmarkCardView) => void;
  onRegenerateCard?: (card: BookmarkCardView) => void;
  streamingCardState?: Record<string, { streaming: boolean; label: string }>;
  onOpenNewBookmark?: () => void;
  canContribute?: boolean;
}

type VisibilityFilter = "all" | BookmarkVisibility;

export function BookmarkCardGrid({
  cards,
  tasks,
  loading = false,
  error = null,
  onRetry,
  onSelectCard,
  onExpandTrail,
  onDeleteCard,
  onToggleVisibility,
  onRegenerateCard,
  streamingCardState,
  onOpenNewBookmark,
  canContribute = true,
}: BookmarkCardGridProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const taskNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of tasks) {
      map.set(task.id, task.name);
    }
    return map;
  }, [tasks]);

  const filteredCards = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (selectedTaskId !== "all" && card.taskId !== selectedTaskId) {
        return false;
      }
      if (visibilityFilter !== "all" && card.visibility !== visibilityFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }

      const haystacks: string[] = [
        card.title,
        card.domain,
        card.userInsight,
        card.creatorName,
        card.knowledgeCard?.pagePart.aiSummary ?? "",
        ...(card.knowledgeCard?.pagePart.keyClaims ?? []),
        ...(card.knowledgeCard?.personalPart.personalTakeaways ?? []),
        ...(card.knowledgeCard?.personalPart.concepts.map((c) => c.name) ?? []),
      ];

      return haystacks.some((text) => text.toLowerCase().includes(needle));
    });
  }, [cards, selectedTaskId, visibilityFilter, searchQuery]);

  const hasActiveFilters =
    selectedTaskId !== "all" ||
    visibilityFilter !== "all" ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedTaskId("all");
    setVisibilityFilter("all");
    setSearchQuery("");
  };

  return (
    <section aria-label="Bookmark Cards Workspace" className="space-y-5">
      {/* Filter Bar: Task Chips + Visibility Filter Pills + Instant Search */}
      <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-low p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Visibility Filter Pills */}
          <div
            role="group"
            aria-label="Filter by card visibility"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={visibilityFilter === "all"}
              onClick={() => setVisibilityFilter("all")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                visibilityFilter === "all"
                  ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                  : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
              }`}
            >
              {visibilityFilter === "all" && (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>All Visible</span>
            </button>

            <button
              type="button"
              aria-pressed={visibilityFilter === "project_level"}
              onClick={() => setVisibilityFilter("project_level")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                visibilityFilter === "project_level"
                  ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                  : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Project-level</span>
            </button>

            <button
              type="button"
              aria-pressed={visibilityFilter === "private"}
              onClick={() => setVisibilityFilter("private")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                visibilityFilter === "private"
                  ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                  : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
              }`}
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Private</span>
            </button>
          </div>

          {/* Instant Search Input */}
          <div className="relative w-full lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-surface-variant"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search bookmark cards"
              placeholder="Search insights, AI summaries, concepts…"
              className="h-8 w-full rounded-sm border border-outline-variant bg-surface-lowest pl-8 pr-8 text-xs text-surface-on placeholder:text-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xs p-0.5 text-surface-variant hover:text-surface-on"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Task Filter Chips */}
        <div
          role="group"
          aria-label="Filter by task"
          className="flex flex-wrap items-center gap-1.5 border-t border-outline-variant/70 pt-2.5"
        >
          <button
            type="button"
            aria-pressed={selectedTaskId === "all"}
            onClick={() => setSelectedTaskId("all")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              selectedTaskId === "all"
                ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
            }`}
          >
            {selectedTaskId === "all" && (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>All Tasks</span>
          </button>

          {tasks.map((task) => {
            const active = selectedTaskId === task.id;
            return (
              <button
                key={task.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedTaskId(task.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                    : "border-outline-variant bg-surface text-surface-variant hover:text-surface-on"
                }`}
              >
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{task.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error State Banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/30 bg-error-container p-4 text-sm text-error-on-container"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-sm bg-error px-3 py-1.5 text-xs font-semibold text-error-on transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Loading State: 3 Calm .queinb-shimmer Skeleton Cards */}
      {loading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading bookmark cards"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-lowest p-4"
            >
              <div className="flex items-center justify-between">
                <div className="queinb-shimmer h-4 w-28 rounded-xs" />
                <div className="queinb-shimmer h-5 w-20 rounded-pill" />
              </div>
              <div className="queinb-shimmer h-6 w-4/5 rounded-xs" />
              <div className="queinb-shimmer h-14 w-full rounded-sm" />
              <div className="space-y-2 pt-1">
                <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
                <div className="queinb-shimmer h-3.5 w-11/12 rounded-xs" />
                <div className="queinb-shimmer h-3.5 w-2/3 rounded-xs" />
              </div>
              <div className="queinb-shimmer mt-2 h-8 w-full rounded-xs" />
            </div>
          ))}
        </div>
      ) : cards.length === 0 ? (
        /* Empty Hive Onboarding State */
        <div className="mx-auto max-w-xl rounded-md border border-outline-variant bg-surface-low p-8 text-center">
          <div
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-primary-container text-2xl font-bold text-primary-on-container"
          >
            ⬡
          </div>
          <h2 className="mt-3 text-base font-semibold text-surface-on">
            This Hive Has No Honeycomb Cells Yet
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-surface-variant">
            Forage across the web with the QueinB Chrome Extension (
            <span className="font-mono text-xs">S1</span>) to capture highlights,
            on-device section attention, and{" "}
            <span className="font-mono text-xs">±5</span> trails in under 10
            seconds — or click <span className="font-semibold">+ Save Bookmark</span>{" "}
            right here to watch your first Living AI Knowledge Card stream in.
          </p>

          {canContribute && onOpenNewBookmark && (
            <div className="mt-5">
              <button
                type="button"
                onClick={onOpenNewBookmark}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-primary px-4 text-xs font-semibold text-primary-on shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>+ Save Bookmark</span>
              </button>
            </div>
          )}
        </div>
      ) : filteredCards.length === 0 ? (
        /* Filtered Empty State */
        <div className="rounded-md border border-outline-variant bg-surface-low p-6 text-center">
          <p className="text-sm font-medium text-surface-on">
            No bookmark cards match your active Task, Visibility, or search filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-sm border border-outline bg-surface px-3 text-xs font-semibold text-surface-on hover:bg-surface-container"
            >
              <span>Reset filters</span>
            </button>
          )}
        </div>
      ) : (
        /* Responsive 1 / 2 / 3 Column Grid of BookmarkTile Cards */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredCards.map((card) => (
            <BookmarkTile
              key={card.id}
              card={card}
              taskName={card.taskId ? taskNameById.get(card.taskId) ?? null : null}
              streamingState={streamingCardState?.[card.id]}
              onSelectCard={onSelectCard}
              onExpandTrail={onExpandTrail}
              onDeleteCard={onDeleteCard}
              onToggleVisibility={onToggleVisibility}
              onRegenerateCard={onRegenerateCard}
            />
          ))}
        </div>
      )}
    </section>
  );
}
