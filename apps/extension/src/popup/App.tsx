import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ExternalLink,
  Layers,
  Lock,
  LogIn,
  Pause,
  Plus,
  Settings,
  ShieldOff,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  HttpQueinbApiClient,
  QueinbApiError,
  type BookmarkVisibility,
  type CreateBookmarkRequest,
  type CreateBookmarkResponse,
  type ExclusionReason,
  type Project,
  type QueinbApiClient,
  type Task,
  type Theme,
} from '@queinb/contracts';
import type {
  ActiveTabSnapshot,
  CaptureStateSnapshot,
  ExtensionRuntimeMessage,
  SaveBookmarkBackgroundResult,
} from '../shared/messages';
import { DEFAULT_API_BASE_URL, type ExtensionSettings } from '../shared/storage';

export interface PopupInitialState {
  settings: ExtensionSettings;
  activeTab: ActiveTabSnapshot;
  recentEventsCount?: number;
  initialHighlight?: string;
}

export interface PopupAppProps {
  apiClient?: QueinbApiClient;
  initialState?: PopupInitialState;
  onOpenUrl?: (url: string) => void;
  onToggleCapture?: (enabled: boolean) => Promise<void> | void;
  onExcludeDomain?: (domain: string) => Promise<void> | void;
  onSaveBookmark?: (
    payload: Omit<CreateBookmarkRequest, 'recentEvents' | 'anchorEventId'>
  ) => Promise<SaveBookmarkBackgroundResult>;
}

function getDefaultVisibilityForProject(project?: Project): BookmarkVisibility {
  if (!project) return 'private';
  // UEP.md Section 8 #1: shared projects default to project_level; personal projects default to private
  return project.visibility === 'personal' ? 'private' : 'project_level';
}

function formatExclusionLabel(reason: ExclusionReason): string {
  switch (reason) {
    case 'incognito':
      return 'Excluded (Incognito)';
    case 'banking':
      return 'Excluded (Banking)';
    case 'personal_email':
      return 'Excluded (Personal Email)';
    case 'custom':
      return 'Excluded (Custom Domain)';
    case 'non_http':
      return 'Excluded (Browser Page)';
    default:
      return 'Excluded';
  }
}

async function sendRuntimeMessage<T>(
  message: ExtensionRuntimeMessage
): Promise<T | null> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return null;
  }
  try {
    return (await chrome.runtime.sendMessage(message)) as T;
  } catch {
    return null;
  }
}

