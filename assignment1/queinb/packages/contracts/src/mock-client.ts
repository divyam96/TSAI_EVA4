import {
  formatShortTrailSummary,
  type BookmarkCard,
  type BookmarkEntry,
  type BrowsingEvent,
  type ContextWindow,
  type ExclusionSettings,
  type Project,
  type ProjectMember,
  type ProjectRole,
  type ProjectVisibility,
  type Task,
  type Theme,
  type UserProfile,
} from './domain.js';
import {
  QueinbApiError,
  type BatchEventsResponse,
  type CreateBookmarkRequest,
  type CreateBookmarkResponse,
  type ExplorePublicResponse,
  type ProjectCardsResponse,
  type QueinbApiClient,
  type UpdateBookmarkRequest,
  type UpdateExclusionsRequest,
  type WorkspacesResponse,
} from './api.js';
import { isValidDomainPattern, normalizeDomainPattern } from './bridge.js';

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project'
  );
}

/**
 * Stateful in-memory implementation of QueinbApiClient (Contract C2)
 * enforcing all V1 PDP & UEP RBAC, visibility, and ±5 context-window rules.
 */
export class MockQueinbApiClient implements QueinbApiClient {
  private currentUser: UserProfile;
  private users: Map<string, UserProfile> = new Map();
  private themes: Theme[] = [];
  private projects: Project[] = [];
  private tasks: Task[] = [];
  private members: ProjectMember[] = [];
  private events: BrowsingEvent[] = [];
  private bookmarks: BookmarkEntry[] = [];
  private exclusions: Map<string, ExclusionSettings> = new Map();
  private followedProjects: Map<string, Set<string>> = new Map();
  private seq = 100;

