import React, { useEffect, useMemo, useState } from "react";
import {
  BookmarkCardView,
  BookmarkVisibility,
  QueinbApiClient,
  WisdomRibbonSuggestion,
  WorkspaceSnapshot,
  getDefaultBookmarkVisibility,
} from "@queinb/contracts";
import {
  CheckCircle2,
  Compass,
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
import { evaluateGuardBees, type SensitiveDomSignals } from "../capture/guard-bees";
import { DEFAULT_DASHBOARD_ORIGIN, ResilientExtensionApiClient } from "./api-client";

export interface ActiveTabPreview {
  url: string;
  title: string;
  isIncognito?: boolean;
  highlights?: string[];
  prunedExcerpt?: string;
  domSignals?: SensitiveDomSignals;
}

export interface PopupAppProps {
  client?: QueinbApiClient;
  initialTab?: ActiveTabPreview;
  dashboardOrigin?: string;
}

const DEFAULT_DEMO_TAB: ActiveTabPreview = {
  url: "https://solarrooftop.gov.in/grid-battery-sizing-guide",
  title: "5 kW Rooftop Solar & LFP Monsoon Battery Sizing Guide",
  isIncognito: false,
  highlights: [
    "An 8–10 kWh LFP battery covers overnight fans, fridge, and router during monsoon outages.",
  ],
  prunedExcerpt:
    "Comparing hybrid inverters, bi-directional net-metering rules, and rainwater harvesting roof runoff clearance.",
  domSignals: {
    title: "5 kW Rooftop Solar & LFP Monsoon Battery Sizing Guide",
    headings: ["Hybrid Inverter Sizing", "Monsoon Cloud Cover"],
  },
};

function safeHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "internal";
  }
}