function openExternalUrl(url: string, onOpenUrl?: (url: string) => void): void {
  if (onOpenUrl) {
    onOpenUrl(url);
    return;
  }
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
    void chrome.tabs.create({ url });
  } else if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function App({
  apiClient: injectedClient,
  initialState,
  onOpenUrl,
  onToggleCapture,
  onExcludeDomain,
  onSaveBookmark,
}: PopupAppProps) {
  const [settings, setSettings] = useState<ExtensionSettings>(
    initialState?.settings ?? {
      captureEnabled: true,
      customExcludedDomains: [],
      apiBaseUrl: DEFAULT_API_BASE_URL,
      authToken: null,
      ftueDismissed: true,
    }
  );
  const [activeTab, setActiveTab] = useState<ActiveTabSnapshot>(
    initialState?.activeTab ?? {
      url: '',
      title: '',
      isIncognito: false,
      excluded: false,
      exclusionReason: null,
      domain: '',
    }
  );

  const [showFtue, setShowFtue] = useState<boolean>(
    initialState ? !initialState.settings.ftueDismissed : false
  );

  // Workspace data
  const [themes, setThemes] = useState<Theme[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<
    'checking' | 'authenticated' | 'unauthenticated'
  >('checking');
  const [authReloadKey, setAuthReloadKey] = useState(0);

  // Bookmark form state
  const [title, setTitle] = useState<string>(initialState?.activeTab.title ?? '');
  const [userInsight, setUserInsight] = useState<string>(
    initialState?.initialHighlight ?? initialState?.activeTab.selectedText ?? ''
  );
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    initialState?.settings.lastThemeId ?? ''
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialState?.settings.lastProjectId ?? ''
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [visibility, setVisibility] = useState<BookmarkVisibility>('private');
  const [visibilityOverridden, setVisibilityOverridden] = useState<boolean>(false);

  // Inline "+ Create new" inputs
  const [creatingTheme, setCreatingTheme] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  // Save state (non-blocking confirmation + retry recovery)
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<{
    bookmarkId?: string;
    projectId: string;
    attachedBeforeCount: number;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [domainExcludedNotice, setDomainExcludedNotice] = useState<string | null>(null);

  const apiClient = useMemo<QueinbApiClient>(() => {
    if (injectedClient) return injectedClient;
    return new HttpQueinbApiClient({
      baseUrl: settings.apiBaseUrl,
      getAuthToken: () => settings.authToken,
    });
  }, [injectedClient, settings.apiBaseUrl, settings.authToken]);

  // Hydrate live capture state from Chrome background worker if not injected
  useEffect(() => {
    if (initialState) return;
    let active = true;
    void sendRuntimeMessage<CaptureStateSnapshot>({ type: 'GET_CAPTURE_STATE' }).then(
      (snapshot) => {
        if (!active || !snapshot) return;
        setSettings(snapshot.settings);
        setShowFtue(!snapshot.settings.ftueDismissed);
        setActiveTab(snapshot.activeTab);
        setTitle(snapshot.activeTab.title);
        const quote =
          snapshot.pendingHighlight?.text || snapshot.activeTab.selectedText || '';
        if (quote) {
          setUserInsight(quote);
        }
        if (snapshot.settings.lastThemeId) {
          setSelectedThemeId(snapshot.settings.lastThemeId);
        }
        if (snapshot.settings.lastProjectId) {
          setSelectedProjectId(snapshot.settings.lastProjectId);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [initialState]);

  // Load Themes, Projects, Tasks via C2 QueinbApiClient
  useEffect(() => {
    let active = true;
    setLoadingWorkspace(true);
    setWorkspaceError(null);

    void apiClient
      .getWorkspaces()
      .then((ws) => {
        if (!active) return;
        setAuthStatus('authenticated');
        setThemes(ws.themes);
        setProjects(ws.projects);
        setTasks(ws.tasks);

        const defaultTheme =
          ws.themes.find((t) => t.id === (selectedThemeId || settings.lastThemeId)) ??
          ws.themes[0];
        const nextThemeId = defaultTheme?.id ?? '';
        setSelectedThemeId(nextThemeId);

        const themeProjects = ws.projects.filter((p) => p.themeId === nextThemeId);
        const defaultProject =
          themeProjects.find(
            (p) => p.id === (selectedProjectId || settings.lastProjectId)
          ) ?? themeProjects[0];
        const nextProjectId = defaultProject?.id ?? '';
        setSelectedProjectId(nextProjectId);
        setVisibility(getDefaultVisibilityForProject(defaultProject));
        setVisibilityOverridden(false);
        setLoadingWorkspace(false);
      })
      .catch((err) => {
        if (!active) return;
        if (
          (err instanceof QueinbApiError && err.status === 401) ||
          (err instanceof Error && /sign in required|unauthorized/i.test(err.message))
        ) {
          setAuthStatus('unauthenticated');
          setLoadingWorkspace(false);
          return;
        }
        setAuthStatus('authenticated');
        setWorkspaceError(
          err instanceof Error ? err.message : 'Unable to load workspaces'
        );
        setLoadingWorkspace(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiClient, authReloadKey]);

  const filteredProjects = useMemo(
    () => projects.filter((p) => p.themeId === selectedThemeId),
    [projects, selectedThemeId]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId),
    [projects, selectedProjectId]
  );

  const filteredTasks = useMemo(
    () => tasks.filter((t) => t.projectId === selectedProjectId),
    [tasks, selectedProjectId]
  );

  // When selected project changes, update default visibility per UEP Section 8 #1
  const handleSelectTheme = (themeId: string) => {
    setSelectedThemeId(themeId);
    const matchingProjects = projects.filter((p) => p.themeId === themeId);
    const firstProj = matchingProjects[0];
    setSelectedProjectId(firstProj?.id ?? '');
    setSelectedTaskId('');
    setVisibility(getDefaultVisibilityForProject(firstProj));
    setVisibilityOverridden(false);
    setInlineError(null);
  };

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedTaskId('');
    const proj = projects.find((p) => p.id === projectId);
    setVisibility(getDefaultVisibilityForProject(proj));
    setVisibilityOverridden(false);
    setInlineError(null);
  };

  const handleToggleCapture = async () => {
    const nextEnabled = !settings.captureEnabled;
    setSettings((prev) => ({ ...prev, captureEnabled: nextEnabled }));
    if (onToggleCapture) {
      await onToggleCapture(nextEnabled);
    } else {
      await sendRuntimeMessage({
        type: 'SET_CAPTURE_ENABLED',
        payload: { enabled: nextEnabled },
      });
    }
  };

  const handleExcludeCurrentDomain = async () => {
    if (!activeTab.domain || activeTab.excluded) return;
    const domain = activeTab.domain;
    setActiveTab((prev) => ({
      ...prev,
      excluded: true,
      exclusionReason: 'custom',
    }));
    setSettings((prev) => ({
      ...prev,
      customExcludedDomains: Array.from(
        new Set([...prev.customExcludedDomains, domain])
      ),
    }));
    setDomainExcludedNotice(`${domain} added to excluded domains.`);

    if (onExcludeDomain) {
      await onExcludeDomain(domain);
    } else {
      await sendRuntimeMessage({
        type: 'EXCLUDE_DOMAIN',
        payload: { domain },
      });
    }
  };

  const handleDismissFtue = async () => {
    setShowFtue(false);
    setSettings((prev) => ({ ...prev, ftueDismissed: true }));
    await sendRuntimeMessage({ type: 'DISMISS_FTUE' });
  };

  const handleCreateTheme = async () => {
    const trimmed = newThemeName.trim();
    if (!trimmed) {
      setInlineError('Enter a Theme name.');
      return;
    }
    setInlineError(null);
    try {
      const created = await apiClient.createTheme(trimmed);
      setThemes((prev) => [...prev, created]);
      setSelectedThemeId(created.id);
      setSelectedProjectId('');
      setSelectedTaskId('');
      setNewThemeName('');
      setCreatingTheme(false);
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Failed to create theme');
    }
  };

  const handleCreateProject = async () => {
    const trimmed = newProjectName.trim();
    if (!selectedThemeId) {
      setInlineError('Create or select a Theme first.');
      return;
    }
    if (!trimmed) {
      setInlineError('Enter a Project name.');
      return;
    }
    setInlineError(null);
    try {
      const created = await apiClient.createProject({
        themeId: selectedThemeId,
        name: trimmed,
        visibility: 'personal',
      });
      setProjects((prev) => [...prev, created]);
      setSelectedProjectId(created.id);
      setSelectedTaskId('');
      setVisibility(getDefaultVisibilityForProject(created));
      setVisibilityOverridden(false);
      setNewProjectName('');
      setCreatingProject(false);
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Failed to create project');
    }
  };

  const handleCreateTask = async () => {
    const trimmed = newTaskName.trim();
    if (!selectedProjectId) {
      setInlineError('Select a Project first.');
      return;
    }
    if (!trimmed) {
      setInlineError('Enter a Task name.');
      return;
    }
    setInlineError(null);
    try {
      const created = await apiClient.createTask({
        projectId: selectedProjectId,
        name: trimmed,
      });
      setTasks((prev) => [...prev, created]);
      setSelectedTaskId(created.id);
      setNewTaskName('');
      setCreatingTask(false);
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Failed to create task');
    }
  };

  const handleSaveBookmark = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaveError(null);
    setInlineError(null);

    if (!activeTab.url) {
      setSaveError('No webpage URL detected on the active tab.');
      return;
    }
    if (!selectedThemeId || !selectedProjectId) {
      setInlineError('Select or create both a Theme and a Project before saving.');
      return;
    }

    const payload: Omit<CreateBookmarkRequest, 'recentEvents' | 'anchorEventId'> = {
      url: activeTab.url,
      title: title.trim() || activeTab.title || activeTab.domain || activeTab.url,
      userInsight: userInsight.trim(),
      themeId: selectedThemeId,
      projectId: selectedProjectId,
      taskId: selectedTaskId || null,
      visibility,
    };

    setSaving(true);

    try {
      let result: SaveBookmarkBackgroundResult | null = null;
      if (onSaveBookmark) {
        result = await onSaveBookmark(payload);
      } else if (injectedClient) {
        const res: CreateBookmarkResponse = await injectedClient.createBookmark(payload);
        result = {
          ok: true,
          queued: false,
          result: res,
          attachedBeforeCount: res.contextWindow.beforeEvents.length,
          anchorEventId: res.bookmark.anchorEventId ?? null,
        };
      } else {
        result = await sendRuntimeMessage<SaveBookmarkBackgroundResult>({
          type: 'SAVE_BOOKMARK_BACKGROUND',
          payload,
        });
      }

      if (!result || !result.ok) {
        throw new Error(result?.error ?? 'Could not save bookmark. Please retry.');
      }

      setSaveSuccess({
        bookmarkId: result.result?.bookmark.id,
        projectId: selectedProjectId,
        attachedBeforeCount: result.attachedBeforeCount,
      });
    } catch (err) {
      // UEP State Matrix: preserve form text intact and show Retry Save banner
      setSaveError(
        err instanceof Error ? err.message : 'Save failed. Your note is preserved.'
      );
    } finally {
      setSaving(false);
    }
  };

  const dashboardUrl = `${settings.apiBaseUrl.replace(/\/$/, '')}${
    saveSuccess?.projectId ? `/projects/${saveSuccess.projectId}` : ''
  }`;
  const settingsUrl = `${settings.apiBaseUrl.replace(/\/$/, '')}/settings`;

  // Determine status pill state
  const statusKind: 'capturing' | 'paused' | 'excluded' = !settings.captureEnabled
    ? 'paused'
    : activeTab.excluded
      ? 'excluded'
      : 'capturing';

  const loginUrl = `${settings.apiBaseUrl.replace(/\/$/, '')}/login`;

  if (authStatus === 'checking') {
    return (
      <div className="w-[400px] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] p-6 flex items-center justify-center">
        <p className="text-[13px] text-[var(--md-sys-color-on-surface-variant)]">
          Checking session…
        </p>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <div className="w-[400px] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
              <circle cx="12" cy="3.6" r="1.8" fill="var(--queinb-accent-saffron)" />
              <path
                d="M12 6.8L18.5 10.5V17.9L12 21.6L5.5 17.9V10.5L12 6.8Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="14.2" r="2.1" fill="currentColor" />
            </svg>
          </div>
          <span className="text-[16px] font-semibold tracking-tight">Queinb</span>
        </div>

        <div className="rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4 flex flex-col gap-2.5">
          <h1 className="text-[15px] font-semibold text-[var(--md-sys-color-on-surface)]">
            Sign in required
          </h1>
          <p className="text-[12px] leading-[18px] text-[var(--md-sys-color-on-surface-variant)]">
            Sign in to your Queinb account in the dashboard to view and save bookmarks.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openExternalUrl(loginUrl, onOpenUrl)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] hover:opacity-95 transition-opacity"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign in</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthStatus('checking');
                setAuthReloadKey((k) => k + 1);
              }}
              className="rounded-lg border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] px-3 py-2 text-[12px] font-medium text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container)]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[400px] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] p-4 flex flex-col gap-3">
      {/* Header: Brand + Live Status Pill + Capture Switch + Settings/Dashboard */}
      <header className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--md-sys-color-outline-variant)]">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-6 h-6 rounded-md bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-primary)] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
              <circle cx="12" cy="3.6" r="1.8" fill="var(--queinb-accent-saffron)" />
              <path
                d="M12 6.8L18.5 10.5V17.9L12 21.6L5.5 17.9V10.5L12 6.8Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="14.2" r="2.1" fill="currentColor" />
            </svg>
          </div>
          <span className="text-[16px] font-semibold tracking-tight">Queinb</span>

          {/* Live Capture Status Pill (UI_GUIDELINES 2.1) */}
          {statusKind === 'capturing' && (
            <span
              role="status"
              aria-label="Capture status: Capturing"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: '#16A36E' }}
                aria-hidden="true"
              />
              Capturing
            </span>
          )}
          {statusKind === 'paused' && (
            <span
              role="status"
              aria-label="Capture status: Capture Paused"
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
            >
              <Pause className="w-3 h-3" aria-hidden="true" />
              Capture Paused
            </span>
          )}
          {statusKind === 'excluded' && (
            <span
              role="status"
              aria-label={`Capture status: ${formatExclusionLabel(activeTab.exclusionReason)}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] truncate"
            >
              <ShieldOff className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {formatExclusionLabel(activeTab.exclusionReason)}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Capture On/Off Toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={settings.captureEnabled}
            aria-label="Toggle browsing capture"
            onClick={() => void handleToggleCapture()}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              settings.captureEnabled
                ? 'bg-[var(--md-sys-color-secondary)]'
                : 'bg-[var(--md-sys-color-outline)]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                settings.captureEnabled ? 'translate-x-4' : 'translate-x-1'
              }`}
            />
          </button>

          <button
            type="button"
            aria-label="Capture and Privacy Settings"
            title="Capture & Privacy Settings"
            onClick={() => openExternalUrl(settingsUrl, onOpenUrl)}
            className="p-1.5 rounded-lg text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* FTUE Welcome Card (UEP Section 2) */}
      {showFtue && (
        <section
          aria-label="Welcome to Queinb"
          className="rounded-xl p-3 bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)] flex flex-col gap-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--md-sys-color-on-surface)]">
              <Sparkles className="w-4 h-4 text-[var(--md-sys-color-primary)]" />
              Welcome to Queinb
            </div>
            <button
              type="button"
              onClick={() => void handleDismissFtue()}
              className="text-[12px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
            >
              Got it
            </button>
          </div>
          <p className="text-[12px] leading-[18px] text-[var(--md-sys-color-on-surface-variant)]">
            Queinb captures continuous browsing partitions in the background so every
            bookmark preserves its ±5 research trail.{' '}
            <strong className="text-[var(--md-sys-color-on-surface)]">
              Incognito, Banking, and Personal Email
            </strong>{' '}
            are excluded automatically by default.
          </p>
        </section>
      )}

      {/* Current Page Card + 1-click Exclude Domain */}
      <section className="rounded-lg p-2.5 bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)] flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              aria-label="Page title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Page title"
              className="w-full bg-transparent text-[14px] font-semibold text-[var(--md-sys-color-on-surface)] focus:outline-none truncate"
            />
            <p className="font-mono text-[11px] leading-[14px] text-[var(--md-sys-color-on-surface-variant)] truncate mt-0.5">
              {activeTab.domain || activeTab.url || 'No active webpage'}
            </p>
          </div>
          {!activeTab.excluded && activeTab.domain && (
            <button
              type="button"
              onClick={() => void handleExcludeCurrentDomain()}
              className="shrink-0 px-2.5 py-1 rounded-lg border border-[var(--md-sys-color-outline)] text-[11px] font-medium text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
            >
              Exclude this domain
            </button>
          )}
        </div>

        {domainExcludedNotice && (
          <p className="text-[11px] text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)] px-2 py-1 rounded">
            {domainExcludedNotice}
          </p>
        )}

        {activeTab.excluded && (
          <p className="text-[11px] leading-[16px] text-[var(--md-sys-color-on-primary-container)] bg-[var(--md-sys-color-primary-container)] px-2 py-1.5 rounded-md">
            Browsing capture is disabled on this page ({formatExclusionLabel(activeTab.exclusionReason)}). No browsing events are recorded.
          </p>
        )}
      </section>

      {/* Main Bookmark Form */}
      <form onSubmit={(e) => void handleSaveBookmark(e)} className="flex flex-col gap-3">
        {/* User Insight Textarea (Warm Saffron editorial accent) */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="queinb-user-insight"
            className="text-[12px] font-medium text-[var(--md-sys-color-tertiary)] flex items-center justify-between"
          >
            <span>User Insight</span>
            <span className="text-[11px] font-normal text-[var(--md-sys-color-on-surface-variant)]">
              Displayed on your Bookmark Card
            </span>
          </label>
          <textarea
            id="queinb-user-insight"
            rows={3}
            value={userInsight}
            onChange={(e) => setUserInsight(e.target.value)}
            placeholder="Why does this page matter? Jot a takeaway or question..."
            className="w-full rounded-lg px-3 py-2 text-[14px] leading-[20px] text-[var(--md-sys-color-on-surface)] bg-[var(--md-sys-color-tertiary-container)]/60 border border-[var(--md-sys-color-outline-variant)] border-l-[3px] border-l-[var(--queinb-accent-saffron)] placeholder:text-[var(--md-sys-color-on-surface-variant)] resize-none"
          />
        </div>

        {/* Workspace Error or Empty State */}
        {workspaceError && (
          <div className="rounded-lg p-2.5 bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] text-[12px] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{workspaceError}</span>
          </div>
        )}

        {!loadingWorkspace && themes.length === 0 && !creatingTheme && (
          <div className="rounded-lg p-2.5 bg-[var(--md-sys-color-surface-container-low)] border border-[var(--md-sys-color-outline-variant)] text-[12px] text-[var(--md-sys-color-on-surface-variant)] flex items-center justify-between gap-2">
            <span>No Theme yet. Create your first Theme &amp; Project inline.</span>
            <button
              type="button"
              onClick={() => setCreatingTheme(true)}
              className="shrink-0 text-[12px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
            >
              + Create Theme
            </button>
          </div>
        )}

        {/* Theme & Project Selectors with Inline "+ Create new" */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Theme */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="queinb-theme-select"
                className="text-[12px] font-medium text-[var(--md-sys-color-on-surface-variant)]"
              >
                Theme *
              </label>
              <button
                type="button"
                onClick={() => setCreatingTheme((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                <Plus className="w-3 h-3" />
                Create new
              </button>
            </div>
            {creatingTheme ? (
              <div className="flex gap-1">
                <input
                  type="text"
                  aria-label="New theme name"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  placeholder="Theme name"
                  className="w-full rounded-lg px-2 py-1.5 text-[12px] border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-lowest)]"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateTheme()}
                  className="px-2 py-1.5 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-[12px] font-medium"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                id="queinb-theme-select"
                aria-label="Theme"
                value={selectedThemeId}
                onChange={(e) => handleSelectTheme(e.target.value)}
                disabled={loadingWorkspace}
                className="w-full rounded-lg px-2.5 py-1.5 text-[13px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)]"
              >
                <option value="">Select theme...</option>
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Project */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="queinb-project-select"
                className="text-[12px] font-medium text-[var(--md-sys-color-on-surface-variant)]"
              >
                Project *
              </label>
              <button
                type="button"
                onClick={() => setCreatingProject((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                <Plus className="w-3 h-3" />
                Create new
              </button>
            </div>
            {creatingProject ? (
              <div className="flex gap-1">
                <input
                  type="text"
                  aria-label="New project name"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Project name"
                  className="w-full rounded-lg px-2 py-1.5 text-[12px] border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-lowest)]"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateProject()}
                  className="px-2 py-1.5 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-[12px] font-medium"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                id="queinb-project-select"
                aria-label="Project"
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
                disabled={loadingWorkspace || !selectedThemeId}
                className="w-full rounded-lg px-2.5 py-1.5 text-[13px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)]"
              >
                <option value="">Select project...</option>
                {filteredProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Optional Task Selector with Inline "+ Create new" */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="queinb-task-select"
              className="text-[12px] font-medium text-[var(--md-sys-color-on-surface-variant)]"
            >
              Task (optional)
            </label>
            {selectedProjectId && (
              <button
                type="button"
                onClick={() => setCreatingTask((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--md-sys-color-primary)] hover:underline"
              >
                <Plus className="w-3 h-3" />
                Create new
              </button>
            )}
          </div>
          {creatingTask ? (
            <div className="flex gap-1.5">
              <input
                type="text"
                aria-label="New task name"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                placeholder="Task name"
                className="w-full rounded-lg px-2.5 py-1.5 text-[12px] border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface-container-lowest)]"
              />
              <button
                type="button"
                onClick={() => void handleCreateTask()}
                className="px-3 py-1.5 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-[12px] font-medium"
              >
                Add
              </button>
            </div>
          ) : (
            <select
              id="queinb-task-select"
              aria-label="Task"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              disabled={!selectedProjectId}
              className="w-full rounded-lg px-2.5 py-1.5 text-[13px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-on-surface)]"
            >
              <option value="">No specific task</option>
              {filteredTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Bookmark Entry Visibility Toggle (Private vs Project-level) */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex flex-col">
            <span className="text-[12px] font-medium text-[var(--md-sys-color-on-surface-variant)]">
              Card Visibility
            </span>
            <span className="text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
              {selectedProject
                ? selectedProject.visibility === 'personal'
                  ? 'Personal project · defaults to Private'
                  : `Shared project · defaults to Project-level${
                      visibilityOverridden ? ' (overridden)' : ''
                    }`
                : 'Choose who sees this bookmark'}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Bookmark visibility"
            className="inline-flex rounded-lg p-0.5 bg-[var(--md-sys-color-surface-container)] border border-[var(--md-sys-color-outline-variant)]"
          >
            <button
              type="button"
              role="radio"
              aria-checked={visibility === 'private'}
              onClick={() => {
                setVisibility('private');
                setVisibilityOverridden(true);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                visibility === 'private'
                  ? 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)] shadow-sm'
                  : 'text-[var(--md-sys-color-on-surface-variant)]'
              }`}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              Private
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={visibility === 'project_level'}
              onClick={() => {
                setVisibility('project_level');
                setVisibilityOverridden(true);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                visibility === 'project_level'
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] shadow-sm'
                  : 'text-[var(--md-sys-color-on-surface-variant)]'
              }`}
            >
              <Users className="w-3 h-3" aria-hidden="true" />
              Project-level
            </button>
          </div>
        </div>

        {/* Inline Validation Error */}
        {inlineError && (
          <p
            role="alert"
            className="text-[12px] text-[var(--md-sys-color-on-error-container)] bg-[var(--md-sys-color-error-container)] px-2.5 py-1.5 rounded-lg"
          >
            {inlineError}
          </p>
        )}

        {/* Save Error + Retry Banner (UEP State Matrix) */}
        {saveError && (
          <div
            role="alert"
            className="rounded-lg p-2.5 bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] text-[12px] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-[var(--md-sys-color-error)]" />
              <span className="truncate">{saveError}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleSaveBookmark()}
              className="shrink-0 px-2.5 py-1 rounded-md bg-[var(--md-sys-color-error)] text-[var(--md-sys-color-on-error)] text-[11px] font-medium"
            >
              Retry Save
            </button>
          </div>
        )}

        {/* Non-blocking Confirmation Banner */}
        {saveSuccess && (
          <div
            role="status"
            className="rounded-lg p-2.5 bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] text-[12px] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>
                Bookmark saved! ({saveSuccess.attachedBeforeCount} prior events linked)
              </span>
            </div>
            <button
              type="button"
              onClick={() => openExternalUrl(dashboardUrl, onOpenUrl)}
              className="shrink-0 font-semibold underline"
            >
              Open Card
            </button>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={saving || activeTab.excluded}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] text-[13px] font-medium hover:opacity-95 disabled:opacity-40 transition-opacity"
          >
            <BookmarkPlus className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Bookmark'}
          </button>

          <button
            type="button"
            onClick={() => openExternalUrl(dashboardUrl, onOpenUrl)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-[12px] font-medium hover:opacity-95 transition-opacity"
          >
            <Layers className="w-3.5 h-3.5" />
            Open Dashboard
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </form>
    </div>
  );
}

export default App;
