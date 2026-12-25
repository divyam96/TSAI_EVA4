"use client";

import React from "react";
import {
  ArrowUpRight,
  BookOpen,
  Eye,
  FastForward,
  Layers,
  Lock,
  Pin,
  Sparkles,
} from "lucide-react";
import { BookmarkVisibility, ReadingDepth } from "@queinb/contracts";

export function ReadingDepthBadge({ depth }: { depth: ReadingDepth }) {
  if (depth === "deep") {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-secondary-container px-2 py-0.5 text-[11px] font-medium text-secondary-on-container">
        <BookOpen className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Deep Read</span>
      </span>
    );
  }
  if (depth === "moderate") {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container px-2 py-0.5 text-[11px] font-medium text-primary-on-container">
        <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Moderate</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
      <FastForward className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Skimmed</span>
    </span>
  );
}

export function BookmarkVisibilityBadge({
  visibility,
}: {
  visibility: BookmarkVisibility;
}) {
  if (visibility === "private") {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Private</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container px-2 py-0.5 text-[11px] font-medium text-primary-on-container">
      <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Project-level</span>
    </span>
  );
}

export function AiDraftedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container px-1.5 py-0.5 text-[11px] font-medium text-primary-on-container">
      <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>AI-drafted</span>
    </span>
  );
}

export function PinnedBadge({ label = "Pinned" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-xs border border-outline bg-surface-low px-1.5 py-0.5 text-[11px] font-medium text-surface-on">
      <Pin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function ReadOnlyBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-xs bg-surface-container px-1.5 py-0.5 text-[11px] font-medium text-surface-variant">
      <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Read-only</span>
    </span>
  );
}

export function ClickLinkedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-tertiary-container px-2 py-0.5 text-[11px] font-medium text-tertiary-on-container">
      <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Click-linked</span>
    </span>
  );
}

export function formatDwellMs(dwellMs: number): string {
  const totalSec = Math.max(1, Math.round(dwellMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatShortUpdated(iso?: string | null): string {
  if (!iso) return "just now";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "recently";
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
