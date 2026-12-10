'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FolderPlus,
  Globe,
  Lock,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import {
  QueinbApiError,
  type BookmarkCard as BookmarkCardModel,
  type BookmarkVisibility,
  type detectQueinbExtension,
  type Project,
  type ProjectCardsResponse,
  type ProjectMember,
  type PublicProjectSummary,
  type QueinbApiClient,
  type Task,
  type Theme,
  type UserProfile,
} from '@queinb/contracts';
import {
  applyTheme,
  getInitials,
  getStoredTheme,
  signOutSession,
  useQueinbClient,
} from '@/lib/client/api-client';
import { ProjectVisibilityBadge } from './Badges';
import { BookmarkCard } from './BookmarkCard';
import { CardDetailDrawer } from './CardDetailDrawer';
import { ShareProjectModal } from './ShareProjectModal';
import { SettingsView } from './SettingsView';
import { AddBookmarkModal } from './AddBookmarkModal';
import { ExtensionInstallBanner } from './ExtensionInstallBanner';

export type WorkspaceViewMode = 'all' | 'private' | 'explore' | 'project' | 'settings';

export interface DashboardWorkspaceProps {
  initialMode?: WorkspaceViewMode;
  initialProjectId?: string;
  client?: QueinbApiClient;
  detectExtension?: typeof detectQueinbExtension;
  onNavigate?: (path: string) => void;
  onUnauthenticated?: (loginPath: string) => void;
  deleteUndoMs?: number;
}

interface PendingDelete {
  card: BookmarkCardModel;
  timerId: number;
}