export function PopupApp({
  client: injectedClient,
  initialTab,
  dashboardOrigin = DEFAULT_DASHBOARD_ORIGIN,
}: PopupAppProps) {
  const client = useMemo(
    () => injectedClient ?? new ResilientExtensionApiClient(),
    [injectedClient]
  );

  const [tab, setTab] = useState<ActiveTabPreview>(initialTab ?? DEFAULT_DEMO_TAB);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [ribbon, setRibbon] = useState<WisdomRibbonSuggestion | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(true);
  const [allowOnceOverride, setAllowOnceOverride] = useState<boolean>(false);

  // Form state
  const [title, setTitle] = useState<string>((initialTab ?? DEFAULT_DEMO_TAB).title);
  const [url, setUrl] = useState<string>((initialTab ?? DEFAULT_DEMO_TAB).url);
  const [userInsight, setUserInsight] = useState<string>("");
  const [selectedThemeId, setSelectedThemeId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [visibility, setVisibility] = useState<BookmarkVisibility>("project_level");

  // Inline Theme / Project / Task creation
  const [creatingProject, setCreatingProject] = useState<boolean>(false);
  const [newThemeName, setNewThemeName] = useState<string>("");
  const [newProjectName, setNewProjectName] = useState<string>("");

  // Save & stream feedback
  const [saving, setSaving] = useState<boolean>(false);
  const [savedFast, setSavedFast] = useState<boolean>(false);
  const [savedCard, setSavedCard] = useState<BookmarkCardView | null>(null);
  const [streamStatus, setStreamStatus] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Query live Chrome active tab + content-tracker snapshot (highlights + DOM Guard-Bee signals)
  useEffect(() => {
    if (initialTab) return;
    const chromeApi = (globalThis as unknown as { chrome?: typeof chrome }).chrome;
    if (chromeApi?.storage?.local) {
      chromeApi.storage.local.get(["queinb.v3.activeUserId"], (res) => {
        const syncedUser = res?.["queinb.v3.activeUserId"];
        if (typeof syncedUser === "string" && syncedUser && syncedUser !== client.getCurrentUserId()) {
          void client.switchPersona(syncedUser).then(setWorkspace).catch(() => undefined);
        }
      });
    }
    if (chromeApi?.tabs?.query) {
      chromeApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const active = tabs?.[0];
        if (!active?.url) return;
        const baseTab: ActiveTabPreview = {
          url: active.url,
          title: active.title || active.url,
          isIncognito: Boolean(active.incognito),
          domSignals: { title: active.title || "" },
        };
        setTab(baseTab);
        setUrl(baseTab.url);
        setTitle(baseTab.title);

        if (active.id !== undefined && chromeApi.tabs.sendMessage) {
          chromeApi.tabs.sendMessage(
            active.id,
            { type: "QUEINB_GET_TAB_SNAPSHOT" },
            (snap: { highlights?: string[]; domSignals?: SensitiveDomSignals } | undefined) => {
              if (chromeApi.runtime?.lastError || !snap) return;
              setTab((prev) => ({
                ...prev,
                highlights: snap.highlights ?? prev.highlights,
                domSignals: snap.domSignals ?? prev.domSignals,
              }));
            }
          );
        }
      });
    }
  }, [client, initialTab]);

  // Load workspace immediately so Theme/Project/Save work in <50ms, then refine with Comb Organizer & Wisdom Ribbon
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const snap = await client.getWorkspace();
        if (!active) return;
        setWorkspace(snap);

        // Immediately pre-select first accessible project so Save/Create never wait on AI
        const firstProj = snap.projects[0];
        if (firstProj) {
          setSelectedThemeId((cur) => cur || firstProj.themeId);
          setSelectedProjectId((cur) => cur || firstProj.id);
          setVisibility(getDefaultBookmarkVisibility(firstProj.visibility));
        } else if (snap.themes[0]) {
          setSelectedThemeId((cur) => cur || snap.themes[0].id);
        }

        // Non-blocking Comb Organizer & Wisdom Ribbon refinement
        const suggestion = await client.suggestCombAndRibbon({
          url,
          title,
          excerpt: tab.prunedExcerpt ?? "",
        });
        if (!active) return;
        setRibbon(suggestion);

        const matchedProj = snap.projects.find((p) => p.id === suggestion.suggestedProjectId);
        if (matchedProj) {
          setSelectedThemeId(matchedProj.themeId);
          setSelectedProjectId(matchedProj.id);
          setSelectedTaskId(suggestion.suggestedTaskId ?? "");
          setVisibility(getDefaultBookmarkVisibility(matchedProj.visibility));
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Failed to load hive workspace.");
      }
    })();
    return () => {
      active = false;
    };
  }, [client, tab.prunedExcerpt, title, url]);

  const selectedProject = useMemo(
    () => workspace?.projects.find((p) => p.id === selectedProjectId) ?? null,
    [workspace, selectedProjectId]
  );

  const projectTasks = useMemo(
    () => workspace?.tasks.filter((t) => t.projectId === selectedProjectId) ?? [],
    [workspace, selectedProjectId]
  );

  const domain = useMemo(() => safeHostname(url), [url]);

  const guardDecision = useMemo(() => {
    if (!workspace) return { allowed: true, canOverrideOnce: false };
    return evaluateGuardBees({
      url,
      isIncognito: Boolean(tab.isIncognito),
      privacy: workspace.privacy,
      domSignals: tab.domSignals,
      allowOnceOverride,
    });
  }, [allowOnceOverride, tab.domSignals, tab.isIncognito, url, workspace]);

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setSelectedTaskId("");
    const proj = workspace?.projects.find((p) => p.id === projectId);
    if (proj) {
      setSelectedThemeId(proj.themeId);
      setVisibility(getDefaultBookmarkVisibility(proj.visibility));
    }
  };

  const syncPrivacyToServiceWorker = (patch: Record<string, unknown>) => {
    const chromeApi = (globalThis as unknown as { chrome?: typeof chrome }).chrome;
    if (chromeApi?.runtime?.sendMessage) {
      chromeApi.runtime.sendMessage({ type: "QUEINB_SET_PRIVACY", ...patch }, () => undefined);
    }
  };

  const handleToggleCapture = async () => {
    if (!workspace) return;
    const next = !workspace.privacy.captureEnabled;
    const updated = await client.updatePrivacySettings({ captureEnabled: next });
    setWorkspace({ ...workspace, privacy: updated });
    syncPrivacyToServiceWorker({ captureEnabled: next });
  };

  const handleToggleAi = async () => {
    if (!workspace) return;
    const next = !workspace.privacy.aiEnabled;
    const updated = await client.updatePrivacySettings({ aiEnabled: next });
    setWorkspace({ ...workspace, privacy: updated });
    syncPrivacyToServiceWorker({ aiEnabled: next });
  };

  const handleExcludeCurrentDomain = async () => {
    if (!workspace || !domain || domain === "internal") return;
    const nextDomains = Array.from(new Set([...workspace.privacy.customExcludedDomains, domain]));
    const updated = await client.updatePrivacySettings({ customExcludedDomains: nextDomains });
    setWorkspace({ ...workspace, privacy: updated });
    syncPrivacyToServiceWorker({ customExcludedDomains: nextDomains });
  };

  const handleAllowOnce = () => {
    setAllowOnceOverride(true);
    const chromeApi = (globalThis as unknown as { chrome?: typeof chrome }).chrome;
    if (chromeApi?.runtime?.sendMessage) {
      chromeApi.runtime.sendMessage({ type: "QUEINB_ALLOW_ONCE", url }, () => undefined);
    }
  };

  const handleCreateInlineProject = async () => {
    if (!workspace) return;
    if (!newThemeName.trim() && !newProjectName.trim()) {
      setErrorMsg("Enter a new Theme name and/or Project name.");
      return;
    }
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
      const projTitle =
        newProjectName.trim() || `${newThemeName.trim() || "Research"} Hive`;
      const createdProj = await client.createProject({
        themeId,
        name: projTitle,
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

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !selectedThemeId) {
      setErrorMsg("Select or create a Theme & Project hive first.");
      return;
    }

    // Flush active browsing trail to backend before bookmark creation when in Chrome
    const chromeApi = (globalThis as unknown as { chrome?: typeof chrome }).chrome;
    if (chromeApi?.runtime?.sendMessage) {
      chromeApi.runtime.sendMessage({ type: "QUEINB_FLUSH_SYNC" }, () => undefined);
    }

    setErrorMsg(null);
    setSavedFast(true);
    setSaving(true);
    setStreamStatus("Extracting Knowledge Card in the background…");

    void client
      .createBookmark(
        {
          url,
          title: title.trim() || url,
          userInsight: userInsight.trim(),
          visibility,
          themeId: selectedThemeId,
          projectId: selectedProjectId,
          taskId: selectedTaskId || null,
          highlights: tab.highlights ?? [],
          prunedExcerpt: tab.prunedExcerpt ?? "",
          readingDepth: (tab.highlights?.length ?? 0) > 0 ? "deep" : "moderate",
        },
        (evt) => setStreamStatus(evt.label)
      )
      .then((card) => {
        setSavedCard(card);
        setStreamStatus("");
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : "Retry Save — bookmark failed.");
      })
      .finally(() => {
        setSaving(false);
      });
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
            <div className="text-[11px] text-surface-variant">Worker-Bee Popover · v3</div>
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

      {/* Fail-Closed Intent-Aware Guard Bee Banner */}
      {!guardDecision.allowed && guardDecision.reason === "intent_sensitive_ask_once" && (
        <div
          role="alert"
          className="rounded-sm border border-honey-hover bg-primary-container px-3 py-2 text-xs text-primary-on-container flex items-center justify-between gap-2"
        >
          <span>
            <strong>Guard Bees paused this page</strong> (
            {guardDecision.matchedSignal ?? "sensitive signal"}). Nothing left your browser.
          </span>
          <button
            type="button"
            onClick={handleAllowOnce}
            className="shrink-0 rounded-sm bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-on hover:opacity-95"
          >
            Capture anyway?
          </button>
        </div>
      )}

      {/* FTUE Guard-Bee Privacy Reassurance Card */}
      {welcomeOpen && (
        <section
          aria-label="Guard-Bee Privacy Protection"
          className="rounded-sm bg-surface-low border border-outline-variant p-2.5 text-xs flex items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
            <p className="text-surface-variant leading-relaxed">
              <strong className="text-surface-on">Two-Layer Guard Bees active:</strong> Incognito,
              Banking, Email &amp; sensitive portals stay strictly on-device.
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

      {/* Single-Line Wisdom Ribbon (v3) */}
      {ribbon && (
        <div
          data-testid="wisdom-ribbon"
          className="flex items-center gap-2 rounded-sm border border-honey-hover/70 bg-surface-low px-2.5 py-1.5 text-[11px]"
        >
          <Compass className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="truncate">
            <span className="font-semibold text-surface-on">
              {ribbon.objectiveAlignment === "strong"
                ? "Objective: Strong"
                : ribbon.objectiveAlignment === "moderate"
                  ? "Objective: Partial"
                  : "Exploratory Detour"}
            </span>
            <span className="text-surface-variant"> · {ribbon.objectiveLabel}</span>
            {ribbon.latentThemeLabel && (
              <span className="ml-1 font-medium text-tertiary">
                · Theme: {ribbon.latentThemeLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Domain Status + One-Click Exclude */}
      <div className="flex items-center justify-between text-[11px] bg-surface-low rounded-sm px-2.5 py-1.5 border border-outline-variant">
        <span className="font-mono text-surface-variant truncate max-w-[215px]">
          {domain}
          {!guardDecision.allowed && guardDecision.reason
            ? ` (${guardDecision.reason.replace(/_/g, " ")})`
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

      {/* Quick-Bookmark Form with Comb Organizer */}
      <form onSubmit={handleSaveBookmark} className="flex flex-col gap-2.5">
        <div>
          <label
            htmlFor="s1-title"
            className="block text-[11px] font-medium text-surface-variant mb-1"
          >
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
          <label
            htmlFor="s1-insight"
            className="block text-[11px] font-medium text-surface-variant mb-1"
          >
            Your User Insight (never overwritten by AI)
          </label>
          <textarea
            id="s1-insight"
            rows={2}
            value={userInsight}
            onChange={(e) => setUserInsight(e.target.value)}
            placeholder="Why does this nectar matter to our hive?"
            className="w-full rounded-sm border border-outline-variant border-l-[3px] border-l-saffron bg-primary-container/35 px-2.5 py-1.5 text-xs text-surface-on focus:border-primary focus:outline-none"
          />
        </div>

        {/* Comb Organizer Pre-filled Hive Selector + Inline Creator */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="s1-project" className="text-[11px] font-medium text-surface-variant">
              Comb Organizer (Theme › Project)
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

          {ribbon?.combReason && !creatingProject && (
            <p className="mb-1 truncate text-[10px] text-tertiary">{ribbon.combReason}</p>
          )}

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
            <label
              htmlFor="s1-task"
              className="block text-[11px] font-medium text-surface-variant mb-1"
            >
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

        {savedFast && (
          <div
            role="status"
            className="rounded-sm bg-secondary-container text-secondary-on-container px-2.5 py-2 text-xs flex items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {savedCard
                  ? `Saved to ${selectedProject?.name ?? "Hive"} (±5 + Local Wisdom attached)`
                  : "Bookmark saved in <1s — extracting Knowledge Card in the background."}
              </span>
            </span>
            {savedCard && (
              <a
                href={`${dashboardOrigin}/projects/${savedCard.projectId}?tab=cards`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold underline shrink-0"
              >
                <span>Open Card</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {saving && streamStatus && (
          <div
            aria-live="polite"
            className="queinb-shimmer rounded-sm px-2.5 py-1.5 text-[11px] text-primary-on-container font-medium"
          >
            {streamStatus}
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
            className="flex-1 rounded-sm bg-primary px-4 py-2 text-xs font-semibold text-primary-on hover:opacity-95"
          >
            {savedCard ? "Saved to Hive!" : "Save Bookmark"}
          </button>
        </div>

        {workspace && (
          <div className="text-[10px] text-surface-variant text-right">
            Signed in as <strong className="text-surface-on">{workspace.currentUser.displayName}</strong>
          </div>
        )}
      </form>
    </div>
  );
}