  constructor(options: { seed?: boolean; currentUser?: UserProfile } = {}) {
    const defaultUser: UserProfile = options.currentUser ?? {
      id: 'user_divyam',
      email: 'divyam@queinb.app',
      displayName: 'Divyam',
    };
    this.currentUser = defaultUser;
    this.users.set(defaultUser.id, defaultUser);

    if (options.seed !== false) {
      this.seedData();
    }
  }

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}_${this.seq}`;
  }

  public setCurrentUser(user: UserProfile): void {
    this.currentUser = user;
    this.users.set(user.id, user);
  }

  private seedData(): void {
    const alice: UserProfile = {
      id: 'user_alice',
      email: 'alice@queinb.app',
      displayName: 'Alice Chen',
    };
    const viewer: UserProfile = {
      id: 'user_viewer',
      email: 'guest@example.com',
      displayName: 'Guest Viewer',
    };
    this.users.set(alice.id, alice);
    this.users.set(viewer.id, viewer);

    const now = Date.now();
    const iso = (offsetMin: number) =>
      new Date(now + offsetMin * 60_000).toISOString();

    this.themes = [
      { id: 'theme_1', ownerId: this.currentUser.id, name: 'Product Research', createdAt: iso(-500) },
      { id: 'theme_2', ownerId: this.currentUser.id, name: 'Engineering Systems', createdAt: iso(-400) },
      { id: 'theme_3', ownerId: alice.id, name: 'UX Patterns', createdAt: iso(-350) },
    ];

    this.projects = [
      {
        id: 'proj_personal',
        themeId: 'theme_1',
        name: 'Competitive Landscape',
        slug: 'competitive-landscape',
        visibility: 'personal',
        createdBy: this.currentUser.id,
        createdAt: iso(-300),
      },
      {
        id: 'proj_shared',
        themeId: 'theme_1',
        name: 'Q3 Pricing & Onboarding',
        slug: 'q3-pricing-onboarding',
        visibility: 'private_group',
        createdBy: this.currentUser.id,
        createdAt: iso(-250),
      },
      {
        id: 'proj_public',
        themeId: 'theme_2',
        name: 'Browser Extension Patterns',
        slug: 'browser-extension-patterns',
        visibility: 'public',
        createdBy: this.currentUser.id,
        createdAt: iso(-200),
      },
      {
        id: 'proj_public_alice',
        themeId: 'theme_3',
        name: 'Design Systems & Card Grids',
        slug: 'design-systems-card-grids',
        visibility: 'public',
        createdBy: alice.id,
        createdAt: iso(-180),
      },
    ];

    this.members = [
      {
        id: 'mem_1',
        projectId: 'proj_personal',
        userId: this.currentUser.id,
        email: this.currentUser.email,
        displayName: this.currentUser.displayName,
        role: 'admin',
        invitedAt: iso(-300),
      },
      {
        id: 'mem_2',
        projectId: 'proj_shared',
        userId: this.currentUser.id,
        email: this.currentUser.email,
        displayName: this.currentUser.displayName,
        role: 'admin',
        invitedAt: iso(-250),
      },
      {
        id: 'mem_3',
        projectId: 'proj_shared',
        userId: alice.id,
        email: alice.email,
        displayName: alice.displayName,
        role: 'member',
        invitedAt: iso(-240),
      },
      {
        id: 'mem_4',
        projectId: 'proj_public',
        userId: this.currentUser.id,
        email: this.currentUser.email,
        displayName: this.currentUser.displayName,
        role: 'admin',
        invitedAt: iso(-200),
      },
      {
        id: 'mem_5',
        projectId: 'proj_public_alice',
        userId: alice.id,
        email: alice.email,
        displayName: alice.displayName,
        role: 'admin',
        invitedAt: iso(-180),
      },
    ];

    this.tasks = [
      { id: 'task_1', projectId: 'proj_shared', name: 'Tier Benchmarks', createdAt: iso(-220) },
      { id: 'task_2', projectId: 'proj_shared', name: 'FTUE Teardowns', createdAt: iso(-210) },
      { id: 'task_3', projectId: 'proj_public', name: 'MV3 Service Workers', createdAt: iso(-190) },
    ];

    // Seed 13 chronological events for currentUser so ±5 + "Browse more" works immediately
    const sampleSites = [
      ['news.ycombinator.com', 'Hacker News — Research Tools Thread'],
      ['linear.app', 'Linear — Pricing & Teams'],
      ['notion.so', 'Notion — Workspace Cards Guide'],
      ['airtable.com', 'Airtable — Interface Designer Cards'],
      ['stripe.com', 'Stripe Docs — Usage Pricing'],
      ['raycast.com', 'Raycast — Pro Plan Breakdown'],
      ['figma.com', 'Figma — Collaborative Design Pricing'],
      ['arc.net', 'Arc Browser — Spaces & Folders'],
      ['developer.chrome.com', 'Chrome MV3 — Service Worker Lifecycle'],
      ['m3.material.io', 'Material Design 3 — Color System'],
      ['web.dev', 'Web.dev — Core Web Vitals'],
      ['github.com', 'GitHub — CRXJS Vite Plugin'],
      ['supabase.com', 'Supabase — Row Level Security Guide'],
    ];

    this.events = sampleSites.map(([domain, title], idx) => ({
      id: `evt_${idx + 1}`,
      userId: this.currentUser.id,
      domain,
      url: `https://${domain}/article-${idx + 1}`,
      title,
      startedAt: iso(-120 + idx * 8),
      endedAt: iso(-120 + idx * 8 + 5),
      dwellMs: (2 + (idx % 4)) * 60_000,
      highlights:
        idx === 6 ? ['Transparent seat-based pricing with free viewers'] : [],
      pageExcerpt: `Captured reading engagement on ${title}.`,
    }));

    this.bookmarks = [
      {
        id: 'bm_1',
        creatorId: this.currentUser.id,
        creatorEmail: this.currentUser.email,
        creatorName: this.currentUser.displayName,
        url: 'https://figma.com/article-7',
        title: 'Figma — Collaborative Design Pricing',
        userInsight:
          'Strong benchmark for Q3: free read-only viewers drive organic sharing while editors pay per seat.',
        visibility: 'project_level',
        themeId: 'theme_1',
        projectId: 'proj_shared',
        taskId: 'task_1',
        anchorEventId: 'evt_7',
        createdAt: iso(-72),
        updatedAt: iso(-72),
      },
      {
        id: 'bm_2',
        creatorId: alice.id,
        creatorEmail: alice.email,
        creatorName: alice.displayName,
        url: 'https://linear.app/features',
        title: 'Linear — Fast Keyboard Onboarding',
        userInsight:
          'Notice how onboarding completes in under 30 seconds without forcing workspace configuration upfront.',
        visibility: 'project_level',
        themeId: 'theme_1',
        projectId: 'proj_shared',
        taskId: 'task_2',
        anchorEventId: null,
        createdAt: iso(-60),
        updatedAt: iso(-60),
      },
      {
        id: 'bm_3',
        creatorId: this.currentUser.id,
        creatorEmail: this.currentUser.email,
        creatorName: this.currentUser.displayName,
        url: 'https://airtable.com/article-4',
        title: 'Airtable — Interface Designer Cards',
        userInsight:
          'Private note: good spacing reference for 3-column card density on wide screens.',
        visibility: 'private',
        themeId: 'theme_1',
        projectId: 'proj_shared',
        taskId: 'task_2',
        anchorEventId: 'evt_4',
        createdAt: iso(-90),
        updatedAt: iso(-90),
      },
      {
        id: 'bm_4',
        creatorId: this.currentUser.id,
        creatorEmail: this.currentUser.email,
        creatorName: this.currentUser.displayName,
        url: 'https://developer.chrome.com/article-9',
        title: 'Chrome MV3 — Service Worker Lifecycle',
        userInsight:
          'Keep event partitions flushed to chrome.storage.local before idle suspension so no dwell interval is lost.',
        visibility: 'project_level',
        themeId: 'theme_2',
        projectId: 'proj_public',
        taskId: 'task_3',
        anchorEventId: 'evt_9',
        createdAt: iso(-50),
        updatedAt: iso(-50),
      },
      {
        id: 'bm_5',
        creatorId: alice.id,
        creatorEmail: alice.email,
        creatorName: alice.displayName,
        url: 'https://m3.material.io/styles/color/overview',
        title: 'Material Design 3 — Tonal Color System',
        userInsight:
          'Using 90% pure white surfaces with 2% warm accents keeps dense knowledge cards calm and scannable.',
        visibility: 'project_level',
        themeId: 'theme_3',
        projectId: 'proj_public_alice',
        taskId: null,
        anchorEventId: null,
        createdAt: iso(-40),
        updatedAt: iso(-40),
      },
    ];

    this.exclusions.set(this.currentUser.id, {
      captureEnabled: true,
      builtInCategories: ['incognito', 'banking', 'personal_email'],
      customExcludedDomains: ['intranet.local'],
    });
  }

  private getMember(projectId: string, user: UserProfile): ProjectMember | undefined {
    return this.members.find(
      (m) =>
        m.projectId === projectId &&
        (m.userId === user.id || m.email.toLowerCase() === user.email.toLowerCase())
    );
  }

  private isProjectAdmin(project: Project, user: UserProfile): boolean {
    if (project.createdBy === user.id) return true;
    const mem = this.getMember(project.id, user);
    return mem?.role === 'admin';
  }

  private canViewProject(project: Project, user: UserProfile): boolean {
    if (project.visibility === 'public') return true;
    if (project.createdBy === user.id) return true;
    if (project.visibility === 'private_group') {
      return Boolean(this.getMember(project.id, user));
    }
    return false;
  }

  private canContributeToProject(project: Project, user: UserProfile): boolean {
    if (project.createdBy === user.id) return true;
    return Boolean(this.getMember(project.id, user));
  }

  private buildContextWindow(
    bookmark: BookmarkEntry,
    limit = 5,
    beforeCursor?: string,
    afterCursor?: string
  ): ContextWindow {
    const userEvents = this.events
      .filter((e) => e.userId === bookmark.creatorId)
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

    let anchorIdx = -1;
    if (bookmark.anchorEventId) {
      anchorIdx = userEvents.findIndex((e) => e.id === bookmark.anchorEventId);
    }
    if (anchorIdx === -1) {
      // Fallback: find nearest event at or before bookmark.createdAt
      for (let i = userEvents.length - 1; i >= 0; i--) {
        if (userEvents[i].startedAt <= bookmark.createdAt) {
          anchorIdx = i;
          break;
        }
      }
    }

    const allBefore = anchorIdx > 0 ? userEvents.slice(0, anchorIdx) : [];
    const allAfter = anchorIdx >= 0 ? userEvents.slice(anchorIdx + 1) : [];

    // Apply cursors if provided
    let beforeSlicePool = allBefore;
    if (beforeCursor) {
      const idx = allBefore.findIndex((e) => e.id === beforeCursor);
      beforeSlicePool = idx > 0 ? allBefore.slice(0, idx) : [];
    }
    const beforeEvents = beforeSlicePool.slice(-limit);
    const hasMoreBefore = beforeSlicePool.length > beforeEvents.length;

    let afterSlicePool = allAfter;
    if (afterCursor) {
      const idx = allAfter.findIndex((e) => e.id === afterCursor);
      afterSlicePool = idx >= 0 ? allAfter.slice(idx + 1) : [];
    }
    const afterEvents = afterSlicePool.slice(0, limit);
    const hasMoreAfter = afterSlicePool.length > afterEvents.length;

    return {
      bookmarkId: bookmark.id,
      shortTrailSummary: formatShortTrailSummary(beforeEvents, afterEvents),
      beforeEvents,
      afterEvents,
      hasMoreBefore,
      hasMoreAfter,
      beforeCursor: beforeEvents[0]?.id ?? null,
      afterCursor: afterEvents[afterEvents.length - 1]?.id ?? null,
    };
  }

  private toCard(bookmark: BookmarkEntry): BookmarkCard {
    const ctx = this.buildContextWindow(bookmark, 5);
    return {
      ...bookmark,
      shortTrailSummary: ctx.shortTrailSummary,
      beforeCount: ctx.beforeEvents.length,
      afterCount: ctx.afterEvents.length,
      canEdit: bookmark.creatorId === this.currentUser.id,
    };
  }

  private enrichProject(p: Project): Project {
    const mem = this.getMember(p.id, this.currentUser);
    const memberCount = this.members.filter((m) => m.projectId === p.id).length;
    return {
      ...p,
      myRole: p.createdBy === this.currentUser.id ? 'admin' : mem?.role ?? null,
      memberCount,
    };
  }

  async getMe(): Promise<UserProfile> {
    return { ...this.currentUser };
  }

  async getWorkspaces(): Promise<WorkspacesResponse> {
    const visibleProjects = this.projects
      .filter((p) => this.canContributeToProject(p, this.currentUser))
      .map((p) => this.enrichProject(p));
    const visibleThemeIds = new Set(visibleProjects.map((p) => p.themeId));
    const visibleThemes = this.themes.filter(
      (t) => t.ownerId === this.currentUser.id || visibleThemeIds.has(t.id)
    );
    const projectIds = new Set(visibleProjects.map((p) => p.id));
    const visibleTasks = this.tasks.filter((t) => projectIds.has(t.projectId));
    const followedSet = this.followedProjects.get(this.currentUser.id) ?? new Set<string>();
    const followedProjects = this.projects
      .filter(
        (p) =>
          p.visibility === 'public' &&
          followedSet.has(p.id) &&
          !projectIds.has(p.id)
      )
      .map((p) => this.enrichProject(p));

    return {
      user: { ...this.currentUser },
      themes: visibleThemes,
      projects: visibleProjects,
      followedProjects,
      tasks: visibleTasks,
    };
  }

  async createTheme(name: string): Promise<Theme> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new QueinbApiError(
        { code: 'VALIDATION_ERROR', message: 'Theme name is required', retryable: false },
        400
      );
    }
    const theme: Theme = {
      id: this.nextId('theme'),
      ownerId: this.currentUser.id,
      name: trimmed,
      createdAt: new Date().toISOString(),
    };
    this.themes.push(theme);
    return theme;
  }

  async createProject(input: {
    themeId: string;
    name: string;
    visibility?: ProjectVisibility;
  }): Promise<Project> {
    const theme = this.themes.find((t) => t.id === input.themeId);
    if (!theme) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Theme not found', retryable: false },
        404
      );
    }
    const id = this.nextId('proj');
    const project: Project = {
      id,
      themeId: input.themeId,
      name: input.name.trim(),
      slug: `${slugify(input.name)}-${id.slice(-3)}`,
      visibility: input.visibility ?? 'personal',
      createdBy: this.currentUser.id,
      createdAt: new Date().toISOString(),
    };
    this.projects.push(project);
    this.members.push({
      id: this.nextId('mem'),
      projectId: project.id,
      userId: this.currentUser.id,
      email: this.currentUser.email,
      displayName: this.currentUser.displayName,
      role: 'admin',
      invitedAt: new Date().toISOString(),
    });
    return this.enrichProject(project);
  }

  async createTask(input: { projectId: string; name: string }): Promise<Task> {
    const project = this.projects.find((p) => p.id === input.projectId);
    if (!project || !this.canContributeToProject(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Cannot add task to this project', retryable: false },
        403
      );
    }
    const task: Task = {
      id: this.nextId('task'),
      projectId: input.projectId,
      name: input.name.trim(),
      createdAt: new Date().toISOString(),
    };
    this.tasks.push(task);
    return task;
  }

  async persistEventsBatch(
    events: Omit<BrowsingEvent, 'userId'>[]
  ): Promise<BatchEventsResponse> {
    const acceptedIds: string[] = [];
    for (const evt of events) {
      const existing = this.events.findIndex((e) => e.id === evt.id);
      const full: BrowsingEvent = { ...evt, userId: this.currentUser.id };
      if (existing >= 0) {
        this.events[existing] = full;
      } else {
        this.events.push(full);
      }
      acceptedIds.push(evt.id);
    }
    return { acceptedIds };
  }

  async createBookmark(input: CreateBookmarkRequest): Promise<CreateBookmarkResponse> {
    const project = this.projects.find((p) => p.id === input.projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    if (!this.canContributeToProject(project, this.currentUser)) {
      throw new QueinbApiError(
        {
          code: 'FORBIDDEN',
          message: 'Only added project members can add bookmarks to this project',
          retryable: false,
        },
        403
      );
    }

    if (input.recentEvents && input.recentEvents.length > 0) {
      await this.persistEventsBatch(input.recentEvents);
    }

    // UEP Section 8 #1: default to 'project_level' on shared projects, 'private' on personal
    const defaultVisibility =
      project.visibility === 'personal' ? 'private' : 'project_level';

    const now = new Date().toISOString();
    const entry: BookmarkEntry = {
      id: this.nextId('bm'),
      creatorId: this.currentUser.id,
      creatorEmail: this.currentUser.email,
      creatorName: this.currentUser.displayName,
      url: input.url,
      title: input.title,
      userInsight: input.userInsight ?? '',
      visibility: input.visibility ?? defaultVisibility,
      themeId: input.themeId,
      projectId: input.projectId,
      taskId: input.taskId ?? null,
      anchorEventId: input.anchorEventId ?? null,
      createdAt: now,
      updatedAt: now,
    };

    this.bookmarks.unshift(entry);
    const contextWindow = this.buildContextWindow(entry, 5);
    return { bookmark: this.toCard(entry), contextWindow };
  }

  async updateBookmark(id: string, input: UpdateBookmarkRequest): Promise<BookmarkCard> {
    const idx = this.bookmarks.findIndex((b) => b.id === id);
    if (idx === -1) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false },
        404
      );
    }
    const existing = this.bookmarks[idx];
    // PDP Pillar 3: members cannot modify bookmarks created by other members
    if (existing.creatorId !== this.currentUser.id) {
      throw new QueinbApiError(
        {
          code: 'FORBIDDEN',
          message: 'You can only edit bookmarks you created',
          retryable: false,
        },
        403
      );
    }

    const updated: BookmarkEntry = {
      ...existing,
      title: input.title ?? existing.title,
      userInsight: input.userInsight !== undefined ? input.userInsight : existing.userInsight,
      visibility: input.visibility ?? existing.visibility,
      themeId: input.themeId ?? existing.themeId,
      projectId: input.projectId ?? existing.projectId,
      taskId: input.taskId !== undefined ? input.taskId : existing.taskId,
      updatedAt: new Date().toISOString(),
    };
    this.bookmarks[idx] = updated;
    return this.toCard(updated);
  }

  async deleteBookmark(id: string): Promise<{ deletedId: string }> {
    const idx = this.bookmarks.findIndex((b) => b.id === id);
    if (idx === -1) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false },
        404
      );
    }
    if (this.bookmarks[idx].creatorId !== this.currentUser.id) {
      throw new QueinbApiError(
        {
          code: 'FORBIDDEN',
          message: 'You can only delete bookmarks you created',
          retryable: false,
        },
        403
      );
    }
    this.bookmarks.splice(idx, 1);
    return { deletedId: id };
  }

  private buildProjectCardsResponse(project: Project): ProjectCardsResponse {
    if (!this.canViewProject(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'You do not have access to this project', retryable: false },
        403
      );
    }
    const theme = this.themes.find((t) => t.id === project.themeId) ?? {
      id: project.themeId,
      ownerId: project.createdBy,
      name: 'General',
    };
    const tasks = this.tasks.filter((t) => t.projectId === project.id);
    const members = this.members.filter((m) => m.projectId === project.id);
    const visibleBookmarks = this.bookmarks.filter((b) => {
      if (b.projectId !== project.id) return false;
      if (b.visibility === 'private') return b.creatorId === this.currentUser.id;
      return true;
    });

    return {
      project: this.enrichProject(project),
      theme,
      tasks,
      members,
      cards: visibleBookmarks.map((b) => this.toCard(b)),
      canContribute: this.canContributeToProject(project, this.currentUser),
      isAdmin: this.isProjectAdmin(project, this.currentUser),
    };
  }

  async getProjectCards(projectId: string): Promise<ProjectCardsResponse> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    return this.buildProjectCardsResponse(project);
  }

  async getProjectCardsBySlug(slug: string): Promise<ProjectCardsResponse> {
    const project = this.projects.find((p) => p.slug === slug);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    return this.buildProjectCardsResponse(project);
  }

  async getPublicProjects(): Promise<ExplorePublicResponse> {
    const followedSet = this.followedProjects.get(this.currentUser.id) ?? new Set<string>();
    const contributedProjectIds = new Set(
      this.bookmarks
        .filter((b) => b.creatorId === this.currentUser.id)
        .map((b) => b.projectId)
    );

    const summaries = this.projects
      .filter(
        (p) =>
          p.visibility === 'public' &&
          p.createdBy !== this.currentUser.id &&
          !contributedProjectIds.has(p.id)
      )
      .map((p) => {
        const theme = this.themes.find((t) => t.id === p.themeId);
        const cardCount = this.bookmarks.filter(
          (b) => b.projectId === p.id && b.visibility === 'project_level'
        ).length;
        return {
          project: this.enrichProject(p),
          themeName: theme?.name ?? 'General',
          cardCount,
          inWorkspace: followedSet.has(p.id),
        };
      });

    return { projects: summaries };
  }

  async followPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project || project.visibility !== 'public') {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Public project not found', retryable: false },
        404
      );
    }
    const set = this.followedProjects.get(this.currentUser.id) ?? new Set<string>();
    set.add(projectId);
    this.followedProjects.set(this.currentUser.id, set);
    return { projectId, inWorkspace: true };
  }

  async unfollowPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    const set = this.followedProjects.get(this.currentUser.id);
    set?.delete(projectId);
    return { projectId, inWorkspace: false };
  }

  async getAllMyBookmarks(filter?: {
    visibility?: 'private' | 'project_level';
  }): Promise<{ cards: BookmarkCard[] }> {
    const mine = this.bookmarks.filter((b) => {
      if (b.creatorId !== this.currentUser.id) return false;
      if (filter?.visibility && b.visibility !== filter.visibility) return false;
      return true;
    });
    return { cards: mine.map((b) => this.toCard(b)) };
  }

  async getBookmarkContext(
    bookmarkId: string,
    query: { beforeCursor?: string; afterCursor?: string; limit?: number } = {}
  ): Promise<ContextWindow> {
    const bookmark = this.bookmarks.find((b) => b.id === bookmarkId);
    if (!bookmark) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false },
        404
      );
    }
    const project = this.projects.find((p) => p.id === bookmark.projectId);
    if (!project || !this.canViewProject(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Access denied', retryable: false },
        403
      );
    }
    if (bookmark.visibility === 'private' && bookmark.creatorId !== this.currentUser.id) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Bookmark is private', retryable: false },
        403
      );
    }
    return this.buildContextWindow(
      bookmark,
      query.limit ?? 5,
      query.beforeCursor,
      query.afterCursor
    );
  }

  async updateProjectSharing(
    projectId: string,
    visibility: ProjectVisibility
  ): Promise<Project> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    if (!this.isProjectAdmin(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can change visibility', retryable: false },
        403
      );
    }
    project.visibility = visibility;
    return this.enrichProject(project);
  }

  async addProjectMember(
    projectId: string,
    input: { email: string; role?: ProjectRole }
  ): Promise<ProjectMember> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    if (!this.isProjectAdmin(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can invite members', retryable: false },
        403
      );
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    const duplicate = this.members.find(
      (m) => m.projectId === projectId && m.email.toLowerCase() === normalizedEmail
    );
    if (duplicate) {
      return duplicate;
    }
    const matchedUser = Array.from(this.users.values()).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    const member: ProjectMember = {
      id: this.nextId('mem'),
      projectId,
      userId: matchedUser?.id ?? null,
      email: normalizedEmail,
      displayName: matchedUser?.displayName,
      role: input.role ?? 'member',
      invitedAt: new Date().toISOString(),
    };
    this.members.push(member);
    return member;
  }

  async updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    if (!this.isProjectAdmin(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can update roles', retryable: false },
        403
      );
    }
    const member = this.members.find((m) => m.id === memberId && m.projectId === projectId);
    if (!member) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Member not found', retryable: false },
        404
      );
    }
    if (member.userId === project.createdBy && role !== 'admin') {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Project creator must remain an Admin', retryable: false },
        403
      );
    }
    member.role = role;
    return member;
  }

  async removeProjectMember(
    projectId: string,
    memberId: string
  ): Promise<{ removedId: string }> {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Project not found', retryable: false },
        404
      );
    }
    if (!this.isProjectAdmin(project, this.currentUser)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can remove members', retryable: false },
        403
      );
    }
    const idx = this.members.findIndex((m) => m.id === memberId && m.projectId === projectId);
    if (idx === -1) {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Member not found', retryable: false },
        404
      );
    }
    if (this.members[idx].userId === project.createdBy) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Cannot remove the Project creator', retryable: false },
        403
      );
    }
    this.members.splice(idx, 1);
    return { removedId: memberId };
  }

  async getExclusionSettings(): Promise<ExclusionSettings> {
    const existing = this.exclusions.get(this.currentUser.id);
    if (existing) return { ...existing, customExcludedDomains: [...existing.customExcludedDomains] };
    const defaults: ExclusionSettings = {
      captureEnabled: true,
      builtInCategories: ['incognito', 'banking', 'personal_email'],
      customExcludedDomains: [],
    };
    this.exclusions.set(this.currentUser.id, defaults);
    return defaults;
  }

  async updateExclusionSettings(
    input: UpdateExclusionsRequest
  ): Promise<ExclusionSettings> {
    const current = await this.getExclusionSettings();
    let custom = current.customExcludedDomains;
    if (input.customExcludedDomains !== undefined) {
      const normalized: string[] = [];
      for (const raw of input.customExcludedDomains) {
        if (!isValidDomainPattern(raw)) {
          throw new QueinbApiError(
            {
              code: 'INVALID_DOMAIN',
              message: `Invalid domain pattern "${raw}". Example: intranet.company.com`,
              retryable: false,
            },
            400
          );
        }
        const clean = normalizeDomainPattern(raw);
        if (!normalized.includes(clean)) normalized.push(clean);
      }
      custom = normalized;
    }
    const next: ExclusionSettings = {
      captureEnabled:
        input.captureEnabled !== undefined ? input.captureEnabled : current.captureEnabled,
      builtInCategories: ['incognito', 'banking', 'personal_email'],
      customExcludedDomains: custom,
    };
    this.exclusions.set(this.currentUser.id, next);
    return next;
  }
}
