"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookmarkCardView } from "@queinb/contracts";
import { Compass, Hexagon, Plus, Sparkles } from "lucide-react";
import { useHive } from "@/lib/hive-context";
import { BookmarkCardGrid } from "@/features/cards/BookmarkCardGrid";
import { CardDetailDrawer } from "@/features/cards/CardDetailDrawer";
import { NewBookmarkModal } from "@/features/cards/NewBookmarkModal";
import { AppShell } from "@/features/shell/AppShell";

function HomeCardsContent() {
  const searchParams = useSearchParams();
  const privateOnly =
    searchParams.get("view") === "private" || searchParams.get("filter") === "private";
  const { client, workspace, showToast } = useHive();

  const [cards, setCards] = useState<BookmarkCardView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<BookmarkCardView | null>(null);
  const [drawerSection, setDrawerSection] = useState<"card" | "trail">("card");
  const [newBookmarkOpen, setNewBookmarkOpen] = useState(false);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await client.getAllMyCards({ privateOnly });
      setCards(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookmarks.");
    } finally {
      setLoading(false);
    }
  }, [client, privateOnly]);

  useEffect(() => {
    void loadCards();
  }, [loadCards, workspace?.currentUser.id]);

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

  const handleToggleVisibility = async (card: BookmarkCardView) => {
    const nextVis = card.visibility === "project_level" ? "private" : "project_level";
    const updated = await client.updateBookmark(card.id, { visibility: nextVis });
    setCards((prev) =>
      privateOnly && nextVis !== "private"
        ? prev.filter((c) => c.id !== card.id)
        : prev.map((c) => (c.id === card.id ? updated : c))
    );
  };

  const featuredProject = workspace?.projects[0];

  return (
    <AppShell activeView={privateOnly ? "private" : "all"}>
      <div className="px-6 py-6 space-y-6">
        {/* Saffron Hive Welcome & Active Hives Strip */}
        <section className="rounded-md bg-surface-low border border-outline-variant p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
              <Hexagon className="h-3.5 w-3.5" />
              <span>
                {privateOnly
                  ? "Private Cells — Visible strictly to you"
                  : `Worker Foraging Ledger — ${workspace?.currentUser.displayName ?? "Researcher"}`}
              </span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-surface-on">
              {privateOnly ? "My Private Bookmarks" : "All My Bookmarks Across Hives"}
            </h1>
            <p className="text-sm text-surface-variant max-w-2xl">
              {privateOnly
                ? "Nectar kept Private never enters a Project Catch-Up Brief or teammates' feeds."
                : "Every page you save retains its ±5 foraging trail, Three-Winds Local Wisdom, human User Insight, and living AI Knowledge Card."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {featuredProject && (
              <Link
                href={`/projects/${featuredProject.id}`}
                className="inline-flex items-center gap-1.5 rounded-sm bg-primary-container px-3.5 py-2 text-xs font-semibold text-primary-on-container hover:opacity-95"
              >
                <Compass className="h-4 w-4" />
                <span>Open Active Hive ({featuredProject.name})</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setNewBookmarkOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-sm bg-primary px-3.5 py-2 text-xs font-semibold text-primary-on hover:opacity-95"
            >
              <Plus className="h-4 w-4" />
              <span>Save Bookmark</span>
            </button>
          </div>
        </section>

        {/* Accessible Project Hives Quick Access */}
        {!privateOnly && workspace && workspace.projects.length > 0 && (
          <section
            aria-label="Accessible Project Hives"
            className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
          >
            {workspace.projects.map((proj) => (
              <Link
                key={proj.id}
                href={`/projects/${proj.id}`}
                className="group rounded-md border border-outline-variant bg-surface-lowest p-4 hover:border-honey-hover hover:shadow-m3-1 transition flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-surface-variant">
                    <span className="font-medium capitalize">
                      {proj.visibility.replace("_", " ")} Hive
                    </span>
                    <span className="inline-flex items-center gap-1 text-primary font-medium group-hover:underline">
                      <Sparkles className="h-3 w-3" />
                      <span>Open Hive →</span>
                    </span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-surface-on">{proj.name}</h2>
                  {proj.goal && (
                    <p className="mt-1 text-xs text-surface-variant line-clamp-2">{proj.goal}</p>
                  )}
                </div>
                <div className="text-[11px] font-mono text-surface-variant pt-1 border-t border-outline-variant flex items-center justify-between">
                  <span>{proj.memberCount} worker(s)</span>
                  <span>Role: {proj.myRole ?? "public viewer"}</span>
                </div>
              </Link>
            ))}
          </section>
        )}

        <BookmarkCardGrid
          cards={cards}
          tasks={workspace?.tasks ?? []}
          loading={loading}
          error={error}
          onRetry={() => void loadCards()}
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
          onOpenNewBookmark={() => setNewBookmarkOpen(true)}
          canContribute={Boolean(workspace?.projects.some((p) => p.myRole))}
        />

        <CardDetailDrawer
          card={selectedCard}
          initialSection={drawerSection}
          onClose={() => setSelectedCard(null)}
          onUpdated={(updated) => {
            setSelectedCard(updated);
            setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          }}
          onDeleted={(deletedId, restored) => {
            if (restored) setCards((prev) => [restored, ...prev]);
            else setCards((prev) => prev.filter((c) => c.id !== deletedId));
          }}
        />

        {newBookmarkOpen && (
          <NewBookmarkModal
            open={newBookmarkOpen}
            project={workspace?.projects.find((p) => p.myRole) ?? undefined}
            onClose={() => setNewBookmarkOpen(false)}
            onCreated={(created) => {
              if (!privateOnly || created.visibility === "private") {
                setCards((prev) => [created, ...prev]);
              }
            }}
          />
        )}
      </div>
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-4xl mx-auto">
          <div className="queinb-shimmer h-32 rounded-md" />
        </div>
      }
    >
      <HomeCardsContent />
    </Suspense>
  );
}
