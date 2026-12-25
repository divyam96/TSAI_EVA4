"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookmarkCardView, Project, ProjectMember } from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";
import { BookmarkCardGrid } from "@/features/cards/BookmarkCardGrid";
import { CardDetailDrawer } from "@/features/cards/CardDetailDrawer";
import { NewBookmarkModal } from "@/features/cards/NewBookmarkModal";
import { ShareMembersModal } from "@/features/governance/ShareMembersModal";
import { CatchUpBriefView } from "@/features/intelligence/CatchUpBriefView";
import { UnderstandingTabView } from "@/features/intelligence/UnderstandingTabView";
import { WisdomTraceView } from "@/features/intelligence/WisdomTraceView";
import { ProjectHeader, ProjectTabKey } from "./ProjectHeader";

export interface ProjectWorkspaceViewProps {
  projectId?: string;
  slug?: string;
  initialTab?: ProjectTabKey;
}

export function ProjectWorkspaceView({
  projectId,
  slug,
  initialTab = "catch-up",
}: ProjectWorkspaceViewProps) {
  const { client, workspace, syncHoneyDigestToExtension, showToast } = useHive();

  const [project, setProject] = useState<Project | null>(null);
  const [cards, setCards] = useState<BookmarkCardView[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ProjectTabKey>(initialTab);
  const [selectedCard, setSelectedCard] = useState<BookmarkCardView | null>(null);
  const [drawerSection, setDrawerSection] = useState<"card" | "trail">("card");
  const [showNewBookmark, setShowNewBookmark] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshLabel, setRefreshLabel] = useState<string | null>(null);
  const [streamingCardState, setStreamingCardState] = useState<
    Record<string, { streaming: boolean; label: string }>
  >({});

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = slug
        ? await client.getProjectBySlug(slug)
        : await client.getProjectCards(projectId!);
      setProject(data.project);
      setCards(data.cards);
      setMembers(data.members);

      // Sync active Hive's Honey Digest to Chrome Extension so Three-Winds Local Wisdom stays aware!
      const knownConcepts = Array.from(
        new Set(
          data.cards.flatMap((c) => c.knowledgeCard?.personalPart.concepts.map((x) => x.name) ?? [])
        )
      ).slice(0, 12);
      syncHoneyDigestToExtension({
        projectId: data.project.id,
        projectName: data.project.name,
        projectGoal: data.project.goal,
        knownConcepts,
        openGaps: [],
      });

      if (!data.project.myRole || Boolean(slug)) {
        setActiveTab((cur) =>
          cur === "understanding" || cur === "wisdom-trace" ? "catch-up" : cur
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to open this Project Hive.");
    } finally {
      setLoading(false);
    }
  }, [client, projectId, slug, syncHoneyDigestToExtension]);

  useEffect(() => {
    void loadProject();
  }, [loadProject, workspace?.currentUser.id]);

  const handleSelectiveRefresh = async () => {
    if (!project) return;
    setRefreshing(true);
    try {
      const updatedCards = await client.streamProjectRefresh(project.id, (evt) =>
        setRefreshLabel(evt.label)
      );
      setCards(updatedCards);
      setProject((prev) =>
        prev ? { ...prev, lastRefreshedAt: new Date().toISOString() } : prev
      );
      showToast({
        message: "Selective Synergy refreshed affected cards without touching pinned edits.",
      });
    } finally {
      setRefreshing(false);
      setRefreshLabel(null);
    }
  };

  const handleRegenerateCard = async (card: BookmarkCardView) => {
    setStreamingCardState((prev) => ({
      ...prev,
      [card.id]: { streaming: true, label: "Streaming Knowledge Card…" },
    }));
    try {
      const updatedKc = await client.streamRegenerateCard(card.id, (evt) =>
        setStreamingCardState((prev) => ({
          ...prev,
          [card.id]: { streaming: true, label: evt.label },
        }))
      );
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, knowledgeCard: updatedKc } : c))
      );
      showToast({ message: "Knowledge Card regenerated cleanly." });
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
    const updated = await client.updateBookmark(card.id, { visibility: nextVis });
    setCards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
    showToast({
      message:
        nextVis === "project_level"
          ? "Shared at Project-level — now feeds Collective Understanding."
          : "Switched to Private — excluded from teammates & Catch-Up Briefs.",
    });
  };

  const handleDeleteCard = async (card: BookmarkCardView) => {
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    if (selectedCard?.id === card.id) setSelectedCard(null);
    await client.deleteBookmark(card.id);
    showToast({
      message: `Removed "${card.title.slice(0, 44)}…"`,
      undoLabel: "Undo",
      onUndo: async () => {
        const restored = await client.restoreBookmark(card.id);
        setCards((cur) => [restored, ...cur]);
      },
    });
  };

  const handleOpenCardById = (bookmarkId: string) => {
    const found = cards.find((c) => c.id === bookmarkId);
    if (found) {
      setDrawerSection("card");
      setSelectedCard(found);
    } else {
      showToast({ message: "That card is private or outside your current view." });
    }
  };

  if (loading && !project) {
    return (
      <div className="px-6 py-6 space-y-4">
        <div className="queinb-shimmer h-20 rounded-md" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="queinb-shimmer h-56 rounded-md" />
          <div className="queinb-shimmer h-56 rounded-md" />
          <div className="queinb-shimmer h-56 rounded-md" />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="px-6 py-6">
        <div
          role="alert"
          className="rounded-md bg-error-container text-error-on-container border border-error/30 p-5 text-sm"
        >
          {error || "Project Hive not found."}
        </div>
      </div>
    );
  }

  const isPublicReadOnly = Boolean(slug) || !project.myRole;
  const projectTasks = (workspace?.tasks ?? []).filter((t) => t.projectId === project.id);

  return (
    <div className="px-6 py-5 space-y-6">
      <ProjectHeader
        project={project}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onRefreshProject={handleSelectiveRefresh}
        refreshing={refreshing}
        refreshLabel={refreshLabel}
        onOpenShareModal={() => setShowShareModal(true)}
        onOpenNewBookmark={() => setShowNewBookmark(true)}
        isPublicReadOnly={isPublicReadOnly}
      />

      {activeTab === "catch-up" && (
        <CatchUpBriefView
          projectId={project.id}
          project={project}
          onOpenCardById={handleOpenCardById}
        />
      )}

      {activeTab === "cards" && (
        <BookmarkCardGrid
          cards={cards}
          tasks={projectTasks}
          loading={loading}
          error={error}
          onRetry={() => void loadProject()}
          onSelectCard={(c) => {
            setDrawerSection("card");
            setSelectedCard(c);
          }}
          onExpandTrail={(c) => {
            setDrawerSection("trail");
            setSelectedCard(c);
          }}
          onDeleteCard={handleDeleteCard}
          onToggleVisibility={handleToggleVisibility}
          onRegenerateCard={handleRegenerateCard}
          streamingCardState={streamingCardState}
          onOpenNewBookmark={!isPublicReadOnly ? () => setShowNewBookmark(true) : undefined}
          canContribute={!isPublicReadOnly}
        />
      )}

      {activeTab === "understanding" && !isPublicReadOnly && (
        <UnderstandingTabView
          projectId={project.id}
          cards={cards}
          onOpenCardById={handleOpenCardById}
        />
      )}

      {activeTab === "wisdom-trace" && !isPublicReadOnly && (
        <WisdomTraceView projectId={project.id} onOpenCardById={handleOpenCardById} />
      )}

      <CardDetailDrawer
        card={selectedCard}
        initialSection={drawerSection}
        onClose={() => setSelectedCard(null)}
        onUpdated={(updated) => {
          setSelectedCard(updated);
          setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        }}
        onDeleted={(deletedId, restoredCard) => {
          if (restoredCard) setCards((prev) => [restoredCard, ...prev]);
          else setCards((prev) => prev.filter((c) => c.id !== deletedId));
        }}
      />

      {showNewBookmark && (
        <NewBookmarkModal
          open={showNewBookmark}
          project={project}
          onClose={() => setShowNewBookmark(false)}
          onCreated={(created) => {
            if (created.projectId === project.id) {
              setCards((prev) => [created, ...prev]);
              setActiveTab("cards");
            }
          }}
        />
      )}

      {showShareModal && (
        <ShareMembersModal
          project={project}
          members={members}
          onClose={() => setShowShareModal(false)}
          onProjectUpdated={setProject}
          onMembersChanged={setMembers}
        />
      )}
    </div>
  );
}
