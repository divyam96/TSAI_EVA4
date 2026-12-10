import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  formatShortTrailSummary,
  isValidDomainPattern,
  normalizeDomainPattern,
  QueinbApiError,
  type BatchEventsResponse,
  type BookmarkCard,
  type BookmarkEntry,
  type BrowsingEvent,
  type ContextWindow,
  type CreateBookmarkRequest,
  type CreateBookmarkResponse,
  type ExclusionSettings,
  type ExplorePublicResponse,
  type Project,
  type ProjectCardsResponse,
  type ProjectMember,
  type ProjectRole,
  type ProjectVisibility,
  type QueinbApiClient,
  type Task,
  type Theme,
  type UpdateBookmarkRequest,
  type UpdateExclusionsRequest,
  type UserProfile,
  type WorkspacesResponse,
} from '@queinb/contracts';

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project'
  );
}

function mapThemeRow(row: Record<string, unknown>): Theme {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapProjectRow(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    themeId: String(row.theme_id),
    name: String(row.name),
    slug: String(row.slug),
    visibility: row.visibility as ProjectVisibility,
    createdBy: String(row.created_by),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapMemberRow(row: Record<string, unknown>): ProjectMember {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    userId: row.user_id ? String(row.user_id) : null,
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : undefined,
    role: row.role as ProjectRole,
    invitedAt: row.invited_at ? String(row.invited_at) : undefined,
  };
}

function mapTaskRow(row: Record<string, unknown>): Task {
  return {
    id: String(row.id),
    projectId: String(row.project_id),
    name: String(row.name),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

function mapEventRow(row: Record<string, unknown>): BrowsingEvent {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    domain: String(row.domain),
    url: String(row.url),
    title: String(row.title ?? ''),
    startedAt: String(row.started_at),
    endedAt: String(row.ended_at),
    dwellMs: Number(row.dwell_ms ?? 0),
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    pageExcerpt: row.page_excerpt ? String(row.page_excerpt) : undefined,
  };
}

function mapBookmarkRow(row: Record<string, unknown>): BookmarkEntry {
  return {
    id: String(row.id),
    creatorId: String(row.creator_id),
    creatorEmail: row.creator_email ? String(row.creator_email) : undefined,
    creatorName: row.creator_name ? String(row.creator_name) : undefined,
    url: String(row.url),
    title: String(row.title),
    userInsight: String(row.user_insight ?? ''),
    visibility: row.visibility as BookmarkEntry['visibility'],
    themeId: String(row.theme_id),
    projectId: String(row.project_id),
    taskId: row.task_id ? String(row.task_id) : null,
    anchorEventId: row.anchor_event_id ? String(row.anchor_event_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/**
 * Supabase-backed repository implementing Contract C2 (QueinbApiClient)
 * against the schema in supabase/migrations/0001_initial_queinb_v1.sql.
 */
export class SupabaseQueinbRepository implements QueinbApiClient {
  private readonly db: SupabaseClient;
  private readonly user: UserProfile;

  constructor(user: UserProfile) {
    const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.SUPABASE_SECRET_KEY ??
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_ANON_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      throw new QueinbApiError(
        {
          code: 'CONFIG_ERROR',
          message:
            'Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are required when QUEINB_DATA_MODE=supabase',
          retryable: false,
        },
        500
      );
    }

    this.db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    this.user = user;
  }

  private async getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    const { data, error } = await this.db
      .from('project_members')
      .select('*')
      .eq('project_id', projectId);
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return (data ?? []).map(mapMemberRow);
  }

  private findMember(members: ProjectMember[]): ProjectMember | undefined {
    const email = this.user.email.toLowerCase();
    return members.find(
      (m) => m.userId === this.user.id || m.email.toLowerCase() === email
    );
  }

  private isAdmin(project: Project, members: ProjectMember[]): boolean {
    if (project.createdBy === this.user.id) return true;
    return this.findMember(members)?.role === 'admin';
  }

  private canContribute(project: Project, members: ProjectMember[]): boolean {
    if (project.createdBy === this.user.id) return true;
    return Boolean(this.findMember(members));
  }

  private canView(project: Project, members: ProjectMember[]): boolean {
    if (project.visibility === 'public') return true;
    if (project.createdBy === this.user.id) return true;
    if (project.visibility === 'private_group') {
      return Boolean(this.findMember(members));
    }
    return false;
  }

  private enrichProject(project: Project, members: ProjectMember[]): Project {
    const mem = this.findMember(members);
    return {
      ...project,
      myRole: project.createdBy === this.user.id ? 'admin' : mem?.role ?? null,
      memberCount: members.length,
    };
  }

  private async buildContextWindow(
    bookmark: BookmarkEntry,
    limit = 5,
    beforeCursor?: string,
    afterCursor?: string
  ): Promise<ContextWindow> {
    const { data, error } = await this.db
      .from('browsing_events')
      .select('*')
      .eq('user_id', bookmark.creatorId)
      .order('started_at', { ascending: true });

    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }

    const userEvents = (data ?? []).map(mapEventRow);
    let anchorIdx = -1;
    if (bookmark.anchorEventId) {
      anchorIdx = userEvents.findIndex((e) => e.id === bookmark.anchorEventId);
    }
    if (anchorIdx === -1) {
      for (let i = userEvents.length - 1; i >= 0; i--) {
        if (userEvents[i].startedAt <= bookmark.createdAt) {
          anchorIdx = i;
          break;
        }
      }
    }

    const allBefore = anchorIdx > 0 ? userEvents.slice(0, anchorIdx) : [];
    const allAfter = anchorIdx >= 0 ? userEvents.slice(anchorIdx + 1) : [];

    let beforePool = allBefore;
    if (beforeCursor) {
      const idx = allBefore.findIndex((e) => e.id === beforeCursor);
      beforePool = idx > 0 ? allBefore.slice(0, idx) : [];
    }
    const beforeEvents = beforePool.slice(-limit);
    const hasMoreBefore = beforePool.length > beforeEvents.length;

    let afterPool = allAfter;
    if (afterCursor) {
      const idx = allAfter.findIndex((e) => e.id === afterCursor);
      afterPool = idx >= 0 ? allAfter.slice(idx + 1) : [];
    }
    const afterEvents = afterPool.slice(0, limit);
    const hasMoreAfter = afterPool.length > afterEvents.length;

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

  private async toCard(bookmark: BookmarkEntry): Promise<BookmarkCard> {
    const ctx = await this.buildContextWindow(bookmark, 5);
    return {
      ...bookmark,
      shortTrailSummary: ctx.shortTrailSummary,
      beforeCount: ctx.beforeEvents.length,
      afterCount: ctx.afterEvents.length,
      canEdit: bookmark.creatorId === this.user.id,
    };
  }

  async getMe(): Promise<UserProfile> {
    return { ...this.user };
  }

  async getWorkspaces(): Promise<WorkspacesResponse> {
    const email = this.user.email.toLowerCase();
    const { data: memberRows, error: memErr } = await this.db
      .from('project_members')
      .select('project_id, role, user_id, email')
      .or(`user_id.eq.${this.user.id},email.ilike.${email}`);

    if (memErr) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: memErr.message, retryable: true }, 500);
    }

    const memberProjectIds = new Set((memberRows ?? []).map((r) => String(r.project_id)));

    const { data: ownedProjects, error: ownedErr } = await this.db
      .from('projects')
      .select('*')
      .eq('created_by', this.user.id);
    if (ownedErr) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: ownedErr.message, retryable: true }, 500);
    }

    const allProjectMap = new Map<string, Project>();
    for (const row of ownedProjects ?? []) {
      const p = mapProjectRow(row);
      allProjectMap.set(p.id, p);
    }

    const extraIds = Array.from(memberProjectIds).filter((id) => !allProjectMap.has(id));
    if (extraIds.length > 0) {
      const { data: invitedProjects } = await this.db
        .from('projects')
        .select('*')
        .in('id', extraIds);
      for (const row of invitedProjects ?? []) {
        const p = mapProjectRow(row);
        allProjectMap.set(p.id, p);
      }
    }

    const projects: Project[] = [];
    for (const p of allProjectMap.values()) {
      const members = await this.getProjectMembers(p.id);
      projects.push(this.enrichProject(p, members));
    }

    const themeIds = Array.from(new Set(projects.map((p) => p.themeId)));
    const { data: ownedThemes } = await this.db
      .from('themes')
      .select('*')
      .eq('owner_id', this.user.id);

    const themeMap = new Map<string, Theme>();
    for (const row of ownedThemes ?? []) {
      const t = mapThemeRow(row);
      themeMap.set(t.id, t);
    }
    const missingThemeIds = themeIds.filter((id) => !themeMap.has(id));
    if (missingThemeIds.length > 0) {
      const { data: extraThemes } = await this.db
        .from('themes')
        .select('*')
        .in('id', missingThemeIds);
      for (const row of extraThemes ?? []) {
        const t = mapThemeRow(row);
        themeMap.set(t.id, t);
      }
    }

    const projectIds = projects.map((p) => p.id);
    let tasks: Task[] = [];
    if (projectIds.length > 0) {
      const { data: taskRows } = await this.db
        .from('tasks')
        .select('*')
        .in('project_id', projectIds);
      tasks = (taskRows ?? []).map(mapTaskRow);
    }

    let followedProjects: Project[] = [];
    const { data: followedRows, error: followErr } = await this.db
      .from('workspace_followed_projects')
      .select('project_id')
      .eq('user_id', this.user.id);

    if (!followErr && followedRows && followedRows.length > 0) {
      const followedIds = followedRows
        .map((r) => String(r.project_id))
        .filter((id) => !allProjectMap.has(id));
      if (followedIds.length > 0) {
        const { data: pubProjRows } = await this.db
          .from('projects')
          .select('*')
          .in('id', followedIds)
          .eq('visibility', 'public');
        for (const row of pubProjRows ?? []) {
          const p = mapProjectRow(row);
          const members = await this.getProjectMembers(p.id);
          followedProjects.push(this.enrichProject(p, members));
        }
      }
    }

    return {
      user: { ...this.user },
      themes: Array.from(themeMap.values()),
      projects,
      followedProjects,
      tasks,
    };
  }

  async createTheme(name: string): Promise<Theme> {
    const { data, error } = await this.db
      .from('themes')
      .insert({ owner_id: this.user.id, name: name.trim() })
      .select('*')
      .single();
    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to create theme', retryable: true },
        500
      );
    }
    return mapThemeRow(data);
  }

  async createProject(input: {
    themeId: string;
    name: string;
    visibility?: ProjectVisibility;
  }): Promise<Project> {
    const { data: theme } = await this.db
      .from('themes')
      .select('id')
      .eq('id', input.themeId)
      .maybeSingle();
    if (!theme) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Theme not found', retryable: false }, 404);
    }

    const suffix = Math.random().toString(36).slice(2, 6);
    const slug = `${slugify(input.name)}-${suffix}`;
    const { data, error } = await this.db
      .from('projects')
      .insert({
        theme_id: input.themeId,
        name: input.name.trim(),
        slug,
        visibility: input.visibility ?? 'personal',
        created_by: this.user.id,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to create project', retryable: true },
        500
      );
    }

    const project = mapProjectRow(data);
    await this.db.from('project_members').upsert(
      {
        project_id: project.id,
        user_id: this.user.id,
        email: this.user.email.toLowerCase(),
        display_name: this.user.displayName,
        role: 'admin',
      },
      { onConflict: 'project_id,email' }
    );

    const members = await this.getProjectMembers(project.id);
    return this.enrichProject(project, members);
  }

  async createTask(input: { projectId: string; name: string }): Promise<Task> {
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', input.projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Cannot add task to this project', retryable: false },
        403
      );
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.canContribute(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Cannot add task to this project', retryable: false },
        403
      );
    }

    const { data, error } = await this.db
      .from('tasks')
      .insert({ project_id: input.projectId, name: input.name.trim() })
      .select('*')
      .single();
    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to create task', retryable: true },
        500
      );
    }
    return mapTaskRow(data);
  }

  async persistEventsBatch(
    events: Omit<BrowsingEvent, 'userId'>[]
  ): Promise<BatchEventsResponse> {
    const rows = events.map((e) => ({
      id: e.id,
      user_id: this.user.id,
      domain: e.domain,
      url: e.url,
      title: e.title,
      started_at: e.startedAt,
      ended_at: e.endedAt,
      dwell_ms: e.dwellMs,
      highlights: e.highlights ?? [],
      page_excerpt: e.pageExcerpt ?? null,
    }));

    const { error } = await this.db
      .from('browsing_events')
      .upsert(rows, { onConflict: 'id' });
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return { acceptedIds: events.map((e) => e.id) };
  }

  async createBookmark(input: CreateBookmarkRequest): Promise<CreateBookmarkResponse> {
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', input.projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.canContribute(project, members)) {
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

    const defaultVisibility = project.visibility === 'personal' ? 'private' : 'project_level';
    const { data, error } = await this.db
      .from('bookmarks')
      .insert({
        creator_id: this.user.id,
        creator_email: this.user.email,
        creator_name: this.user.displayName,
        url: input.url,
        title: input.title,
        user_insight: input.userInsight ?? '',
        visibility: input.visibility ?? defaultVisibility,
        theme_id: input.themeId,
        project_id: input.projectId,
        task_id: input.taskId ?? null,
        anchor_event_id: input.anchorEventId ?? null,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to save bookmark', retryable: true },
        500
      );
    }

    const entry = mapBookmarkRow(data);
    const contextWindow = await this.buildContextWindow(entry, 5);
    const bookmark = await this.toCard(entry);
    return { bookmark, contextWindow };
  }

  async updateBookmark(id: string, input: UpdateBookmarkRequest): Promise<BookmarkCard> {
    const { data: existingRow } = await this.db
      .from('bookmarks')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!existingRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false }, 404);
    }
    const existing = mapBookmarkRow(existingRow);
    if (existing.creatorId !== this.user.id) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'You can only edit bookmarks you created', retryable: false },
        403
      );
    }

    const patch: Record<string, unknown> = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.userInsight !== undefined) patch.user_insight = input.userInsight;
    if (input.visibility !== undefined) patch.visibility = input.visibility;
    if (input.themeId !== undefined) patch.theme_id = input.themeId;
    if (input.projectId !== undefined) patch.project_id = input.projectId;
    if (input.taskId !== undefined) patch.task_id = input.taskId;

    const { data, error } = await this.db
      .from('bookmarks')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to update bookmark', retryable: true },
        500
      );
    }
    return this.toCard(mapBookmarkRow(data));
  }

  async deleteBookmark(id: string): Promise<{ deletedId: string }> {
    const { data: existingRow } = await this.db
      .from('bookmarks')
      .select('id, creator_id')
      .eq('id', id)
      .maybeSingle();
    if (!existingRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false }, 404);
    }
    if (String(existingRow.creator_id) !== this.user.id) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'You can only delete bookmarks you created', retryable: false },
        403
      );
    }
    const { error } = await this.db.from('bookmarks').delete().eq('id', id);
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return { deletedId: id };
  }

  private async buildProjectCards(project: Project): Promise<ProjectCardsResponse> {
    const members = await this.getProjectMembers(project.id);
    if (!this.canView(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'You do not have access to this project', retryable: false },
        403
      );
    }

    const { data: themeRow } = await this.db
      .from('themes')
      .select('*')
      .eq('id', project.themeId)
      .maybeSingle();
    const theme: Theme = themeRow
      ? mapThemeRow(themeRow)
      : { id: project.themeId, ownerId: project.createdBy, name: 'General' };

    const { data: taskRows } = await this.db
      .from('tasks')
      .select('*')
      .eq('project_id', project.id);
    const tasks = (taskRows ?? []).map(mapTaskRow);

    const { data: bookmarkRows } = await this.db
      .from('bookmarks')
      .select('*')
      .eq('project_id', project.id)
      .order('created_at', { ascending: false });

    const visibleEntries = (bookmarkRows ?? [])
      .map(mapBookmarkRow)
      .filter((b) => b.visibility === 'project_level' || b.creatorId === this.user.id);

    const cards = await Promise.all(visibleEntries.map((b) => this.toCard(b)));

    return {
      project: this.enrichProject(project, members),
      theme,
      tasks,
      members,
      cards,
      canContribute: this.canContribute(project, members),
      isAdmin: this.isAdmin(project, members),
    };
  }

  async getProjectCards(projectId: string): Promise<ProjectCardsResponse> {
    const { data } = await this.db
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();
    if (!data) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    return this.buildProjectCards(mapProjectRow(data));
  }

  async getProjectCardsBySlug(slug: string): Promise<ProjectCardsResponse> {
    const { data } = await this.db
      .from('projects')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (!data) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    return this.buildProjectCards(mapProjectRow(data));
  }

  async getAllMyBookmarks(filter?: {
    visibility?: 'private' | 'project_level';
  }): Promise<{ cards: BookmarkCard[] }> {
    let query = this.db
      .from('bookmarks')
      .select('*')
      .eq('creator_id', this.user.id)
      .order('created_at', { ascending: false });
    if (filter?.visibility) {
      query = query.eq('visibility', filter.visibility);
    }
    const { data, error } = await query;
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    const cards = await Promise.all((data ?? []).map((r) => this.toCard(mapBookmarkRow(r))));
    return { cards };
  }

  async getBookmarkContext(
    bookmarkId: string,
    query: { beforeCursor?: string; afterCursor?: string; limit?: number } = {}
  ): Promise<ContextWindow> {
    const { data: bmRow } = await this.db
      .from('bookmarks')
      .select('*')
      .eq('id', bookmarkId)
      .maybeSingle();
    if (!bmRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Bookmark not found', retryable: false }, 404);
    }
    const bookmark = mapBookmarkRow(bmRow);

    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', bookmark.projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'FORBIDDEN', message: 'Access denied', retryable: false }, 403);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.canView(project, members)) {
      throw new QueinbApiError({ code: 'FORBIDDEN', message: 'Access denied', retryable: false }, 403);
    }
    if (bookmark.visibility === 'private' && bookmark.creatorId !== this.user.id) {
      throw new QueinbApiError({ code: 'FORBIDDEN', message: 'Bookmark is private', retryable: false }, 403);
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
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.isAdmin(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can change visibility', retryable: false },
        403
      );
    }

    const { data, error } = await this.db
      .from('projects')
      .update({ visibility })
      .eq('id', projectId)
      .select('*')
      .single();
    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to update visibility', retryable: true },
        500
      );
    }
    return this.enrichProject(mapProjectRow(data), members);
  }

  async addProjectMember(
    projectId: string,
    input: { email: string; role?: ProjectRole }
  ): Promise<ProjectMember> {
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.isAdmin(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can invite members', retryable: false },
        403
      );
    }

    const email = input.email.trim().toLowerCase();
    const existing = members.find((m) => m.email.toLowerCase() === email);
    if (existing) return existing;

    const { data, error } = await this.db
      .from('project_members')
      .insert({
        project_id: projectId,
        email,
        role: input.role ?? 'member',
      })
      .select('*')
      .single();
    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to add member', retryable: true },
        500
      );
    }
    return mapMemberRow(data);
  }

  async updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.isAdmin(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can update roles', retryable: false },
        403
      );
    }
    const member = members.find((m) => m.id === memberId);
    if (!member) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Member not found', retryable: false }, 404);
    }
    if (member.userId === project.createdBy && role !== 'admin') {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Project creator must remain an Admin', retryable: false },
        403
      );
    }

    const { data, error } = await this.db
      .from('project_members')
      .update({ role })
      .eq('id', memberId)
      .eq('project_id', projectId)
      .select('*')
      .single();
    if (error || !data) {
      throw new QueinbApiError(
        { code: 'DB_ERROR', message: error?.message ?? 'Failed to update member role', retryable: true },
        500
      );
    }
    return mapMemberRow(data);
  }

  async removeProjectMember(
    projectId: string,
    memberId: string
  ): Promise<{ removedId: string }> {
    const { data: projRow } = await this.db
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .maybeSingle();
    if (!projRow) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Project not found', retryable: false }, 404);
    }
    const project = mapProjectRow(projRow);
    const members = await this.getProjectMembers(project.id);
    if (!this.isAdmin(project, members)) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Only Project Admins can remove members', retryable: false },
        403
      );
    }
    const member = members.find((m) => m.id === memberId);
    if (!member) {
      throw new QueinbApiError({ code: 'NOT_FOUND', message: 'Member not found', retryable: false }, 404);
    }
    if (member.userId === project.createdBy) {
      throw new QueinbApiError(
        { code: 'FORBIDDEN', message: 'Cannot remove the Project creator', retryable: false },
        403
      );
    }

    const { error } = await this.db
      .from('project_members')
      .delete()
      .eq('id', memberId)
      .eq('project_id', projectId);
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return { removedId: memberId };
  }

  async getPublicProjects(): Promise<ExplorePublicResponse> {
    const { data: publicRows, error: pubErr } = await this.db
      .from('projects')
      .select('*')
      .eq('visibility', 'public')
      .neq('created_by', this.user.id)
      .order('created_at', { ascending: false });

    if (pubErr) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: pubErr.message, retryable: true }, 500);
    }

    const { data: myBookmarks } = await this.db
      .from('bookmarks')
      .select('project_id')
      .eq('creator_id', this.user.id);
    const contributedIds = new Set((myBookmarks ?? []).map((b) => String(b.project_id)));

    const { data: followedRows } = await this.db
      .from('workspace_followed_projects')
      .select('project_id')
      .eq('user_id', this.user.id);
    const followedSet = new Set((followedRows ?? []).map((r) => String(r.project_id)));

    const candidateProjects = (publicRows ?? [])
      .map(mapProjectRow)
      .filter((p) => !contributedIds.has(p.id));

    const themeIds = Array.from(new Set(candidateProjects.map((p) => p.themeId)));
    const themeNameMap = new Map<string, string>();
    if (themeIds.length > 0) {
      const { data: themeRows } = await this.db
        .from('themes')
        .select('id, name')
        .in('id', themeIds);
      for (const row of themeRows ?? []) {
        themeNameMap.set(String(row.id), String(row.name));
      }
    }

    const summaries = [];
    for (const p of candidateProjects) {
      const members = await this.getProjectMembers(p.id);
      const { count } = await this.db
        .from('bookmarks')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', p.id)
        .eq('visibility', 'project_level');
      summaries.push({
        project: this.enrichProject(p, members),
        themeName: themeNameMap.get(p.themeId) ?? 'General',
        cardCount: count ?? 0,
        inWorkspace: followedSet.has(p.id),
      });
    }

    return { projects: summaries };
  }

  async followPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    const { data: project, error: projErr } = await this.db
      .from('projects')
      .select('id, visibility')
      .eq('id', projectId)
      .maybeSingle();

    if (projErr) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: projErr.message, retryable: true }, 500);
    }
    if (!project || project.visibility !== 'public') {
      throw new QueinbApiError(
        { code: 'NOT_FOUND', message: 'Public project not found', retryable: false },
        404
      );
    }

    const { error } = await this.db
      .from('workspace_followed_projects')
      .upsert(
        { user_id: this.user.id, project_id: projectId },
        { onConflict: 'user_id,project_id' }
      );
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return { projectId, inWorkspace: true };
  }

  async unfollowPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    const { error } = await this.db
      .from('workspace_followed_projects')
      .delete()
      .eq('user_id', this.user.id)
      .eq('project_id', projectId);
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }
    return { projectId, inWorkspace: false };
  }

  async getExclusionSettings(): Promise<ExclusionSettings> {
    const { data } = await this.db
      .from('user_exclusion_settings')
      .select('*')
      .eq('user_id', this.user.id)
      .maybeSingle();

    return {
      captureEnabled: data ? Boolean(data.capture_enabled) : true,
      builtInCategories: ['incognito', 'banking', 'personal_email'],
      customExcludedDomains: Array.isArray(data?.custom_excluded_domains)
        ? (data.custom_excluded_domains as string[])
        : [],
    };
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

    const captureEnabled =
      input.captureEnabled !== undefined ? input.captureEnabled : current.captureEnabled;

    const { error } = await this.db.from('user_exclusion_settings').upsert(
      {
        user_id: this.user.id,
        capture_enabled: captureEnabled,
        custom_excluded_domains: custom,
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      throw new QueinbApiError({ code: 'DB_ERROR', message: error.message, retryable: true }, 500);
    }

    return {
      captureEnabled,
      builtInCategories: ['incognito', 'banking', 'personal_email'],
      customExcludedDomains: custom,
    };
  }
}
