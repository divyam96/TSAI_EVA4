import React, { useEffect, useMemo, useState } from "react";
import {
  BookmarkCardView,
  BookmarkVisibility,
  QueinbApiClient,
  WorkspaceSnapshot,
  getDefaultBookmarkVisibility,
} from "@queinb/contracts";
import {
  CheckCircle2,
  ExternalLink,
  Hexagon,
  Layers,
  Lock,
  PauseCircle,
  Plus,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { evaluateGuardBees } from "../capture/guard-bees";
import { DEFAULT_DASHBOARD_ORIGIN, ResilientExtensionApiClient } from "./api-client";

export interface ActiveTabContext {
  url: string;
  title: string;
  incognito?: boolean;
  highlight?: string;
}

export interface PopupAppProps {
  client?: QueinbApiClient;
  initialTab?: ActiveTabContext;
  dashboardOrigin?: string;
}

const DEFAULT_DEMO_TAB: ActiveTabContext = {
  url: "https://arxiv.org/abs/2511.04421",
  title: "Distributed Pollinator Memory & Attention-Pruned Synthesis",
  incognito: false,
  highlight:
    "Pruning skimmed DOM sections to headings cuts cloud LLM input cost by 68% while keeping raw scroll signals local.",
};

export function PopupApp({
  client: injectedClient,
  initialTab,
  dashboardOrigin = DEFAULT_DASHBOARD_ORIGIN,
}: PopupAppProps) {
  const client = useMemo(
    () => injectedClient ?? new ResilientExtensionApiClient(),
    [injectedClient]
  );

  const [tab, setTab] = useState<ActiveTabContext>(initialTab ?? DEFAULT_DEMO_TAB);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(true);

  // Form state
  const [title, setTitle] = useState<string>((initialTab ?? DEFAULT_DEMO_TAB).title);
  const [url, setUrl] = useState<string>((initialTab ?? DEFAULT_DEMO_TAB).url);
  const [userInsight, setUserInsight] = useState<string>(
    (initialTab ?? DEFAULT_DEMO_TAB).highlight
      ? `"${(initialTab ?? DEFAULT_DEMO_TAB).highlight}" — key signal for our hive pipeline.`
      : ""
  );
  const [selectedThemeId, setSelectedThemeId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [visibility, setVisibility] = useState<BookmarkVisibility>("project_level");

  // Inline Theme / Project creation inside S1
  const [creatingProject, setCreatingProject] = useState<boolean>(false);
  const [newThemeName, setNewThemeName] = useState<string>("");
  const [newProjectName, setNewProjectName] = useState<string>("");

  // Save & stream feedback
  const [saving, setSaving] = useState<boolean>(false);
  const [savedCard, setSavedCard] = useState<BookmarkCardView | null>(null);
  const [streamStatus, setStreamStatus] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Query real Chrome active tab when running inside the extension popup
  useEffect(() => {
    if (initialTab) return;
    const chromeTabs = (globalThis as unknown as { chrome?: typeof chrome }).chrome?.tabs;
    if (chromeTabs?.query) {
      chromeTabs.query({ active: true, currentWindow: true }, (tabs) => {
        const active = tabs?.[0];
        if (active?.url) {
          const nextTab: ActiveTabContext = {
            url: active.url,
            title: active.title || active.url,
            incognito: Boolean(active.incognito),
          };
          setTab(nextTab);
          setUrl(nextTab.url);
          setTitle(nextTab.title);
        }
      });
    }
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    client
      .getWorkspace()
      .then((snap) => {
        if (!active) return;
        setWorkspace(snap);
        const firstProj = snap.projects[0];
        if (firstProj) {
          setSelectedThemeId(firstProj.themeId);
          setSelectedProjectId(firstProj.id);
          setVisibility(getDefaultBookmarkVisibility(firstProj.visibility));
        } else if (snap.themes[0]) {
          setSelectedThemeId(snap.themes[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load hive workspace.");
      });
    return () => {
      active = false;
    };
  }, [client]);

  const selectedProject = useMemo(
    () => workspace?.projects.find((p) => p.id === selectedProjectId) ?? null,
    [workspace, selectedProjectId]
  );

  const projectTasks = useMemo(
    () => workspace?.tasks.filter((t) => t.projectId === selectedProjectId) ?? [],
    [workspace, selectedProjectId]
  );

  const guardDecision = useMemo(
    () =>
      evaluateGuardBees({
        url,
        incognito: tab.incognito,
        settings: workspace?.privacy,
      }),
    [url, tab.incognito, workspace?.privacy]
  );

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedTaskId("");
    const proj = workspace?.projects.find((p) => p.id === projectId);
    if (proj) {
      setSelectedThemeId(proj.themeId);
      setVisibility(getDefaultBookmarkVisibility(proj.visibility));
    }
  };

  const handleToggleCapture = async () => {
    if (!workspace) return;
    const updated = await client.updatePrivacySettings({
      captureEnabled: !workspace.privacy.captureEnabled,
    });
    setWorkspace({ ...workspace, privacy: updated });
  };

  const handleToggleAi = async () => {
    if (!workspace) return;
    const updated = await client.updatePrivacySettings({
      aiEnabled: !workspace.privacy.aiEnabled,
    });
    setWorkspace({ ...workspace, privacy: updated });
  };

  const handleExcludeCurrentDomain = async () => {
    if (!workspace || !guardDecision.domain || guardDecision.domain === "internal") return;
    const nextDomains = Array.from(
      new Set([...workspace.privacy.customExcludedDomains, guardDecision.domain])
    );
    const updated = await client.updatePrivacySettings({
      customExcludedDomains: nextDomains,
    });
    setWorkspace({ ...workspace, privacy: updated });
  };

  const handleCreateInlineProject = async () => {
    if (!workspace || !newProjectName.trim()) return;
    setErrorMsg(null);
    try {
      let themeId = selectedThemeId;
      let nextThemes = workspace.themes;
      if (newThemeName.trim() || !themeId) {
        const createdTheme = await client.createTheme({
          name: newThemeName.trim() || "Research Apiary",
        });
        themeId = createdTheme.id;
        nextThemes = [...nextThemes, createdTheme];
      }
      const createdProj = await client.createProject({
        themeId,
        name: newProjectName.trim(),
        goal: "",
        visibility: "personal",
      });
      setWorkspace({
        ...workspace,
        themes: nextThemes,
        projects: [...workspace.projects, createdProj],
      });
      setSelectedThemeId(themeId);
      setSelectedProjectId(createdProj.id);
      setVisibility(getDefaultBookmarkVisibility(createdProj.visibility));
      setNewThemeName("");
      setNewProjectName("");
      setCreatingProject(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create project.");
    }
  };

  const handleSaveBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !selectedThemeId) {
      setErrorMsg("Select or create a Theme & Project hive first.");
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    setStreamStatus("Saving bookmark & pruning page context on-device…");

    try {
      const card = await client.createBookmark(
        {
          url,
          title: title.trim() || url,
          userInsight,
          visibility,
          themeId: selectedThemeId,
          projectId: selectedProjectId,
          taskId: selectedTaskId || null,
          highlights: tab.highlight ? [tab.highlight] : [],
          prunedExcerpt: tab.highlight || "",
          readingDepth: tab.highlight ? "deep" : "moderate",
        },
        (evt) => {
          setStreamStatus(evt.label);
        }
      );
      setSavedCard(card);
      setStreamStatus("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Retry Save — bookmark failed.");
    } finally {
      setSaving(false);
    }
  };

  const captureActive = workspace?.privacy.captureEnabled ?? true;
  const aiActive = workspace?.privacy.aiEnabled ?? true;

  return (
    <div className="w-[400px] bg-surface text-surface-on p-4 flex flex-col gap-3 border border-outline-variant">
      {/* Top Hive Brand & Live Guard-Bee Status Header */}
      <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-primary-container text-primary-on-container font-semibold">
            <Hexagon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="text-sm font-semibold leading-tight">QueinB</div>
            <div className="text-[11px] text-surface-variant">Saffron Foraging Popover</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleCapture}
            aria-label="Toggle Browsing Capture"
            className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-medium transition ${
              !captureActive
                ? "bg-surface-high text-surface-variant"
                : !guardDecision.allowed
                  ? "bg-primary-container text-primary-on-container"
                  : "bg-secondary-container text-secondary-on-container"
            }`}
          >
            {!captureActive ? (
              <>
                <PauseCircle className="h-3.5 w-3.5" />
                <span>Capture Paused</span>
              </>
            ) : !guardDecision.allowed ? (
              <>
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Excluded</span>
              </>
            ) : (
              <>
                <Radio className="h-3.5 w-3.5" />
                <span>Capturing</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleAi}
            aria-label="Toggle AI Processing"
            className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] font-medium transition ${
              aiActive
                ? "bg-primary-container text-primary-on-container"
                : "bg-surface-high text-surface-variant"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{aiActive ? "AI On" : "AI Paused"}</span>
          </button>
        </div>
      </header>

      {/* FTUE Guard-Bee Privacy Reassurance Card */}
      {welcomeOpen && (
        <section
          aria-label="Guard-Bee Privacy Protection"
          className="rounded-sm bg-surface-low border border-outline-variant p-2.5 text-xs flex items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
            <p className="text-surface-variant leading-relaxed">
              <strong className="text-surface-on">Guard Bees active:</strong> Incognito, Banking &amp;
              Personal Email are never recorded. Raw scroll/cursor attention stays on-device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWelcomeOpen(false)}
            aria-label="Dismiss welcome notice"
            className="text-surface-variant hover:text-surface-on p-0.5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Excluded Domain Warning or One-Click Domain Exclusion */}
      <div className="flex items-center justify-between text-[11px] bg-surface-low rounded-sm px-2.5 py-1.5 border border-outline-variant">
        <span className="font-mono text-surface-variant truncate max-w-[205px]">
          {guardDecision.domain}
          {!guardDecision.allowed && guardDecision.reason
            ? ` (${guardDecision.reason.replace("_", " ")})`
            : ""}
        </span>
        {guardDecision.allowed ? (
          <button
            type="button"
            onClick={handleExcludeCurrentDomain}
            className="text-primary font-medium hover:underline"
          >
            Exclude this domain
          </button>
        ) : (
          <span className="text-primary-on-container font-medium">Not Capturing</span>
        )}
      </div>

      {/* Quick-Bookmark Form */}
      <form onSubmit={handleSaveBookmark} className="flex flex-col gap-2.5">
        <div>
          <label htmlFor="s1-title" className="block text-[11px] font-medium text-surface-variant mb-1">
            Flower (Page Title)
          </label>
          <input
            id="s1-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-sm border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-xs text-surface-on focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="s1-insight" className="block text-[11px] font-medium text-surface-variant mb-1">
            Your Nectar (User Insight — never overwritten by AI)
          </label>
          <textarea
            id="s1-insight"
            rows={2}
            value={userInsight}
            onChange={(e) => setUserInsight(e.target.value)}
            placeholder="Why does this page matter to your research goal?"
            className="w-full rounded-sm border border-outline-variant border-l-[3px] border-l-saffron bg-primary-container/35 px-2.5 py-1.5 text-xs text-surface-on focus:border-primary focus:outline-none"
          />
        </div>

        {/* Project / Hive Selector + Inline Creator */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="s1-project" className="text-[11px] font-medium text-surface-variant">
              Hive (Theme → Project)
            </label>
            <button
              type="button"
              onClick={() => setCreatingProject((v) => !v)}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline"
            >
              <Plus className="h-3 w-3" />
              <span>{creatingProject ? "Cancel" : "New Project"}</span>
            </button>
          </div>

          {creatingProject ? (
            <div className="rounded-sm bg-surface-low border border-outline-variant p-2 flex flex-col gap-1.5">
              <input
                type="text"
                placeholder="New Theme name (optional)"
                value={newThemeName}
                onChange={(e) => setNewThemeName(e.target.value)}
                className="w-full rounded-sm border border-outline-variant bg-surface-lowest px-2 py-1 text-xs"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="New Project name (Personal default)"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="flex-1 rounded-sm border border-outline-variant bg-surface-lowest px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={handleCreateInlineProject}
                  className="rounded-sm bg-primary px-2.5 py-1 text-xs font-medium text-primary-on"
                >
                  Create
                </button>
              </div>
            </div>
          ) : (
            <select
              id="s1-project"
              value={selectedProjectId}
              onChange={(e) => handleSelectProject(e.target.value)}
              className="w-full rounded-sm border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-xs text-surface-on"
            >
              {(workspace?.projects ?? []).map((proj) => {
                const theme = workspace?.themes.find((t) => t.id === proj.themeId);
                return (
                  <option key={proj.id} value={proj.id}>
                    {theme ? `${theme.name} › ` : ""}
                    {proj.name} ({proj.visibility === "personal" ? "Personal" : "Shared"})
                  </option>
                );
              })}
            </select>
          )}
        </div>

        {/* Task + Smart Visibility Row */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="s1-task" className="block text-[11px] font-medium text-surface-variant mb-1">
              Task (Optional)
            </label>
            <select
              id="s1-task"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full rounded-sm border border-outline-variant bg-surface-lowest px-2 py-1.5 text-xs text-surface-on"
            >
              <option value="">No specific task</option>
              {projectTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-surface-variant mb-1">
              Card Visibility
            </span>
            <button
              type="button"
              onClick={() =>
                setVisibility((v) => (v === "project_level" ? "private" : "project_level"))
              }
              aria-label="Toggle Bookmark Visibility"
              className={`w-full inline-flex items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-medium border transition ${
                visibility === "project_level"
                  ? "bg-primary-container text-primary-on-container border-honey-hover"
                  : "bg-surface-high text-surface-variant border-outline-variant"
              }`}
            >
              {visibility === "project_level" ? (
                <>
                  <Layers className="h-3.5 w-3.5" />
                  <span>Project-level</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Private</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-sm bg-error-container text-error-on-container px-2.5 py-1.5 text-xs"
          >
            {errorMsg}
          </div>
        )}

        {saving && streamStatus && (
          <div
            aria-live="polite"
            className="queinb-shimmer rounded-sm px-2.5 py-1.5 text-xs text-primary-on-container font-medium"
          >
            {streamStatus}
          </div>
        )}

        {savedCard && !saving && (
          <div
            role="status"
            className="rounded-sm bg-secondary-container text-secondary-on-container px-2.5 py-2 text-xs flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Saved to {selectedProject?.name ?? "Hive"} (±5 trail attached)
              </span>
            </span>
            <a
              href={`${dashboardOrigin}/projects/${savedCard.projectId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline shrink-0"
            >
              <span>Open Card</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <a
            href={
              selectedProject
                ? `${dashboardOrigin}/projects/${selectedProject.id}`
                : dashboardOrigin
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-sm bg-surface-container px-3 py-2 text-xs font-medium text-surface-on hover:bg-surface-high"
          >
            <span>Open Dashboard</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-on hover:opacity-95 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save Bookmark"}
          </button>
        </div>
      </form>
    </div>
  );
}
