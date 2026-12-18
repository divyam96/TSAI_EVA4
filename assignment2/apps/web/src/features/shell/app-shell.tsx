"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Download,
  Globe,
  Lock,
  LogIn,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PauseCircle,
  Plus,
  Settings,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { ProjectVisibility } from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";
import { HiveSnackbar } from "./hive-snackbar";

export interface AppShellProps {
  children: React.ReactNode;
  activeProjectId?: string;
  activeQuickView?: "all" | "private" | "settings";
}

function RailProjectVisibilityBadge({ visibility }: { visibility: ProjectVisibility }) {
  if (visibility === "personal") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-surface-high px-1.5 py-0.5 text-[10px] font-medium text-surface-variant">
        <User className="h-2.5 w-2.5" aria-hidden="true" />
        <span>Personal</span>
      </span>
    );
  }
  if (visibility === "private_group") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-secondary-container px-1.5 py-0.5 text-[10px] font-medium text-secondary-on-container">
        <Users className="h-2.5 w-2.5" aria-hidden="true" />
        <span>Email Group</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-tertiary-container px-1.5 py-0.5 text-[10px] font-medium text-tertiary-on-container">
      <Globe className="h-2.5 w-2.5" aria-hidden="true" />
      <span>Public</span>
    </span>
  );
}