export function DashboardWorkspace({
  initialMode = 'all',
  initialProjectId,
  client: clientProp,
  detectExtension,
  onNavigate,
  onUnauthenticated,
  deleteUndoMs = 8000,
}: DashboardWorkspaceProps) {
  const client = useQueinbClient(clientProp);

  // Active view state
  const [mode, setMode] = useState<WorkspaceViewMode>(initialMode);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(
    initialProjectId
  );

  // Sync when route props change
  useEffect(() => {
    setMode(initialMode);
    setSelectedProjectId(initialProjectId);
  }, [initialMode, initialProjectId]);

  // Workspace catalog (rail)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [followedProjects, setFollowedProjects] = useState<Project[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [publicCatalog, setPublicCatalog] = useState<PublicProjectSummary[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [togglingFollowId, setTogglingFollowId] = useState<string | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  // Active view data
  const [cards, setCards] = useState<BookmarkCardModel[]>([]);
  const [activeProjectDetail, setActiveProjectDetail] =
    useState<ProjectCardsResponse | null>(null);
  const [loadingCards, setLoadingCards] = useState(true);
  const [cardsError, setCardsError] = useState<string | null>(null);

  // Rail UI state
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);
  const [collapsedThemeIds, setCollapsedThemeIds] = useState<Record<string, boolean>>({});
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');

  // Inline creation forms in rail & canvas
  const [showNewTheme, setShowNewTheme] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [creatingTheme, setCreatingTheme] = useState(false);

  const [newProjectThemeId, setNewProjectThemeId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);

  const [showNewTask, setShowNewTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);

  // Filters
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [visibilityFilter, setVisibilityFilter] = useState<
    'all' | BookmarkVisibility
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Overlays
  const [drawerCard, setDrawerCard] = useState<BookmarkCardModel | null>(null);
  const [drawerFocusInsight, setDrawerFocusInsight] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [addBookmarkOpen, setAddBookmarkOpen] = useState(false);

  // 8-second Undo Delete Snackbar
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const pendingDeleteRef = useRef<PendingDelete | null>(null);
  pendingDeleteRef.current = pendingDelete;

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setThemeMode(getStoredTheme());
  }, []);

  // Cleanup pending delete timer on unmount
  useEffect(() => {
    return () => {
      if (pendingDeleteRef.current) {
        window.clearTimeout(pendingDeleteRef.current.timerId);
      }
    };
  }, []);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof QueinbApiError && err.status === 401) {
        const nextPath =
          typeof window !== 'undefined' ? window.location.pathname : '/';
        const loginUrl = `/login?next=${encodeURIComponent(nextPath)}`;
        if (onUnauthenticated) {
          onUnauthenticated(loginUrl);
        } else if (onNavigate) {
          onNavigate(loginUrl);
        } else if (typeof window !== 'undefined') {
          window.location.href = loginUrl;
        }
        return true;
      }
      return false;
    },
    [onNavigate, onUnauthenticated]
  );

  const loadWorkspaces = useCallback(async () => {
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const ws = await client.getWorkspaces();
      setUser(ws.user);
      setThemes(ws.themes);
      setProjects(ws.projects);
      setFollowedProjects(ws.followedProjects ?? []);
      setAllTasks(ws.tasks);
    } catch (err) {
      if (handleAuthError(err)) return;
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to load workspace'
      );
    } finally {
      setLoadingWorkspace(false);
    }
  }, [client, handleAuthError]);

  const loadActiveView = useCallback(async () => {
    if (mode === 'settings') {
      setLoadingCards(false);
      setCardsError(null);
      return;
    }

    if (mode === 'explore') {
      setActiveProjectDetail(null);
      setLoadingCards(false);
      setCardsError(null);
      setLoadingPublic(true);
      setPublicError(null);
      try {
        const res = await client.getPublicProjects();
        setPublicCatalog(res.projects);
      } catch (err) {
        if (handleAuthError(err)) return;
        setPublicError(
          err instanceof Error ? err.message : 'Unable to load public projects'
        );
      } finally {
        setLoadingPublic(false);
      }
      return;
    }

    setLoadingCards(true);
    setCardsError(null);
    setSelectedTaskId(null);

    try {
      if (mode === 'project' && selectedProjectId) {
        const res = await client.getProjectCards(selectedProjectId);
        setActiveProjectDetail(res);
        setCards(res.cards);
      } else if (mode === 'private') {
        setActiveProjectDetail(null);
        const res = await client.getAllMyBookmarks({ visibility: 'private' });
        setCards(res.cards);
      } else {
        setActiveProjectDetail(null);
        const res = await client.getAllMyBookmarks();
        setCards(res.cards);
      }
    } catch (err) {
      if (handleAuthError(err)) return;
      setCardsError(
        err instanceof Error ? err.message : 'Unable to load bookmarks'
      );
    } finally {
      setLoadingCards(false);
    }
  }, [client, mode, selectedProjectId, handleAuthError]);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    void loadActiveView();
  }, [loadActiveView]);

  function navigateTo(
    nextMode: WorkspaceViewMode,
    projectId?: string
  ) {
    setMode(nextMode);
    setSelectedProjectId(projectId);
    setMobileRailOpen(false);
    setVisibilityFilter('all');
    setSearchQuery('');

    if (onNavigate) {
      if (nextMode === 'project' && projectId) {
        onNavigate(`/projects/${projectId}`);
      } else if (nextMode === 'settings') {
        onNavigate('/settings');
      } else if (nextMode === 'private') {
        onNavigate('/?view=private');
      } else if (nextMode === 'explore') {
        onNavigate('/?view=explore');
      } else {
        onNavigate('/');
      }
    }
  }

  async function handleToggleFollowPublic(project: Project, currentlyInWorkspace: boolean) {
    if (togglingFollowId) return;
    setTogglingFollowId(project.id);
    try {
      if (currentlyInWorkspace) {
        await client.unfollowPublicProject(project.id);
        setFollowedProjects((prev) => prev.filter((p) => p.id !== project.id));
        setPublicCatalog((prev) =>
          prev.map((item) =>
            item.project.id === project.id ? { ...item, inWorkspace: false } : item
          )
        );
        showToast(`Removed "${project.name}" from workspace`);
      } else {
        await client.followPublicProject(project.id);
        setFollowedProjects((prev) =>
          prev.some((p) => p.id === project.id) ? prev : [...prev, project]
        );
        setPublicCatalog((prev) =>
          prev.map((item) =>
            item.project.id === project.id ? { ...item, inWorkspace: true } : item
          )
        );
        showToast(`Added "${project.name}" to your workspace`);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update workspace project'
      );
    } finally {
      setTogglingFollowId(null);
    }
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3000);
  }

  async function handleCreateTheme(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newThemeName.trim();
    if (!trimmed || creatingTheme) return;
    setCreatingTheme(true);
    try {
      const theme = await client.createTheme(trimmed);
      setThemes((prev) => [...prev, theme]);
      setNewThemeName('');
      setShowNewTheme(false);
      showToast(`Theme "${theme.name}" created`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create theme');
    } finally {
      setCreatingTheme(false);
    }
  }

  async function handleCreateProject(e: React.FormEvent, themeId: string) {
    e.preventDefault();
    const trimmed = newProjectName.trim();
    if (!trimmed || creatingProject) return;
    setCreatingProject(true);
    try {
      const project = await client.createProject({
        themeId,
        name: trimmed,
        visibility: 'personal',
      });
      setProjects((prev) => [...prev, project]);
      setNewProjectName('');
      setNewProjectThemeId(null);
      navigateTo('project', project.id);
      showToast(`Project "${project.name}" created (Personal)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setCreatingProject(false);
    }
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProjectDetail || creatingTask) return;
    const trimmed = newTaskName.trim();
    if (!trimmed) return;
    setCreatingTask(true);
    try {
      const task = await client.createTask({
        projectId: activeProjectDetail.project.id,
        name: trimmed,
      });
      setActiveProjectDetail((prev) =>
        prev ? { ...prev, tasks: [...prev.tasks, task] } : prev
      );
      setAllTasks((prev) => [...prev, task]);
      setNewTaskName('');
      setShowNewTask(false);
      setSelectedTaskId(task.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setCreatingTask(false);
    }
  }

  // 8-second Undo Delete Snackbar logic
  const commitPendingDelete = useCallback(
    async (cardToCommit: BookmarkCardModel) => {
      try {
        await client.deleteBookmark(cardToCommit.id);
      } catch (err) {
        // Restore card if server delete fails
        setCards((prev) => [cardToCommit, ...prev]);
        showToast(
          err instanceof Error ? err.message : 'Failed to delete bookmark'
        );
      }
    },
    [client]
  );

  function handleRequestDelete(card: BookmarkCardModel) {
    // If another delete was pending, commit it immediately
    if (pendingDeleteRef.current) {
      window.clearTimeout(pendingDeleteRef.current.timerId);
      const prevCard = pendingDeleteRef.current.card;
      void commitPendingDelete(prevCard);
    }

    // Optimistically remove from visible grid
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    if (drawerCard?.id === card.id) {
      setDrawerCard(null);
    }

    const timerId = window.setTimeout(() => {
      setPendingDelete((curr) => (curr?.card.id === card.id ? null : curr));
      void commitPendingDelete(card);
    }, deleteUndoMs);

    setPendingDelete({ card, timerId });
  }

  function handleUndoDelete() {
    if (!pendingDelete) return;
    window.clearTimeout(pendingDelete.timerId);
    const restored = pendingDelete.card;
    setPendingDelete(null);
    setCards((prev) => {
      if (prev.some((c) => c.id === restored.id)) return prev;
      return [restored, ...prev];
    });
    showToast('Bookmark restored');
  }

  function handleCardUpdated(updated: BookmarkCardModel) {
    setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setDrawerCard((curr) => (curr?.id === updated.id ? updated : curr));
  }

  function handleCardCreated(created: BookmarkCardModel) {
    if (
      mode === 'all' ||
      (mode === 'private' && created.visibility === 'private') ||
      (mode === 'project' && created.projectId === selectedProjectId)
    ) {
      setCards((prev) => [created, ...prev]);
    }
    showToast('Bookmark saved');
  }

  function handleProjectUpdated(updated: Project) {
    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
    setActiveProjectDetail((prev) =>
      prev && prev.project.id === updated.id
        ? { ...prev, project: updated }
        : prev
    );
  }

  function handleMembersUpdated(members: ProjectMember[]) {
    setActiveProjectDetail((prev) => (prev ? { ...prev, members } : prev));
  }

  async function handleSignOut() {
    await signOutSession();
    if (onNavigate) {
      onNavigate('/login');
    } else if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  function toggleThemeMode() {
    const next = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(next);
    applyTheme(next);
  }

  // Filtered cards
  const activeTasks =
    mode === 'project' && activeProjectDetail
      ? activeProjectDetail.tasks
      : allTasks;

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (selectedTaskId && card.taskId !== selectedTaskId) return false;
      if (visibilityFilter !== 'all' && card.visibility !== visibilityFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          card.title,
          card.url,
          card.userInsight,
          card.creatorName ?? '',
          card.creatorEmail ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [cards, selectedTaskId, visibilityFilter, searchQuery]);

  const canAddBookmark =
    mode === 'project'
      ? Boolean(activeProjectDetail?.canContribute)
      : projects.length > 0;

  // Render Left Navigation Rail content
  const railContent = (
    <div className="flex h-full flex-col">
      {/* Brand + Collapse */}
      <div className="flex items-center justify-between border-b border-md-outline-variant px-4 py-3.5">
        <button
          type="button"
          onClick={() => navigateTo('all')}
          className="flex items-center gap-2 text-left"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-md-primary-container text-md-primary"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
              <circle cx="12" cy="3.6" r="1.7" fill="var(--queinb-accent-saffron)" />
              <path
                d="M12 6.8L18.5 10.5V17.9L12 21.6L5.5 17.9V10.5L12 6.8Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                fill="var(--md-sys-color-primary-container)"
              />
              <circle cx="12" cy="14.2" r="2.1" fill="currentColor" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-md-on-surface">
            Queinb
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRailCollapsed(true)}
          aria-label="Collapse navigation rail"
          className="hidden h-7 w-7 items-center justify-center rounded-[6px] text-md-on-surface-variant hover:bg-md-surface-container lg:inline-flex"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setMobileRailOpen(false)}
          aria-label="Close navigation menu"
          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-md-on-surface-variant hover:bg-md-surface-container lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Quick Views */}
      <div className="space-y-1 px-3 py-3">
        <button
          type="button"
          onClick={() => navigateTo('all')}
          className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
            mode === 'all'
              ? 'bg-md-primary-container text-md-on-primary-container'
              : 'text-md-on-surface hover:bg-md-surface-container'
          }`}
        >
          <Bookmark className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>All My Bookmarks</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('private')}
          className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
            mode === 'private'
              ? 'bg-md-primary-container text-md-on-primary-container'
              : 'text-md-on-surface hover:bg-md-surface-container'
          }`}
        >
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Private Only</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo('explore')}
          className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
            mode === 'explore'
              ? 'bg-md-primary-container text-md-on-primary-container'
              : 'text-md-on-surface hover:bg-md-surface-container'
          }`}
        >
          <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Explore Public</span>
        </button>
      </div>

      {/* Themes -> Projects Tree */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-md-on-surface-variant">
            Themes &amp; Projects
          </span>
          <button
            type="button"
            onClick={() => setShowNewTheme((v) => !v)}
            aria-label="New Theme"
            title="New Theme"
            className="inline-flex items-center gap-0.5 rounded-[6px] px-1.5 py-0.5 text-[11px] font-medium text-md-primary hover:bg-md-primary-container"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>New Theme</span>
          </button>
        </div>

        {showNewTheme && (
          <form onSubmit={handleCreateTheme} className="mb-3 px-1">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                placeholder="Theme name..."
                aria-label="New theme name"
                autoFocus
                className="h-8 min-w-0 flex-1 rounded-[8px] border border-md-outline bg-md-surface-lowest px-2.5 text-[12px] text-md-on-surface"
              />
              <button
                type="submit"
                disabled={creatingTheme}
                className="h-8 rounded-[8px] bg-md-primary px-2.5 text-[12px] font-medium text-md-on-primary"
              >
                Add
              </button>
            </div>
          </form>
        )}

        {loadingWorkspace && (
          <div className="space-y-2 px-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-7 animate-pulse rounded-[8px] bg-md-surface-container"
              />
            ))}
          </div>
        )}

        {workspaceError && !loadingWorkspace && (
          <div className="rounded-[8px] bg-md-error-container p-2.5 text-[12px] text-md-on-error-container">
            <p>{workspaceError}</p>
            <button
              type="button"
              onClick={() => void loadWorkspaces()}
              className="mt-1 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loadingWorkspace && !workspaceError && (
          <div className="space-y-2">
            {themes.map((theme) => {
              const isCollapsed = Boolean(collapsedThemeIds[theme.id]);
              const themeProjects = projects.filter(
                (p) => p.themeId === theme.id
              );

              return (
                <div key={theme.id}>
                  <div className="group flex items-center justify-between rounded-[8px] px-2 py-1 hover:bg-md-surface-container">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedThemeIds((prev) => ({
                          ...prev,
                          [theme.id]: !prev[theme.id],
                        }))
                      }
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[13px] font-semibold text-md-on-surface"
                    >
                      {isCollapsed ? (
                        <ChevronRight
                          className="h-3.5 w-3.5 shrink-0 text-md-on-surface-variant"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronDown
                          className="h-3.5 w-3.5 shrink-0 text-md-on-surface-variant"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{theme.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewProjectThemeId((curr) =>
                          curr === theme.id ? null : theme.id
                        );
                        setNewProjectName('');
                      }}
                      aria-label={`New project in ${theme.name}`}
                      title="New Project"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-md-on-surface-variant hover:bg-md-primary-container hover:text-md-primary"
                    >
                      <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div className="mt-1 space-y-1 pl-3">
                      {themeProjects.map((project) => {
                        const isActive =
                          mode === 'project' && selectedProjectId === project.id;
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => navigateTo('project', project.id)}
                            className={`flex w-full flex-col gap-1 rounded-[8px] px-2.5 py-2 text-left transition-colors ${
                              isActive
                                ? 'bg-md-primary-container text-md-on-primary-container'
                                : 'text-md-on-surface hover:bg-md-surface-container'
                            }`}
                          >
                            <span className="truncate text-[13px] font-medium">
                              {project.name}
                            </span>
                            <div>
                              <ProjectVisibilityBadge
                                visibility={project.visibility}
                                compact
                              />
                            </div>
                          </button>
                        );
                      })}

                      {newProjectThemeId === theme.id && (
                        <form
                          onSubmit={(e) => void handleCreateProject(e, theme.id)}
                          className="pt-1"
                        >
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={newProjectName}
                              onChange={(e) => setNewProjectName(e.target.value)}
                              placeholder="Project name..."
                              aria-label={`New project name for ${theme.name}`}
                              autoFocus
                              className="h-8 min-w-0 flex-1 rounded-[8px] border border-md-outline bg-md-surface-lowest px-2 text-[12px] text-md-on-surface"
                            />
                            <button
                              type="submit"
                              disabled={creatingProject}
                              className="h-8 rounded-[8px] bg-md-primary px-2 text-[11px] font-medium text-md-on-primary"
                            >
                              Add
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Followed Public Projects pinned to workspace */}
            {followedProjects.length > 0 && (
              <div className="mt-4 border-t border-md-outline-variant pt-3">
                <div className="mb-1.5 flex items-center justify-between px-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-md-on-surface-variant">
                    Followed Public
                  </span>
                </div>
                <div className="space-y-0.5">
                  {followedProjects.map((fp) => {
                    const isSelected =
                      mode === 'project' && selectedProjectId === fp.id;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => navigateTo('project', fp.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                          isSelected
                            ? 'bg-md-primary-container font-medium text-md-on-primary-container'
                            : 'text-md-on-surface hover:bg-md-surface-container'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Globe
                            className="h-3.5 w-3.5 shrink-0 text-md-tertiary"
                            aria-hidden="true"
                          />
                          <span className="truncate">{fp.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rail Footer: Settings, Theme Toggle, Sign Out */}
      <div className="border-t border-md-outline-variant p-3 space-y-1.5">
        <button
          type="button"
          onClick={() => navigateTo('settings')}
          className={`flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
            mode === 'settings'
              ? 'bg-md-primary-container text-md-on-primary-container'
              : 'text-md-on-surface hover:bg-md-surface-container'
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Settings</span>
        </button>

        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-md-primary-container text-[11px] font-semibold text-md-on-primary-container">
              {getInitials(user?.displayName, user?.email)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-md-on-surface">
                {user?.displayName ?? 'Signed in'}
              </p>
              <p className="truncate font-mono text-[10px] text-md-on-surface-variant">
                {user?.email ?? ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={`Switch to ${themeMode === 'light' ? 'dark' : 'light'} mode`}
              title="Toggle Light / Dark mode"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant hover:bg-md-surface-container hover:text-md-on-surface"
            >
              {themeMode === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant hover:bg-md-error-container hover:text-md-error"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-md-surface text-md-on-surface">
      {/* Desktop Left Navigation Rail (260px) */}
      {!railCollapsed && (
        <nav
          aria-label="Workspace navigation"
          className="hidden w-[260px] shrink-0 border-r border-md-outline-variant bg-md-surface-low lg:block"
        >
          <div className="sticky top-0 h-screen">{railContent}</div>
        </nav>
      )}

      {/* Mobile Drawer Rail */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#17191E]/35"
            onClick={() => setMobileRailOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile workspace navigation"
            className="relative z-10 h-full w-[260px] border-r border-md-outline-variant bg-md-surface-low"
          >
            {railContent}
          </nav>
        </div>
      )}

      {/* Fluid Pure-White Main Canvas */}
      <main className="min-w-0 flex-1 bg-md-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
          {/* Top Mobile / Collapsed Rail Bar */}
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileRailOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-md-outline-variant text-md-on-surface hover:bg-md-surface-low lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            {railCollapsed && (
              <button
                type="button"
                onClick={() => setRailCollapsed(false)}
                aria-label="Expand navigation rail"
                className="hidden h-9 items-center gap-1.5 rounded-[8px] border border-md-outline-variant px-2.5 text-[12px] font-medium text-md-on-surface-variant hover:bg-md-surface-low lg:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                <span>Sidebar</span>
              </button>
            )}
          </div>

          {/* Dismissible Chrome Extension Install Prompt (Contract C3) */}
          <ExtensionInstallBanner detectExtension={detectExtension} />

          {mode === 'settings' ? (
            <SettingsView
              client={client}
              user={user}
              onSignOut={() => void handleSignOut()}
            />
          ) : mode === 'explore' ? (
            <section aria-label="Explore Public Projects">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-md-outline-variant pb-5">
                <div>
                  <p className="text-[12px] font-medium text-md-on-surface-variant">
                    Workspace &rsaquo; Explore Public
                  </p>
                  <h1 className="mt-1 text-[24px] font-semibold leading-[32px] text-md-on-surface">
                    Explore Public Projects
                  </h1>
                  <p className="mt-1 text-[13px] text-md-on-surface-variant">
                    Discover public research boards you haven&apos;t contributed to and add them to your workspace for read-only reference.
                  </p>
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
                    placeholder="Filter public projects..."
                    aria-label="Filter public projects"
                    className="h-8 w-60 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest pl-8 pr-3 text-[12px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
                  />
                </div>
              </header>

              {publicError && !loadingPublic && (
                <div
                  role="alert"
                  className="mt-5 flex items-center justify-between gap-3 rounded-[12px] bg-md-error-container px-4 py-3 text-[13px] text-md-on-error-container"
                >
                  <span>{publicError}</span>
                  <button
                    type="button"
                    onClick={() => void loadActiveView()}
                    className="inline-flex items-center gap-1 rounded-[6px] bg-md-surface-lowest px-2.5 py-1 text-[12px] font-medium text-md-on-surface"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {loadingPublic ? (
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-44 animate-pulse rounded-[12px] border border-md-outline-variant bg-md-surface-container"
                    />
                  ))}
                </div>
              ) : (() => {
                const q = searchQuery.trim().toLowerCase();
                const filtered = q
                  ? publicCatalog.filter(
                      (item) =>
                        item.project.name.toLowerCase().includes(q) ||
                        item.themeName.toLowerCase().includes(q)
                    )
                  : publicCatalog;

                if (filtered.length === 0) {
                  return (
                    <div className="mt-8 rounded-[12px] border border-dashed border-md-outline-variant bg-md-surface-low px-6 py-10 text-center">
                      <Globe className="mx-auto h-7 w-7 text-md-tertiary" aria-hidden="true" />
                      <h2 className="mt-3 text-[16px] font-semibold text-md-on-surface">
                        {q
                          ? 'No matching public projects'
                          : 'No other public projects available yet'}
                      </h2>
                      <p className="mx-auto mt-1 max-w-md text-[13px] text-md-on-surface-variant">
                        {q
                          ? 'Try clearing your search filter.'
                          : 'Public projects created by other researchers that you have not contributed to will appear here.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((item) => (
                      <article
                        key={item.project.id}
                        className="flex flex-col justify-between rounded-[12px] border border-md-outline-variant bg-md-surface-lowest p-4 transition-all hover:border-[#E6C97A] hover:shadow-[0_2px_10px_rgba(166,105,0,0.07)]"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-[6px] bg-md-surface-low px-2 py-0.5 text-[11px] font-medium text-md-on-surface-variant">
                              <Tag className="h-3 w-3" aria-hidden="true" />
                              <span>{item.themeName}</span>
                            </span>
                            <ProjectVisibilityBadge visibility={item.project.visibility} />
                          </div>
                          <h2 className="mt-2.5 text-[16px] font-semibold leading-[24px] text-md-on-surface">
                            {item.project.name}
                          </h2>
                          <p className="mt-1 text-[12px] text-md-on-surface-variant">
                            {item.cardCount} {item.cardCount === 1 ? 'card' : 'cards'} ·{' '}
                            {item.project.memberCount ?? 1}{' '}
                            {(item.project.memberCount ?? 1) === 1 ? 'member' : 'members'}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-md-outline-variant pt-3">
                          <button
                            type="button"
                            onClick={() => navigateTo('project', item.project.id)}
                            className="inline-flex h-8 items-center rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 text-[12px] font-medium text-md-on-surface hover:bg-md-surface-low"
                          >
                            Preview Cards
                          </button>
                          <button
                            type="button"
                            disabled={togglingFollowId === item.project.id}
                            onClick={() =>
                              void handleToggleFollowPublic(item.project, item.inWorkspace)
                            }
                            className={`inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium transition-colors ${
                              item.inWorkspace
                                ? 'bg-md-secondary-container text-md-on-secondary-container hover:opacity-90'
                                : 'bg-md-primary text-md-on-primary hover:opacity-95'
                            }`}
                          >
                            {item.inWorkspace ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>In Workspace</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Add to Workspace</span>
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                );
              })()}
            </section>
          ) : (
            <>
              {/* Canvas Header: Breadcrumb, Title, Badges, Share & Add Actions */}
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-md-outline-variant pb-5">
                <div className="min-w-0">
                  {mode === 'project' && activeProjectDetail ? (
                    <>
                      <p className="text-[12px] font-medium text-md-on-surface-variant">
                        {activeProjectDetail.theme.name} &rsaquo;{' '}
                        {activeProjectDetail.project.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2.5">
                        <h1 className="text-[24px] font-semibold leading-[32px] text-md-on-surface">
                          {activeProjectDetail.project.name}
                        </h1>
                        <ProjectVisibilityBadge
                          visibility={activeProjectDetail.project.visibility}
                        />
                      </div>
                    </>
                  ) : mode === 'private' ? (
                    <>
                      <p className="text-[12px] font-medium text-md-on-surface-variant">
                        Workspace &rsaquo; Private Only
                      </p>
                      <h1 className="mt-1 text-[24px] font-semibold leading-[32px] text-md-on-surface">
                        Private Bookmarks
                      </h1>
                    </>
                  ) : (
                    <>
                      <p className="text-[12px] font-medium text-md-on-surface-variant">
                        Workspace &rsaquo; All My Bookmarks
                      </p>
                      <h1 className="mt-1 text-[24px] font-semibold leading-[32px] text-md-on-surface">
                        All My Bookmarks
                      </h1>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {mode === 'project' &&
                    activeProjectDetail &&
                    activeProjectDetail.project.visibility === 'public' &&
                    !activeProjectDetail.canContribute && (() => {
                      const inWorkspace = followedProjects.some(
                        (fp) => fp.id === activeProjectDetail.project.id
                      );
                      return (
                        <button
                          type="button"
                          disabled={togglingFollowId === activeProjectDetail.project.id}
                          onClick={() =>
                            void handleToggleFollowPublic(
                              activeProjectDetail.project,
                              inWorkspace
                            )
                          }
                          className={`inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3.5 text-[13px] font-medium transition-colors ${
                            inWorkspace
                              ? 'bg-md-secondary-container text-md-on-secondary-container'
                              : 'bg-md-primary text-md-on-primary'
                          }`}
                        >
                          {inWorkspace ? (
                            <>
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>In Workspace</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4" aria-hidden="true" />
                              <span>Add to Workspace</span>
                            </>
                          )}
                        </button>
                      );
                    })()}

                  {mode === 'project' && activeProjectDetail && (
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-md-outline bg-md-surface-lowest px-3.5 text-[13px] font-medium text-md-on-surface transition-colors hover:bg-md-surface-container"
                    >
                      {activeProjectDetail.isAdmin ? (
                        <Share2 className="h-4 w-4 text-md-primary" aria-hidden="true" />
                      ) : (
                        <Users className="h-4 w-4 text-md-on-surface-variant" aria-hidden="true" />
                      )}
                      <span>
                        {activeProjectDetail.isAdmin
                          ? 'Share & Members'
                          : `Members (${activeProjectDetail.members.length})`}
                      </span>
                    </button>
                  )}

                  {canAddBookmark && (
                    <button
                      type="button"
                      onClick={() => setAddBookmarkOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-4 text-[13px] font-medium text-md-on-primary transition-opacity hover:opacity-95"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add Bookmark</span>
                    </button>
                  )}
                </div>
              </header>

              {/* Filter Toolbar: Task Filter Pills + Search + Visibility Filter */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                {/* Task Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {mode === 'project' && activeProjectDetail && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(null)}
                        aria-pressed={selectedTaskId === null}
                        className={`inline-flex h-8 items-center rounded-[8px] px-3 text-[12px] font-medium transition-colors ${
                          selectedTaskId === null
                            ? 'bg-md-primary-container text-md-on-primary-container'
                            : 'border border-md-outline-variant bg-md-surface-lowest text-md-on-surface-variant hover:bg-md-surface-low'
                        }`}
                      >
                        All Tasks
                      </button>

                      {activeProjectDetail.tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() =>
                            setSelectedTaskId((curr) =>
                              curr === task.id ? null : task.id
                            )
                          }
                          aria-pressed={selectedTaskId === task.id}
                          className={`inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-[12px] font-medium transition-colors ${
                            selectedTaskId === task.id
                              ? 'bg-md-primary-container text-md-on-primary-container'
                              : 'border border-md-outline-variant bg-md-surface-lowest text-md-on-surface-variant hover:bg-md-surface-low'
                          }`}
                        >
                          <Tag className="h-3 w-3" aria-hidden="true" />
                          <span>{task.name}</span>
                        </button>
                      ))}

                      {activeProjectDetail.canContribute &&
                        (showNewTask ? (
                          <form
                            onSubmit={handleCreateTask}
                            className="inline-flex items-center gap-1"
                          >
                            <input
                              type="text"
                              value={newTaskName}
                              onChange={(e) => setNewTaskName(e.target.value)}
                              placeholder="Task name..."
                              aria-label="New task name"
                              autoFocus
                              className="h-8 w-36 rounded-[8px] border border-md-outline bg-md-surface-lowest px-2.5 text-[12px] text-md-on-surface"
                            />
                            <button
                              type="submit"
                              disabled={creatingTask}
                              className="h-8 rounded-[8px] bg-md-primary px-2.5 text-[12px] font-medium text-md-on-primary"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowNewTask(false)}
                              aria-label="Cancel new task"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant hover:bg-md-surface-container"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowNewTask(true)}
                            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-dashed border-md-outline-variant px-2.5 text-[12px] font-medium text-md-on-surface-variant hover:border-md-primary hover:text-md-primary"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>New Task</span>
                          </button>
                        ))}
                    </>
                  )}
                </div>

                {/* Search + Visibility Filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-md-on-surface-variant"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search titles, insights, domains..."
                      aria-label="Search bookmarks"
                      className="h-8 w-56 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest pl-8 pr-3 text-[12px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
                    />
                  </div>

                  {mode !== 'private' && (
                    <div
                      role="group"
                      aria-label="Filter by bookmark visibility"
                      className="inline-flex rounded-[8px] border border-md-outline-variant bg-md-surface-low p-0.5"
                    >
                      {(
                        [
                          ['all', 'All Visible'],
                          ['private', 'Private'],
                          ['project_level', 'Project-level'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setVisibilityFilter(val)}
                          aria-pressed={visibilityFilter === val}
                          className={`rounded-[6px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            visibilityFilter === val
                              ? 'bg-md-surface-lowest text-md-on-surface shadow-sm'
                              : 'text-md-on-surface-variant hover:text-md-on-surface'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Error Banner (preserves navigation rail) */}
              {cardsError && !loadingCards && (
                <div
                  role="alert"
                  className="mt-5 flex items-center justify-between gap-3 rounded-[12px] bg-md-error-container px-4 py-3 text-[13px] text-md-on-error-container"
                >
                  <span>{cardsError}</span>
                  <button
                    type="button"
                    onClick={() => void loadActiveView()}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-md-surface-lowest px-3 py-1.5 text-[12px] font-semibold text-md-error"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {/* Loading Skeleton Grid (3-4 placeholders) */}
              {loadingCards && (
                <div
                  aria-label="Loading bookmark cards"
                  className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                >
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-56 animate-pulse rounded-[12px] border border-md-outline-variant bg-md-surface-container/60 p-4"
                    />
                  ))}
                </div>
              )}

              {/* Empty State (Airtable-style placeholder card) */}
              {!loadingCards && !cardsError && filteredCards.length === 0 && (
                <div className="mt-8 flex justify-center">
                  <div className="w-full max-w-[460px] rounded-[12px] border border-dashed border-md-outline-variant bg-md-surface-low p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[12px] bg-md-primary-container text-md-primary">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-3 text-[16px] font-semibold text-md-on-surface">
                      {cards.length === 0
                        ? 'No bookmarks in this view yet'
                        : 'No bookmarks match your current filters'}
                    </h2>
                    <p className="mt-1.5 text-[13px] leading-[20px] text-md-on-surface-variant">
                      {cards.length === 0
                        ? 'Click the Queinb Chrome extension icon (or press Alt+Shift+Q) while reading to save your first insight card with its ±5 browsing trail.'
                        : 'Try clearing your search query, Task filter, or visibility filter.'}
                    </p>
                    {cards.length === 0 && canAddBookmark && (
                      <button
                        type="button"
                        onClick={() => setAddBookmarkOpen(true)}
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-4 text-[13px] font-medium text-md-on-primary"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add your first bookmark</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1-3 Column Airtable-Style Card Grid */}
              {!loadingCards && !cardsError && filteredCards.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredCards.map((card) => {
                    const task = activeTasks.find((t) => t.id === card.taskId);
                    const proj =
                      mode !== 'project'
                        ? projects.find((p) => p.id === card.projectId)
                        : undefined;
                    return (
                      <BookmarkCard
                        key={card.id}
                        card={card}
                        taskName={task?.name}
                        projectName={proj?.name}
                        client={client}
                        onOpenDetail={(c, focusInsight) => {
                          setDrawerCard(c);
                          setDrawerFocusInsight(Boolean(focusInsight));
                        }}
                        onDelete={handleRequestDelete}
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* S3: Card Detail & Extended ±5 Context Drawer */}
      <CardDetailDrawer
        card={drawerCard}
        tasks={activeTasks}
        focusInsightOnOpen={drawerFocusInsight}
        client={client}
        onClose={() => setDrawerCard(null)}
        onCardUpdated={handleCardUpdated}
        onDeleteCard={handleRequestDelete}
      />

      {/* S4: Project Sharing & Members Modal */}
      {activeProjectDetail && (
        <ShareProjectModal
          open={shareOpen}
          project={activeProjectDetail.project}
          members={activeProjectDetail.members}
          isAdmin={activeProjectDetail.isAdmin}
          client={client}
          onClose={() => setShareOpen(false)}
          onProjectUpdated={handleProjectUpdated}
          onMembersUpdated={handleMembersUpdated}
        />
      )}

      {/* Add Bookmark Modal */}
      <AddBookmarkModal
        open={addBookmarkOpen}
        themes={themes}
        projects={projects}
        tasks={allTasks}
        defaultProjectId={selectedProjectId}
        client={client}
        onClose={() => setAddBookmarkOpen(false)}
        onCreated={handleCardCreated}
      />

      {/* 8-Second Delete Undo M3 Snackbar */}
      {pendingDelete && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-[10px] bg-md-on-surface px-4 py-3 text-[13px] text-md-surface shadow-[0_12px_32px_rgba(23,25,30,0.22)]"
        >
          <span>
            Deleted &ldquo;{pendingDelete.card.title}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="rounded-[6px] px-2.5 py-1 text-[13px] font-semibold text-accent-saffron hover:bg-white/10"
          >
            Undo
          </button>
        </div>
      )}

      {/* Non-blocking status toast */}
      {toastMessage && !pendingDelete && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 rounded-[10px] bg-md-on-surface px-4 py-2.5 text-[13px] text-md-surface shadow-[0_12px_32px_rgba(23,25,30,0.18)]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
