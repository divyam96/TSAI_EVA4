"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Eye,
  FastForward,
  Layers,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import {
  BookmarkCardView,
  BookmarkVisibility,
  Project,
  ReadingDepth,
  getDefaultBookmarkVisibility,
} from "@queinb/contracts";
import { useHive } from "@/lib/hive-context";

export interface NewBookmarkModalProps {
  open?: boolean;
  project?: Project;
  onClose: () => void;
  onCreated: (card: BookmarkCardView) => void;
}

export function NewBookmarkModal({
  open = true,
  project: defaultProject,
  onClose,
  onCreated,
}: NewBookmarkModalProps) {
  const { client, workspace, showToast } = useHive();

  const contributableProjects = useMemo(() => {
    const list = (workspace?.projects ?? []).filter(
      (p) => p.myRole === "admin" || p.myRole === "member"
    );
    if (defaultProject && !list.some((p) => p.id === defaultProject.id)) {
      return [defaultProject, ...list];
    }
    return list;
  }, [workspace?.projects, defaultProject]);

  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [userInsight, setUserInsight] = useState("");
  const [highlightSnippet, setHighlightSnippet] = useState("");
  const [readingDepth, setReadingDepth] = useState<ReadingDepth>("moderate");
  const [themeId, setThemeId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState<string>("");
  const [visibility, setVisibility] = useState<BookmarkVisibility>("project_level");
  const [manualVisibilityOverride, setManualVisibilityOverride] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [streamLabel, setStreamLabel] = useState<string | null>(null);
  const [partialSummary, setPartialSummary] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const initialProj = defaultProject ?? contributableProjects[0];
    setThemeId(initialProj?.themeId ?? workspace?.themes[0]?.id ?? "");
    setProjectId(initialProj?.id ?? "");
    setTaskId("");
    setManualVisibilityOverride(false);
    setVisibility(
      initialProj ? getDefaultBookmarkVisibility(initialProj.visibility) : "private"
    );
    setFormError(null);
    setStreamLabel(null);
    setPartialSummary(null);
  }, [open, defaultProject, contributableProjects, workspace?.themes]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  const themeProjects = useMemo(
    () => contributableProjects.filter((p) => !themeId || p.themeId === themeId),
    [contributableProjects, themeId]
  );

  const selectedProject = useMemo(
    () => contributableProjects.find((p) => p.id === projectId) ?? defaultProject,
    [contributableProjects, projectId, defaultProject]
  );

  const projectTasks = useMemo(
    () => (workspace?.tasks ?? []).filter((t) => t.projectId === projectId),
    [workspace?.tasks, projectId]
  );

  useEffect(() => {
    if (!selectedProject || manualVisibilityOverride) return;
    setVisibility(getDefaultBookmarkVisibility(selectedProject.visibility));
  }, [selectedProject, manualVisibilityOverride]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmedUrl = url.trim();
    const trimmedTitle = title.trim();

    try {
      new URL(trimmedUrl);
    } catch {
      setFormError("Enter a valid URL starting with https:// or http://.");
      return;
    }
    if (!trimmedTitle || !themeId || !projectId) {
      setFormError("Enter a title and select a Theme & Project hive.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setPartialSummary(null);
    setStreamLabel("Saving bookmark & extracting validated Knowledge Card…");

    try {
      const snippet = highlightSnippet.trim();
      const created = await client.createBookmark(
        {
          url: trimmedUrl,
          title: trimmedTitle,
          userInsight: userInsight.trim(),
          visibility,
          themeId,
          projectId,
          taskId: taskId || null,
          highlights: snippet ? [snippet] : [],
          prunedExcerpt: snippet,
          readingDepth,
        },
        (ev) => {
          setStreamLabel(ev.label);
          if (ev.partialData?.pagePart?.aiSummary) {
            setPartialSummary(ev.partialData.pagePart.aiSummary);
          }
        }
      );

      onCreated(created);
      showToast({ message: `Saved "${created.title}" to your hive.` });
      setUrl("");
      setTitle("");
      setUserInsight("");
      setHighlightSnippet("");
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save bookmark.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => {
          if (!submitting) onClose();
        }}
        className="fixed inset-0 bg-black/40"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-bookmark-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[540px] flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface shadow-m3-3"
      >
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-sm bg-primary-container text-sm font-bold text-primary-on-container"
            >
              ⬡
            </span>
            <div>
              <h2 id="new-bookmark-modal-title" className="text-base font-semibold text-surface-on">
                Save Bookmark to Hive
              </h2>
              <p className="text-[11px] text-surface-variant">
                Instant capture + validated streaming AI Knowledge Card
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close save bookmark modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xs text-surface-variant hover:bg-surface-container hover:text-surface-on"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-5"
        >
          {formError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-sm bg-error-container px-3 py-2.5 text-xs text-error-on-container"
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </span>
              <button
                type="submit"
                className="rounded-xs bg-error px-2.5 py-1 text-[11px] font-semibold text-error-on"
              >
                Retry Save
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-bm-url" className="block text-xs font-semibold text-surface-on">
                Page URL
              </label>
              <input
                id="new-bm-url"
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.org/solar-guide"
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-3 py-2 font-mono text-xs text-surface-on focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor="new-bm-title" className="block text-xs font-semibold text-surface-on">
                Page Title
              </label>
              <input
                id="new-bm-title"
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Article or guide title"
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-3 py-2 text-xs text-surface-on focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="new-bm-insight" className="text-xs font-semibold text-surface-on">
                User Insight
              </label>
              <span className="text-[11px] text-surface-variant">Never overwritten by AI</span>
            </div>
            <div className="mt-1 rounded-r-sm border-l-[2.5px] border-saffron bg-primary-container/35 p-2">
              <textarea
                id="new-bm-insight"
                rows={2}
                maxLength={2000}
                value={userInsight}
                onChange={(e) => setUserInsight(e.target.value)}
                placeholder="Why is this valuable for your hive right now?"
                className="w-full rounded-xs border border-outline-variant bg-surface-lowest px-2.5 py-1.5 text-sm text-surface-on focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-bm-highlight" className="block text-xs font-semibold text-surface-on">
              Highlighted Passage / Pruned Excerpt{" "}
              <span className="font-normal text-surface-variant">(optional)</span>
            </label>
            <textarea
              id="new-bm-highlight"
              rows={2}
              maxLength={2000}
              value={highlightSnippet}
              onChange={(e) => setHighlightSnippet(e.target.value)}
              placeholder="Paste a key quote or high-attention passage…"
              className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-3 py-2 text-xs text-surface-on focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="new-bm-theme" className="block text-xs font-semibold text-surface-on">
                Theme
              </label>
              <select
                id="new-bm-theme"
                value={themeId}
                onChange={(e) => {
                  const nextTheme = e.target.value;
                  setThemeId(nextTheme);
                  const first = contributableProjects.find((p) => p.themeId === nextTheme);
                  setProjectId(first?.id ?? "");
                  setTaskId("");
                }}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-2.5 py-2 text-xs text-surface-on"
              >
                {(workspace?.themes ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-bm-project" className="block text-xs font-semibold text-surface-on">
                Project Hive
              </label>
              <select
                id="new-bm-project"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value);
                  setTaskId("");
                }}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-2.5 py-2 text-xs text-surface-on"
              >
                {themeProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-bm-task" className="block text-xs font-semibold text-surface-on">
                Task <span className="font-normal text-surface-variant">(opt.)</span>
              </label>
              <select
                id="new-bm-task"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-lowest px-2.5 py-2 text-xs text-surface-on"
              >
                <option value="">No specific task</option>
                {projectTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-surface-on">Reading Depth</span>
              <div role="group" aria-label="Reading Depth" className="mt-1.5 flex flex-wrap gap-1.5">
                {(
                  [
                    ["skimmed", "Skimmed", FastForward],
                    ["moderate", "Moderate", Eye],
                    ["deep", "Deep Read", BookOpen],
                  ] as const
                ).map(([val, label, Icon]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={readingDepth === val}
                    onClick={() => setReadingDepth(val)}
                    className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-xs font-medium ${
                      readingDepth === val
                        ? val === "deep"
                          ? "border-turquoise/40 bg-secondary-container font-semibold text-secondary-on-container"
                          : "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                        : "border-outline-variant bg-surface text-surface-variant"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-surface-on">Card Visibility</span>
              <div role="group" aria-label="Card Visibility" className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  aria-pressed={visibility === "project_level"}
                  onClick={() => {
                    setVisibility("project_level");
                    setManualVisibilityOverride(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-xs font-medium ${
                    visibility === "project_level"
                      ? "border-honey-hover bg-primary-container font-semibold text-primary-on-container"
                      : "border-outline-variant bg-surface text-surface-variant"
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span>Project-level</span>
                </button>
                <button
                  type="button"
                  aria-pressed={visibility === "private"}
                  onClick={() => {
                    setVisibility("private");
                    setManualVisibilityOverride(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-xs font-medium ${
                    visibility === "private"
                      ? "border-outline bg-surface-high font-semibold text-surface-on"
                      : "border-outline-variant bg-surface text-surface-variant"
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  <span>Private</span>
                </button>
              </div>
            </div>
          </div>

          {submitting && (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="space-y-2 rounded-sm border border-outline-variant bg-surface-low p-3.5"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-primary-on-container">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary" />
                <span>{streamLabel}</span>
              </div>
              {partialSummary ? (
                <p className="text-xs leading-relaxed text-surface-on">{partialSummary}</p>
              ) : (
                <>
                  <div className="queinb-shimmer h-3.5 w-full rounded-xs" />
                  <div className="queinb-shimmer h-3.5 w-4/5 rounded-xs" />
                </>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-outline-variant pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-9 rounded-sm border border-outline bg-surface px-3.5 text-xs font-medium text-surface-on hover:bg-surface-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-primary px-4 text-xs font-semibold text-primary-on shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{submitting ? "Streaming Card…" : "Save Bookmark"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
