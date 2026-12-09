'use client';

import React, { useEffect, useState } from 'react';
import { Layers, Lock, Plus, X } from 'lucide-react';
import type {
  BookmarkCard,
  BookmarkVisibility,
  Project,
  QueinbApiClient,
  Task,
  Theme,
} from '@queinb/contracts';
import { useQueinbClient } from '@/lib/client/api-client';

export interface AddBookmarkModalProps {
  open: boolean;
  themes: Theme[];
  projects: Project[];
  tasks: Task[];
  defaultProjectId?: string;
  client?: QueinbApiClient;
  onClose: () => void;
  onCreated: (card: BookmarkCard) => void;
}

export function AddBookmarkModal({
  open,
  themes,
  projects,
  tasks,
  defaultProjectId,
  client: clientProp,
  onClose,
  onCreated,
}: AddBookmarkModalProps) {
  const client = useQueinbClient(clientProp);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [userInsight, setUserInsight] = useState('');
  const [projectId, setProjectId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [visibility, setVisibility] = useState<BookmarkVisibility>('private');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const initialProj =
      projects.find((p) => p.id === defaultProjectId) ?? projects[0];
    setUrl('');
    setTitle('');
    setUserInsight('');
    setProjectId(initialProj?.id ?? '');
    setTaskId('');
    setVisibility(
      initialProj && initialProj.visibility !== 'personal'
        ? 'project_level'
        : 'private'
    );
    setError(null);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, defaultProjectId, projects, onClose]);

  if (!open) return null;

  const selectedProject = projects.find((p) => p.id === projectId);
  const projectTasks = tasks.filter((t) => t.projectId === projectId);

  function handleProjectChange(nextProjectId: string) {
    setProjectId(nextProjectId);
    setTaskId('');
    const proj = projects.find((p) => p.id === nextProjectId);
    if (proj) {
      // UEP Section 8 #1: default to project_level on shared projects, private on personal
      setVisibility(proj.visibility === 'personal' ? 'private' : 'project_level');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProject) {
      setError('Select a Project first.');
      return;
    }
    const cleanUrl = url.trim().startsWith('http')
      ? url.trim()
      : `https://${url.trim()}`;
    try {
      new URL(cleanUrl);
    } catch {
      setError('Please enter a valid URL (e.g., https://example.com/article).');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a page title.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await client.createBookmark({
        url: cleanUrl,
        title: title.trim(),
        userInsight: userInsight.trim(),
        themeId: selectedProject.themeId,
        projectId: selectedProject.id,
        taskId: taskId || null,
        visibility,
      });
      onCreated(res.bookmark);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save bookmark. Retry.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Bookmark"
    >
      <div
        className="fixed inset-0 bg-[#17191E]/35"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[520px] rounded-[16px] border border-md-outline-variant bg-md-surface p-6 shadow-[0_12px_32px_rgba(23,25,30,0.12)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-md-on-surface">
            Add Bookmark Card
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add bookmark modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant hover:bg-md-surface-container"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="add-bm-url"
              className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
            >
              Page URL
            </label>
            <input
              id="add-bm-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://linear.app/features"
              className="h-9 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 font-mono text-[13px] text-md-on-surface focus:border-md-primary"
            />
          </div>

          <div>
            <label
              htmlFor="add-bm-title"
              className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
            >
              Title
            </label>
            <input
              id="add-bm-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Linear — Fast Keyboard Onboarding"
              className="h-9 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 text-[13px] text-md-on-surface focus:border-md-primary"
            />
          </div>

          <div>
            <label
              htmlFor="add-bm-insight"
              className="mb-1 block text-[12px] font-semibold uppercase tracking-wide text-md-tertiary"
            >
              User Insight
            </label>
            <textarea
              id="add-bm-insight"
              rows={3}
              value={userInsight}
              onChange={(e) => setUserInsight(e.target.value)}
              placeholder="Why does this resource matter for your project?"
              className="w-full rounded-[8px] border border-md-outline-variant border-l-[2.5px] border-l-accent-saffron bg-md-tertiary-container/40 px-3 py-2 text-[14px] leading-[20px] text-md-on-surface focus:border-md-primary focus:bg-md-surface-lowest"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="add-bm-project"
                className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
              >
                Theme &amp; Project
              </label>
              <select
                id="add-bm-project"
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-2.5 text-[13px] text-md-on-surface"
              >
                {projects.map((p) => {
                  const theme = themes.find((t) => t.id === p.themeId);
                  return (
                    <option key={p.id} value={p.id}>
                      {theme ? `${theme.name} / ` : ''}
                      {p.name}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="add-bm-task"
                className="mb-1 block text-[12px] font-medium text-md-on-surface-variant"
              >
                Task (Optional)
              </label>
              <select
                id="add-bm-task"
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                className="h-9 w-full rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-2.5 text-[13px] text-md-on-surface"
              >
                <option value="">No Task</option>
                {projectTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="mb-1 block text-[12px] font-medium text-md-on-surface-variant">
              Bookmark Entry Visibility
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibility('private')}
                aria-pressed={visibility === 'private'}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border text-[12px] font-medium ${
                  visibility === 'private'
                    ? 'border-md-primary bg-md-surface-high text-md-on-surface'
                    : 'border-md-outline-variant text-md-on-surface-variant'
                }`}
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Private</span>
              </button>
              <button
                type="button"
                onClick={() => setVisibility('project_level')}
                aria-pressed={visibility === 'project_level'}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border text-[12px] font-medium ${
                  visibility === 'project_level'
                    ? 'border-md-primary bg-md-primary-container text-md-on-primary-container'
                    : 'border-md-outline-variant text-md-on-surface-variant'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Project-level</span>
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] bg-md-error-container px-3 py-2 text-[12px] text-md-on-error-container"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[8px] border border-md-outline px-3.5 text-[13px] font-medium text-md-on-surface hover:bg-md-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-4 text-[13px] font-medium text-md-on-primary hover:opacity-95 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Saving…' : 'Save Bookmark'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
