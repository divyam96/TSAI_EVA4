"use client";

import React from "react";
import {
  ChevronRight,
  Compass,
  Globe,
  Layers,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { Project, ProjectVisibility } from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";

export type ProjectTabKey = "catch-up" | "cards" | "understanding" | "wisdom-trace";

export interface ProjectHeaderProps {
  project: Project;
  themeName?: string;
  activeTab: ProjectTabKey;
  onSelectTab: (tab: ProjectTabKey) => void;
  onRefreshProject?: () => void;
  refreshing?: boolean;
  refreshLabel?: string | null;
  onOpenShareModal?: () => void;
  onOpenNewBookmark?: () => void;
  isPublicReadOnly?: boolean;
}

function ProjectVisibilityBadge({ visibility }: { visibility: ProjectVisibility }) {
  if (visibility === "personal") {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2.5 py-0.5 text-xs font-medium text-surface-variant">
        <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Personal</span>
      </span>
    );
  }
  if (visibility === "private_group") {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-secondary-container px-2.5 py-0.5 text-xs font-medium text-secondary-on-container">
        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Email Group</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-pill bg-tertiary-container px-2.5 py-0.5 text-xs font-medium text-tertiary-on-container">
      <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Public (Read-Only)</span>
    </span>
  );
}

function formatShortTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ProjectHeader({
  project,
  themeName,
  activeTab,
  onSelectTab,
  onRefreshProject,
  refreshing = false,
  refreshLabel,
  onOpenShareModal,
  onOpenNewBookmark,
  isPublicReadOnly = false,
}: ProjectHeaderProps) {
  const { workspace } = useHive();
  const resolvedThemeName =
    themeName ??
    workspace?.themes.find((t) => t.id === project.themeId)?.name ??
    "Research Theme";

  const showPrivateTabs = !isPublicReadOnly && Boolean(project.myRole);
  const lastRefreshedLabel = formatShortTimestamp(project.lastRefreshedAt);

  return (
    <header className="border-b border-outline-variant bg-surface pt-2">
      {/* Row 1: Breadcrumb + Visibility & Role Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-surface-variant">
        <nav aria-label="Project Breadcrumb" className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-surface-variant">{resolvedThemeName}</span>
          <ChevronRight className="h-3.5 w-3.5 text-outline" aria-hidden="true" />
          <span className="font-medium text-surface-on">{project.name}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <ProjectVisibilityBadge visibility={project.visibility} />

          {project.myRole === "admin" && (
            <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container px-2 py-0.5 text-xs font-semibold text-primary-on-container">
              <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Admin</span>
            </span>
          )}

          {lastRefreshedLabel && (
            <span className="font-mono text-[11px] text-surface-variant">
              Last refreshed {lastRefreshedLabel}
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Project Title + Prominent Catch Up Button (left) & Action Controls (right) */}
      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold leading-8 tracking-tight text-surface-on">
              {project.name}
            </h1>

            {activeTab === "cards" && (
              <button
                type="button"
                onClick={() => onSelectTab("catch-up")}
                className="inline-flex items-center gap-1.5 rounded-pill border border-honey-hover/70 bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-primary-on-container transition-all duration-150 hover:border-honey-hover hover:shadow-m3-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Catch Up</span>
              </button>
            )}
          </div>

          {project.goal && (
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-surface-variant">
              {project.goal}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showPrivateTabs &&
            onRefreshProject &&
            (refreshing ? (
              <div
                role="status"
                aria-live="polite"
                aria-busy="true"
                className="inline-flex h-9 items-center gap-2 rounded-pill border border-outline-variant bg-surface-container px-3.5 text-xs font-medium text-surface-variant"
              >
                <RefreshCw
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
                  aria-hidden="true"
                />
                <span>{refreshLabel || "Selective Synergy refreshing affected cards…"}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onRefreshProject}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-outline-variant bg-surface-container px-3 text-xs font-medium text-surface-variant transition-colors hover:bg-surface-high hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Refresh Understanding</span>
              </button>
            ))}

          {onOpenShareModal && (
            <button
              type="button"
              onClick={onOpenShareModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-outline bg-surface px-3 text-xs font-medium text-surface-on transition-colors hover:bg-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {project.myRole === "admin"
                  ? "Share & Members"
                  : `Members (${project.memberCount})`}
              </span>
            </button>
          )}

          {showPrivateTabs && onOpenNewBookmark && (
            <button
              type="button"
              onClick={onOpenNewBookmark}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-primary px-3.5 text-xs font-semibold text-primary-on shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span>+ Save Bookmark</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 3: M3 Primary Tabs — Strictly Ordered: Catch-Up Brief | Cards | Understanding | Wisdom Trace */}
      <div
        role="tablist"
        aria-label="Project Views"
        className="mt-5 flex items-center gap-1 overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          id="tab-catch-up"
          aria-selected={activeTab === "catch-up"}
          onClick={() => onSelectTab("catch-up")}
          className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-[3px] px-4 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            activeTab === "catch-up"
              ? "border-primary font-semibold text-primary"
              : "border-transparent font-medium text-surface-variant hover:border-outline-variant hover:text-surface-on"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Catch-Up Brief</span>
        </button>

        <button
          type="button"
          role="tab"
          id="tab-cards"
          aria-selected={activeTab === "cards"}
          onClick={() => onSelectTab("cards")}
          className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-[3px] px-4 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            activeTab === "cards"
              ? "border-primary font-semibold text-primary"
              : "border-transparent font-medium text-surface-variant hover:border-outline-variant hover:text-surface-on"
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Cards</span>
        </button>

        {showPrivateTabs && (
          <>
            <button
              type="button"
              role="tab"
              id="tab-understanding"
              aria-selected={activeTab === "understanding"}
              onClick={() => onSelectTab("understanding")}
              className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-[3px] px-4 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeTab === "understanding"
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent font-medium text-surface-variant hover:border-outline-variant hover:text-surface-on"
              }`}
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Understanding</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-wisdom-trace"
              aria-selected={activeTab === "wisdom-trace"}
              onClick={() => onSelectTab("wisdom-trace")}
              className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-[3px] px-4 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeTab === "wisdom-trace"
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent font-medium text-surface-variant hover:border-outline-variant hover:text-surface-on"
              }`}
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Wisdom Trace</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
