"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookmarkCardView, Project } from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";
import { AppShell } from "./app-shell";
import { ProjectHeader, ProjectTabKey } from "./project-header";
import {
  BookmarkCardGrid,
  CardDetailDrawer,
  NewBookmarkModal,
} from "@/features/cards";
import {
  CatchUpBriefView,
  UnderstandingTabView,
} from "@/features/intelligence";
import { ShareMembersModal } from "@/features/governance";

export interface ProjectWorkspaceViewProps {
  projectId?: string;
  projectSlug?: string;
  initialTab?: ProjectTabKey;
}

export function ProjectWorkspaceView({
  projectId,
  projectSlug,
  initialTab = "cards",
}: ProjectWorkspaceViewProps) {
  const { client, workspace, refreshWorkspace, showToast } = useHive();

  const [project, setProject] = useState<Project | null>(null);
  const [cards, setCards] = useState<BookmarkCardView[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ProjectTabKey>(initialTab);
  const [selectedCard, setSelectedCard] = useState<BookmarkCardView | null>(null);
  const [drawerInitialSection, setDrawerInitialSection] = useState<"card" | "trail">("card");
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [newBookmarkOpen, setNewBookmarkOpen] = useState<boolean>(false);

  const [refreshingProject, setRefreshingProject] = useState<boolean>(false);
  const [refreshLabel, setRefreshLabel] = useState<string>("");
  const [streamingCardState, setStreamingCardState] = useState<
    Record<string, { streaming: boolean; label: string }>
  >({});

  const activeUserId = workspace?.currentUser.id;

  const loadProjectData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = projectSlug
        ? await client.getProjectBySlug(projectSlug)
        : await client.getProjectCards(projectId ?? "");
      setProject(res.project);
      setCards(res.cards);
      setSelectedCard((prev) =>
        prev ? res.cards.find((c) => c.id === prev.id) ?? null : null
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load this Project hive.");
    } finally {
      setLoading(false);
    }
  }, [client, projectId, projectSlug]);

  useEffect(() => {
    void loadProjectData();
  }, [loadProjectData, activeUserId]);

  const canContribute = Boolean(
    project && (project.myRole === "admin" || project.myRole === "member")
  );

  useEffect(() => {
    if (!canContribute && activeTab === "understanding") {
      setActiveTab("cards");
    }
  }, [canContribute, activeTab]);

  const handleRefreshProject = async () => {
    if (!project) return;
    setRefreshingProject(true);
    setRefreshLabel("Refreshing project understanding…");
    try {
      const nextCards = await client.streamProjectRefresh(project.id, (evt) => {
        setRefreshLabel(evt.label);
      });
      setCards(nextCards);
      setProject((prev) =>
        prev ? { ...prev, lastRefreshedAt: new Date().toISOString() } : prev
      );
      showToast({
        message: "Project Knowledge Cards refreshed in synergy (pinned edits preserved).",
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : "Couldn't refresh project understanding.",
      });
    } finally {
      setRefreshingProject(false);
      setRefreshLabel("");
    }
  };

  const handleRegenerateCard = async (card: BookmarkCardView) => {
    setStreamingCardState((prev) => ({
      ...prev,
      [card.id]: { streaming: true, label: "Streaming from Gemini Flash…" },
    }));
    try {
      const updatedKc = await client.streamRegenerateCard(card.id, (evt) => {
        setStreamingCardState((prev) => ({
          ...prev,
          [card.id]: { streaming: true, label: evt.label },
        }));
      });
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, knowledgeCard: updatedKc } : c))
      );
      showToast({ message: "Knowledge Card regenerated cleanly." });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : "Couldn't generate — Retry.",
      });
    } finally {
      setStreamingCardState((prev) => {
        const copy = { ...prev };
        delete copy[card.id];
        return copy;
      });
    }
  };

  const handleToggleVisibility = async (card: BookmarkCardView) => {
    const nextVis = card.visibility === "project_level" ? "private" : "project_level";
    try {
      const updated = await client.updateBookmark(card.id, { visibility: nextVis });
      setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
      showToast({
        message:
          nextVis === "project_level"
            ? "Shared at Project-level — now feeds Collective Understanding."
            : "Switched to Private — excluded from teammates & Catch-Up Briefs.",
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : "Visibility update failed." });
    }
  };

  const handleDeleteCard = async (card: BookmarkCardView) => {
    const previousCards = cards;
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    if (selectedCard?.id === card.id) {
      setSelectedCard(null);
    }

    try {
      await client.deleteBookmark(card.id);
      showToast(
        {
          message: `Removed "${card.title.slice(0, 44)}…"`,
          undoLabel: "Undo",
          onUndo: async () => {
            const restored = await client.restoreBookmark(card.id);
            setCards((cur) => [restored, ...cur]);
          },
        },
        8000
      );
    } catch (err) {
      setCards(previousCards);
      showToast({ message: err instanceof Error ? err.message : "Could not delete bookmark." });
    }
  };

  const handleOpenCardById = (bookmarkId: string) => {
    const match = cards.find((c) => c.id === bookmarkId);
    if (match) {
      setDrawerInitialSection("card");
      setSelectedCard(match);
    }
  };

  const projectTasks =
    workspace?.tasks.filter((t) => t.projectId === project?.id) ?? [];

  return (
    <AppShell activeProjectId={project?.id}>
      {loading && !project ? (
        <div className="p-6 max-w-[1440px] mx-auto space-y-4">
          <div className="queinb-shimmer h-20 rounded-md" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="queinb-shimmer h-56 rounded-md" />
            <div className="queinb-shimmer h-56 rounded-md" />
            <div className="queinb-shimmer h-56 rounded-md" />
          </div>
        </div>
      ) : loadError || !project ? (
        <div className="p-6 max-w-2xl mx-auto">
          <div
            role="alert"
            className="rounded-md bg-error-container text-error-on-container p-5 flex items-center justify-between gap-4 border border-error/25"
          >
            <div>
              <h2 className="text-base font-semibold">Access or Load Issue</h2>
              <p className="text-sm mt-1">{loadError ?? "Project not found."}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadProjectData()}
              className="rounded-sm bg-error px-3.5 py-2 text-xs font-semibold text-error-on shrink-0"
            >
              Retry
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
          <ProjectHeader
            project={project}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onOpenShareModal={() => setShareOpen(true)}
            onRefreshProject={() => void handleRefreshProject()}
            refreshingProject={refreshingProject}
            refreshLabel={refreshLabel}
            onOpenNewBookmark={canContribute ? () => setNewBookmarkOpen(true) : undefined}
            canContribute={canContribute}
          />

          {activeTab === "cards" && (
            <BookmarkCardGrid
              cards={cards}
              tasks={projectTasks}
              loading={loading}
              error={loadError}
              onRetry={() => void loadProjectData()}
              onSelectCard={(c) => {
                setDrawerInitialSection("card");
                setSelectedCard(c);
              }}
              onExpandTrail={(c) => {
                setDrawerInitialSection("trail");
                setSelectedCard(c);
              }}
              onDeleteCard={handleDeleteCard}
              onToggleVisibility={handleToggleVisibility}
              onRegenerateCard={handleRegenerateCard}
              streamingCardState={streamingCardState}
              onOpenNewBookmark={canContribute ? () => setNewBookmarkOpen(true) : undefined}
              canContribute={canContribute}
            />
          )}

          {activeTab === "catch_up" && (
            <CatchUpBriefView
              project={project}
              onOpenCardById={handleOpenCardById}
            />
          )}

          {activeTab === "understanding" && canContribute && (
            <UnderstandingTabView
              project={project}
              cards={cards}
              onOpenCardById={handleOpenCardById}
            />
          )}

          <CardDetailDrawer
            card={selectedCard}
            open={Boolean(selectedCard)}
            initialSection={drawerInitialSection}
            onClose={() => setSelectedCard(null)}
            onCardUpdated={(updated) => {
              setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
              setSelectedCard(updated);
            }}
            onDeleteCard={handleDeleteCard}
          />

          <ShareMembersModal
            project={project}
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            onProjectUpdated={(updated) => {
              setProject(updated);
              void refreshWorkspace();
            }}
          />

          <NewBookmarkModal
            open={newBookmarkOpen}
            onClose={() => setNewBookmarkOpen(false)}
            defaultProject={project}
            onCreated={(created) => {
              if (created.projectId === project.id) {
                setCards((prev) => [created, ...prev]);
              }
              void refreshWorkspace();
            }}
          />
        </div>
      )}
    </AppShell>
  );
}
