'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  QueinbApiError,
  type BookmarkCard as BookmarkCardModel,
  type detectQueinbExtension,
  type ProjectCardsResponse,
  type QueinbApiClient,
} from '@queinb/contracts';
import { useQueinbClient } from '@/lib/client/api-client';
import { ProjectVisibilityBadge } from './Badges';
import { BookmarkCard } from './BookmarkCard';
import { CardDetailDrawer } from './CardDetailDrawer';
import { ExtensionInstallBanner } from './ExtensionInstallBanner';

export interface PublicProjectViewProps {
  slug: string;
  client?: QueinbApiClient;
  detectExtension?: typeof detectQueinbExtension;
  onNavigate?: (path: string) => void;
  onUnauthenticated?: (loginPath: string) => void;
}

export function PublicProjectView({
  slug,
  client: clientProp,
  detectExtension,
  onNavigate,
  onUnauthenticated,
}: PublicProjectViewProps) {
  const client = useQueinbClient(clientProp);
  const [data, setData] = useState<ProjectCardsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerCard, setDrawerCard] = useState<BookmarkCardModel | null>(null);

  const loadPublicProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await client.getProjectCardsBySlug(slug);
      setData(res);
    } catch (err) {
      if (err instanceof QueinbApiError && err.status === 401) {
        const loginUrl = `/login?next=${encodeURIComponent(`/p/${slug}`)}`;
        if (onUnauthenticated) {
          onUnauthenticated(loginUrl);
        } else if (onNavigate) {
          onNavigate(loginUrl);
        } else if (typeof window !== 'undefined') {
          window.location.href = loginUrl;
        }
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load this public project.'
      );
    } finally {
      setLoading(false);
    }
  }, [client, slug, onNavigate, onUnauthenticated]);

  useEffect(() => {
    void loadPublicProject();
  }, [loadPublicProject]);

  const filteredCards = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.cards.filter((card) => {
      if (selectedTaskId && card.taskId !== selectedTaskId) return false;
      if (q) {
        const haystack = [
          card.title,
          card.url,
          card.userInsight,
          card.creatorName ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [data, selectedTaskId, searchQuery]);

  // Strict read-only mode for non-members on /p/[slug]
  const isReadOnly = !data?.canContribute;

  return (
    <div className="min-h-screen bg-md-surface text-md-on-surface">
      {/* Top Bar */}
      <header className="border-b border-md-outline-variant bg-md-surface-low">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/');
                }
              }}
              className="flex items-center gap-2"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-md-primary text-[13px] font-bold text-md-on-primary">
                Q
              </span>
              <span className="text-[15px] font-semibold text-md-on-surface">
                Queinb
              </span>
            </a>
            <span className="text-md-outline-variant" aria-hidden="true">
              /
            </span>
            <span className="text-[13px] text-md-on-surface-variant">
              Public Project
            </span>
          </div>

          <a
            href="/"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 py-1.5 text-[12px] font-medium text-md-on-surface hover:bg-md-surface-container"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>My Workspace</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* UEP Journey 5: Prompt to install Chrome extension on sign-in (dismissible) */}
        <ExtensionInstallBanner
          detectExtension={detectExtension}
          contextLabel="Viewing a Public Queinb Project. Install the Chrome extension to capture your own ±5 browsing trails and create insight cards."
        />

        {loading && (
          <div
            aria-label="Loading public project"
            className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-[12px] border border-md-outline-variant bg-md-surface-container/60"
              />
            ))}
          </div>
        )}

        {error && !loading && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-[12px] bg-md-error-container px-4 py-3 text-[13px] text-md-on-error-container"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadPublicProject()}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-md-surface-lowest px-3 py-1.5 text-[12px] font-semibold text-md-error"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {data && !loading && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-md-outline-variant pb-5">
              <div>
                <p className="text-[12px] font-medium text-md-on-surface-variant">
                  {data.theme.name} &rsaquo; {data.project.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[24px] font-semibold leading-[32px] text-md-on-surface">
                    {data.project.name}
                  </h1>
                  <ProjectVisibilityBadge visibility={data.project.visibility} />
                </div>
                {isReadOnly && (
                  <p className="mt-1.5 text-[12px] text-md-on-surface-variant">
                    Read-only public view. Click any link or expand a card&apos;s ±5 browsing trail to explore the research context.
                  </p>
                )}
              </div>

              {data.canContribute && (
                <a
                  href={`/projects/${data.project.id}`}
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(`/projects/${data.project.id}`);
                    }
                  }}
                  className="inline-flex h-9 items-center rounded-[8px] bg-md-primary px-4 text-[13px] font-medium text-md-on-primary"
                >
                  Open in Full Workspace
                </a>
              )}
            </div>

            {/* Filter bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {data.tasks.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(null)}
                      aria-pressed={selectedTaskId === null}
                      className={`inline-flex h-8 items-center rounded-[8px] px-3 text-[12px] font-medium ${
                        selectedTaskId === null
                          ? 'bg-md-primary-container text-md-on-primary-container'
                          : 'border border-md-outline-variant bg-md-surface-lowest text-md-on-surface-variant'
                      }`}
                    >
                      All Tasks
                    </button>
                    {data.tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() =>
                          setSelectedTaskId((curr) =>
                            curr === task.id ? null : task.id
                          )
                        }
                        aria-pressed={selectedTaskId === task.id}
                        className={`inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-[12px] font-medium ${
                          selectedTaskId === task.id
                            ? 'bg-md-primary-container text-md-on-primary-container'
                            : 'border border-md-outline-variant bg-md-surface-lowest text-md-on-surface-variant'
                        }`}
                      >
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        <span>{task.name}</span>
                      </button>
                    ))}
                  </>
                )}
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-md-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search public cards..."
                  aria-label="Search public cards"
                  className="h-8 w-56 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest pl-8 pr-3 text-[12px] text-md-on-surface focus:border-md-primary"
                />
              </div>
            </div>

            {filteredCards.length === 0 ? (
              <div className="mt-8 flex justify-center">
                <div className="w-full max-w-[440px] rounded-[12px] border border-dashed border-md-outline-variant bg-md-surface-low p-8 text-center">
                  <Sparkles
                    className="mx-auto h-6 w-6 text-md-primary"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 text-[16px] font-semibold text-md-on-surface">
                    No public cards yet
                  </h2>
                  <p className="mt-1 text-[13px] text-md-on-surface-variant">
                    Project members haven&apos;t shared any Project-level bookmark cards here yet.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredCards.map((card) => {
                  const task = data.tasks.find((t) => t.id === card.taskId);
                  return (
                    <BookmarkCard
                      key={card.id}
                      card={card}
                      taskName={task?.name}
                      readOnly={true}
                      client={client}
                      onOpenDetail={(c) => setDrawerCard(c)}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Read-only S3 Detail & ±5 Context Drawer */}
      <CardDetailDrawer
        card={drawerCard}
        tasks={data?.tasks ?? []}
        readOnly={true}
        client={client}
        onClose={() => setDrawerCard(null)}
        onCardUpdated={() => undefined}
      />
    </div>
  );
}