export function AppShell({
  children,
  activeProjectId,
  activeQuickView,
}: AppShellProps) {
  const router = useRouter();
  const {
    client,
    workspace,
    loadingWorkspace,
    workspaceError,
    refreshWorkspace,
    switchPersona,
    darkMode,
    toggleDarkMode,
    extensionDetected,
    installBannerDismissed,
    dismissInstallBanner,
    showToast,
  } = useHive();

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [collapsedThemes, setCollapsedThemes] = useState<Record<string, boolean>>({});

  // Inline + New Theme state
  const [showNewThemeForm, setShowNewThemeForm] = useState(false);
  const [newThemeName, setNewThemeName] = useState("");
  const [themeFormError, setThemeFormError] = useState<string | null>(null);
  const [creatingTheme, setCreatingTheme] = useState(false);

  // Inline + New Project state
  const [newProjectThemeId, setNewProjectThemeId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectGoal, setNewProjectGoal] = useState("");
  const [newProjectVisibility, setNewProjectVisibility] =
    useState<ProjectVisibility>("personal");
  const [projectFormError, setProjectFormError] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);

  const toggleThemeCollapse = (themeId: string) => {
    setCollapsedThemes((prev) => ({
      ...prev,
      [themeId]: !prev[themeId],
    }));
  };

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newThemeName.trim();
    if (!trimmed) {
      setThemeFormError("Enter a theme name.");
      return;
    }
    setCreatingTheme(true);
    setThemeFormError(null);
    try {
      const created = await client.createTheme({ name: trimmed });
      await refreshWorkspace();
      setNewThemeName("");
      setShowNewThemeForm(false);
      showToast({ message: `Created theme "${created.name}".` });
    } catch (err) {
      setThemeFormError(err instanceof Error ? err.message : "Could not create theme.");
    } finally {
      setCreatingTheme(false);
    }
  };

  const openNewProjectForm = (themeId?: string) => {
    const fallbackTheme = themeId ?? workspace?.themes[0]?.id ?? null;
    if (!fallbackTheme) {
      setShowNewThemeForm(true);
      setThemeFormError("Create a Theme first to hold your Project hive.");
      return;
    }
    setNewProjectThemeId(fallbackTheme);
    setNewProjectName("");
    setNewProjectGoal("");
    setNewProjectVisibility("personal");
    setProjectFormError(null);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectThemeId) return;
    const trimmed = newProjectName.trim();
    if (!trimmed) {
      setProjectFormError("Enter a project hive name.");
      return;
    }
    setCreatingProject(true);
    setProjectFormError(null);
    try {
      const created = await client.createProject({
        themeId: newProjectThemeId,
        name: trimmed,
        goal: newProjectGoal.trim(),
        visibility: newProjectVisibility,
      });
      await refreshWorkspace();
      setNewProjectThemeId(null);
      setNewProjectName("");
      setNewProjectGoal("");
      showToast({ message: `Created project "${created.name}".` });
      router.push(`/projects/${created.id}`);
    } catch (err) {
      setProjectFormError(
        err instanceof Error ? err.message : "Could not create project."
      );
    } finally {
      setCreatingProject(false);
    }
  };

  const privacy = workspace?.privacy;
  const aiQuotaReached =
    privacy !== undefined && privacy.dailyAiUsed >= privacy.dailyAiLimit;

  return (
    <div className="flex min-h-screen bg-surface text-surface-on">
      {/* Left 260px Lokta-Parchment Navigation Rail */}
      <nav
        aria-label="Hive Workspace Navigation"
        className={`shrink-0 border-r border-outline-variant bg-surface-low transition-all duration-200 ${
          railCollapsed ? "w-14" : "w-[260px]"
        }`}
      >
        <div className="sticky top-0 flex h-screen flex-col overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-outline-variant px-3.5 py-3.5">
            {!railCollapsed ? (
              <Link
                href="/"
                className="flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-primary-container text-lg font-bold text-primary-on-container"
                >
                  ⬡
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold leading-tight text-surface-on">
                    QueinB
                  </div>
                  <div className="truncate text-[11px] text-surface-variant">
                    Research Hive
                  </div>
                </div>
              </Link>
            ) : (
              <Link
                href="/"
                aria-label="QueinB Research Hive"
                className="mx-auto flex h-8 w-8 items-center justify-center rounded-sm bg-primary-container text-base font-bold text-primary-on-container"
              >
                ⬡
              </Link>
            )}

            <div className="flex items-center gap-1">
              {!railCollapsed && (
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  title={
                    darkMode
                      ? "Switch to Lokta Light mode"
                      : "Switch to Butter-Lamp Obsidian dark mode"
                  }
                  aria-label={
                    darkMode
                      ? "Switch to Lokta Light"
                      : "Switch to Butter-Lamp Obsidian"
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-surface-variant transition-colors hover:bg-surface-container hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {darkMode ? (
                    <Sun className="h-4 w-4 text-saffron" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setRailCollapsed((prev) => !prev)}
                aria-label={
                  railCollapsed ? "Expand navigation rail" : "Collapse navigation rail"
                }
                className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-surface-variant transition-colors hover:bg-surface-container hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {railCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {!railCollapsed && (
            <div className="flex flex-1 flex-col gap-4 p-3">
              {/* Worker Bee Persona Switcher */}
              <div className="rounded-sm border border-outline-variant bg-surface p-2.5">
                {workspace ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-primary-container text-xs font-semibold text-primary-on-container">
                        {workspace.currentUser.avatarInitials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-surface-on">
                          {workspace.currentUser.displayName}
                        </div>
                        <div className="truncate text-[11px] text-surface-variant">
                          {workspace.currentUser.tagline || workspace.currentUser.email}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2">
                      <label
                        htmlFor="worker-bee-persona-select"
                        className="block text-[10px] font-semibold uppercase tracking-wider text-surface-variant"
                      >
                        Worker Bee Persona
                      </label>
                      <select
                        id="worker-bee-persona-select"
                        aria-label="Worker Bee Persona"
                        value={workspace.currentUser.id}
                        onChange={(e) => void switchPersona(e.target.value)}
                        className="mt-1 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {workspace.availablePersonas.map((persona) => (
                          <option key={persona.id} value={persona.id}>
                            {persona.displayName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-outline-variant/60 pt-1.5 text-[11px]">
                      <span className="text-surface-variant">
                        {darkMode ? "Butter-Lamp Obsidian" : "Lokta Light"}
                      </span>
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-1 font-medium text-tertiary hover:underline"
                      >
                        <LogIn className="h-3 w-3" aria-hidden="true" />
                        <span>Sign in</span>
                      </Link>
                    </div>
                  </>
                ) : loadingWorkspace ? (
                  <div className="space-y-2" aria-busy="true">
                    <div className="queinb-shimmer h-7 rounded-xs" />
                    <div className="queinb-shimmer h-6 rounded-xs" />
                  </div>
                ) : (
                  <div className="text-xs text-error">
                    <p>{workspaceError || "Workspace unavailable."}</p>
                    <button
                      type="button"
                      onClick={() => void refreshWorkspace()}
                      className="mt-1 font-semibold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
              </div>

              {/* Live Capture & AI Status Summary Pill -> /settings (S5) */}
              <Link
                href="/settings"
                className={`group flex flex-col gap-1.5 rounded-sm border px-2.5 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  activeQuickView === "settings"
                    ? "border-honey-hover bg-primary-container text-primary-on-container"
                    : "border-outline-variant bg-surface hover:border-honey-hover"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-surface-on">
                    <Settings className="h-3.5 w-3.5 text-surface-variant" aria-hidden="true" />
                    <span>Capture & AI Guard Bees</span>
                  </span>
                  {privacy && (
                    <span className="font-mono text-[10px] text-surface-variant">
                      {privacy.dailyAiUsed}/{privacy.dailyAiLimit}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {privacy?.captureEnabled ?? true ? (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-secondary-container px-2 py-0.5 text-[11px] font-medium text-secondary-on-container">
                      <span
                        className="h-1.5 w-1.5 rounded-pill bg-secondary"
                        aria-hidden="true"
                      />
                      <span>Capturing</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
                      <PauseCircle className="h-3 w-3" aria-hidden="true" />
                      <span>Capture Paused</span>
                    </span>
                  )}

                  {aiQuotaReached ? (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
                      <PauseCircle className="h-3 w-3" aria-hidden="true" />
                      <span>Daily AI limit reached</span>
                    </span>
                  ) : privacy?.aiEnabled ?? true ? (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-primary-container px-2 py-0.5 text-[11px] font-medium text-primary-on-container">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      <span>AI On</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
                      <PauseCircle className="h-3 w-3" aria-hidden="true" />
                      <span>AI Paused</span>
                    </span>
                  )}
                </div>
              </Link>

              {/* Quick Views */}
              <div>
                <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-surface-variant">
                  Quick Views
                </div>
                <div className="space-y-0.5">
                  <Link
                    href="/"
                    className={`flex items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs transition-colors ${
                      activeQuickView === "all" && !activeProjectId
                        ? "bg-primary-container font-semibold text-primary-on-container"
                        : "font-medium text-surface-on hover:bg-surface-container"
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>All My Bookmarks</span>
                  </Link>

                  <Link
                    href="/?view=private"
                    className={`flex items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs transition-colors ${
                      activeQuickView === "private" && !activeProjectId
                        ? "bg-primary-container font-semibold text-primary-on-container"
                        : "font-medium text-surface-on hover:bg-surface-container"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Private Only</span>
                  </Link>
                </div>
              </div>

              {/* Collapsible Themes (Apiaries) -> Projects (Hives) Tree */}
              <div className="flex-1">
                <div className="flex items-center justify-between px-2 pb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-variant">
                    Themes & Hives
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewThemeForm((prev) => !prev);
                        setThemeFormError(null);
                      }}
                      className="inline-flex items-center gap-0.5 rounded-xs px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>New Theme</span>
                    </button>
                  </div>
                </div>

                {showNewThemeForm && (
                  <form
                    onSubmit={(e) => void handleCreateTheme(e)}
                    className="mb-2.5 rounded-sm border border-outline-variant bg-surface p-2.5"
                  >
                    <label
                      htmlFor="rail-new-theme-name"
                      className="block text-[11px] font-semibold text-surface-on"
                    >
                      New Theme (Apiary)
                    </label>
                    <input
                      id="rail-new-theme-name"
                      type="text"
                      value={newThemeName}
                      onChange={(e) => setNewThemeName(e.target.value)}
                      placeholder="e.g., Distributed Agents"
                      maxLength={80}
                      className="mt-1 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on focus:border-primary focus:outline-none"
                    />
                    {themeFormError && (
                      <p className="mt-1 text-[11px] text-error">{themeFormError}</p>
                    )}
                    <div className="mt-2 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewThemeForm(false);
                          setThemeFormError(null);
                        }}
                        className="rounded-xs px-2 py-1 text-[11px] font-medium text-surface-variant hover:bg-surface-container"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={creatingTheme}
                        className="rounded-xs bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-on disabled:opacity-50"
                      >
                        {creatingTheme ? "Creating…" : "Create Theme"}
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5">
                  {workspace?.themes.map((theme) => {
                    const themeProjects = workspace.projects.filter(
                      (p) => p.themeId === theme.id
                    );
                    const isCollapsed = Boolean(collapsedThemes[theme.id]);

                    return (
                      <div key={theme.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-1 px-1.5">
                          <button
                            type="button"
                            onClick={() => toggleThemeCollapse(theme.id)}
                            aria-expanded={!isCollapsed}
                            className="flex min-w-0 flex-1 items-center gap-1 rounded-xs py-1 text-left text-xs font-semibold text-surface-on hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {isCollapsed ? (
                              <ChevronRight
                                className="h-3.5 w-3.5 shrink-0 text-surface-variant"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-3.5 w-3.5 shrink-0 text-surface-variant"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">{theme.name}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openNewProjectForm(theme.id)}
                            title={`New Project in ${theme.name}`}
                            aria-label={`New Project in ${theme.name}`}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs text-surface-variant hover:bg-surface-container hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {!isCollapsed && (
                          <div className="space-y-1 pl-3">
                            {themeProjects.map((proj) => {
                              const isActive = proj.id === activeProjectId;
                              return (
                                <Link
                                  key={proj.id}
                                  href={`/projects/${proj.id}`}
                                  aria-current={isActive ? "page" : undefined}
                                  className={`flex items-center justify-between gap-1.5 rounded-sm px-2.5 py-1.5 text-xs transition-colors ${
                                    isActive
                                      ? "bg-primary-container font-semibold text-primary-on-container"
                                      : "text-surface-on hover:bg-surface-container"
                                  }`}
                                >
                                  <span className="truncate">{proj.name}</span>
                                  <RailProjectVisibilityBadge visibility={proj.visibility} />
                                </Link>
                              );
                            })}

                            {themeProjects.length === 0 && (
                              <div className="px-2.5 py-1 text-[11px] italic text-surface-variant">
                                No projects yet
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Global + New Project button & Inline Form */}
                <div className="mt-3 pt-2">
                  {newProjectThemeId ? (
                    <form
                      onSubmit={(e) => void handleCreateProject(e)}
                      className="rounded-sm border border-outline-variant bg-surface p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-surface-on">
                          New Project (Hive)
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-surface-variant">
                          <User className="h-2.5 w-2.5" aria-hidden="true" />
                          Defaults Personal
                        </span>
                      </div>

                      <label
                        htmlFor="rail-new-project-theme"
                        className="mt-2 block text-[10px] font-medium text-surface-variant"
                      >
                        Theme
                      </label>
                      <select
                        id="rail-new-project-theme"
                        value={newProjectThemeId}
                        onChange={(e) => setNewProjectThemeId(e.target.value)}
                        className="mt-0.5 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on"
                      >
                        {workspace?.themes.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>

                      <label
                        htmlFor="rail-new-project-name"
                        className="mt-2 block text-[10px] font-medium text-surface-variant"
                      >
                        Project Name
                      </label>
                      <input
                        id="rail-new-project-name"
                        type="text"
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        placeholder="e.g., Memory Synthesis"
                        maxLength={100}
                        className="mt-0.5 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on focus:border-primary focus:outline-none"
                      />

                      <label
                        htmlFor="rail-new-project-goal"
                        className="mt-2 block text-[10px] font-medium text-surface-variant"
                      >
                        Research Goal (optional)
                      </label>
                      <input
                        id="rail-new-project-goal"
                        type="text"
                        value={newProjectGoal}
                        onChange={(e) => setNewProjectGoal(e.target.value)}
                        placeholder="What is this hive trying to understand?"
                        maxLength={300}
                        className="mt-0.5 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on focus:border-primary focus:outline-none"
                      />

                      <label
                        htmlFor="rail-new-project-visibility"
                        className="mt-2 block text-[10px] font-medium text-surface-variant"
                      >
                        Visibility
                      </label>
                      <select
                        id="rail-new-project-visibility"
                        value={newProjectVisibility}
                        onChange={(e) =>
                          setNewProjectVisibility(e.target.value as ProjectVisibility)
                        }
                        className="mt-0.5 w-full rounded-xs border border-outline-variant bg-surface-lowest px-2 py-1 text-xs text-surface-on"
                      >
                        <option value="personal">Personal (Private to you)</option>
                        <option value="private_group">Private (Email Groups)</option>
                        <option value="public">Public (Read-Only link)</option>
                      </select>

                      {projectFormError && (
                        <p className="mt-1 text-[11px] text-error">{projectFormError}</p>
                      )}

                      <div className="mt-2.5 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setNewProjectThemeId(null);
                            setProjectFormError(null);
                          }}
                          className="rounded-xs px-2 py-1 text-[11px] font-medium text-surface-variant hover:bg-surface-container"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={creatingProject}
                          className="rounded-xs bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-on disabled:opacity-50"
                        >
                          {creatingProject ? "Creating…" : "Create Project"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openNewProjectForm()}
                      className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-outline bg-surface/60 px-3 py-1.5 text-xs font-medium text-surface-variant transition-colors hover:border-primary hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+ New Project</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Right Column: Extension Install Prompt Banner + Pure White Main Canvas */}
      <div className="flex min-w-0 flex-1 flex-col bg-surface">
        {!extensionDetected && !installBannerDismissed && (
          <div
            role="region"
            aria-label="Chrome Extension Install Prompt"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-primary-container/60 px-6 py-2.5 text-xs text-surface-on"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-primary-container font-semibold text-primary-on-container">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p className="leading-relaxed">
                <span className="font-semibold">Install the QueinB Chrome Extension</span>{" "}
                for sub-10s in-flow bookmarking, on-device attention pruning, and{" "}
                <span className="font-mono text-[11px]">±5</span> foraging trails — raw
                scroll and cursor telemetry never leaves your browser.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="rounded-xs bg-primary-container px-2.5 py-1 font-semibold text-primary-on-container hover:opacity-90"
              >
                Guard-Bee Privacy
              </Link>
              <button
                type="button"
                onClick={dismissInstallBanner}
                aria-label="Dismiss extension install prompt"
                className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-surface-variant transition-colors hover:bg-surface-container hover:text-surface-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 bg-surface">
          {children}
        </main>
      </div>

      {/* Bottom-left M3 Snackbar with 8s Undo recovery */}
      <HiveSnackbar />
    </div>
  );
}
