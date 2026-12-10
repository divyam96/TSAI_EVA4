import { z } from 'zod';
import {
  ApiErrorSchema,
  BookmarkCardSchema,
  BookmarkEntrySchema,
  BookmarkVisibilitySchema,
  BrowsingEventSchema,
  ContextWindowSchema,
  ExclusionSettingsSchema,
  ProjectMemberSchema,
  ProjectRoleSchema,
  ProjectSchema,
  ProjectVisibilitySchema,
  TaskSchema,
  ThemeSchema,
  UserProfileSchema,
  type ApiError,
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

// --- Request & Response Schemas (Contract C2) ---

export const BatchEventsRequestSchema = z.object({
  events: z
    .array(BrowsingEventSchema.omit({ userId: true }))
    .min(1)
    .max(200),
});
export type BatchEventsRequest = z.infer<typeof BatchEventsRequestSchema>;

export const BatchEventsResponseSchema = z.object({
  acceptedIds: z.array(z.string()),
});
export type BatchEventsResponse = z.infer<typeof BatchEventsResponseSchema>;

export const PublicProjectSummarySchema = z.object({
  project: ProjectSchema,
  themeName: z.string(),
  cardCount: z.number().int().nonnegative(),
  inWorkspace: z.boolean(),
});
export type PublicProjectSummary = z.infer<typeof PublicProjectSummarySchema>;

export const ExplorePublicResponseSchema = z.object({
  projects: z.array(PublicProjectSummarySchema),
});
export type ExplorePublicResponse = z.infer<typeof ExplorePublicResponseSchema>;

export const WorkspacesResponseSchema = z.object({
  user: UserProfileSchema,
  themes: z.array(ThemeSchema),
  projects: z.array(ProjectSchema),
  followedProjects: z.array(ProjectSchema).optional().default([]),
  tasks: z.array(TaskSchema),
});
export type WorkspacesResponse = z.infer<typeof WorkspacesResponseSchema>;

export const CreateThemeRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
});
export const CreateThemeResponseSchema = z.object({ theme: ThemeSchema });

export const CreateProjectRequestSchema = z.object({
  themeId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  visibility: ProjectVisibilitySchema.optional().default('personal'),
});
export const CreateProjectResponseSchema = z.object({ project: ProjectSchema });

export const CreateTaskRequestSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
});
export const CreateTaskResponseSchema = z.object({ task: TaskSchema });

export const CreateBookmarkRequestSchema = z.object({
  url: z.string().url(),
  title: z.string().trim().min(1).max(300),
  userInsight: z.string().max(4000).optional().default(''),
  themeId: z.string().min(1),
  projectId: z.string().min(1),
  taskId: z.string().min(1).nullable().optional(),
  visibility: BookmarkVisibilitySchema.optional(),
  anchorEventId: z.string().min(1).nullable().optional(),
  recentEvents: z
    .array(BrowsingEventSchema.omit({ userId: true }))
    .max(20)
    .optional(),
});
export type CreateBookmarkRequest = z.infer<typeof CreateBookmarkRequestSchema>;

export const CreateBookmarkResponseSchema = z.object({
  bookmark: BookmarkCardSchema,
  contextWindow: ContextWindowSchema,
});
export type CreateBookmarkResponse = z.infer<typeof CreateBookmarkResponseSchema>;

export const UpdateBookmarkRequestSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  userInsight: z.string().max(4000).optional(),
  visibility: BookmarkVisibilitySchema.optional(),
  themeId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  taskId: z.string().min(1).nullable().optional(),
});
export type UpdateBookmarkRequest = z.infer<typeof UpdateBookmarkRequestSchema>;

export const UpdateBookmarkResponseSchema = z.object({
  bookmark: BookmarkCardSchema,
});
export type UpdateBookmarkResponse = z.infer<typeof UpdateBookmarkResponseSchema>;

export const DeleteBookmarkResponseSchema = z.object({
  deletedId: z.string().min(1),
});

export const ProjectCardsResponseSchema = z.object({
  project: ProjectSchema,
  theme: ThemeSchema,
  tasks: z.array(TaskSchema),
  members: z.array(ProjectMemberSchema),
  cards: z.array(BookmarkCardSchema),
  canContribute: z.boolean(),
  isAdmin: z.boolean(),
});
export type ProjectCardsResponse = z.infer<typeof ProjectCardsResponseSchema>;

export const ContextQuerySchema = z.object({
  beforeCursor: z.string().optional(),
  afterCursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(25).optional().default(5),
});
export type ContextQuery = z.infer<typeof ContextQuerySchema>;

export const UpdateSharingRequestSchema = z.object({
  visibility: ProjectVisibilitySchema,
});
export const UpdateSharingResponseSchema = z.object({
  project: ProjectSchema,
});

export const AddMemberRequestSchema = z.object({
  email: z.string().trim().email(),
  role: ProjectRoleSchema.optional().default('member'),
});
export const AddMemberResponseSchema = z.object({
  member: ProjectMemberSchema,
});

export const UpdateMemberRoleRequestSchema = z.object({
  role: ProjectRoleSchema,
});
export const UpdateMemberRoleResponseSchema = z.object({
  member: ProjectMemberSchema,
});

export const UpdateExclusionsRequestSchema = z.object({
  captureEnabled: z.boolean().optional(),
  customExcludedDomains: z.array(z.string().trim().min(1)).optional(),
});
export type UpdateExclusionsRequest = z.infer<typeof UpdateExclusionsRequestSchema>;

// --- Typed API Error ---

export class QueinbApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly retryable: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(err: ApiError, status = 500) {
    super(err.message);
    this.name = 'QueinbApiError';
    this.code = err.code;
    this.status = status;
    this.retryable = err.retryable;
    this.details = err.details;
  }
}

// --- QueinbApiClient Interface (Implemented by HttpQueinbApiClient & MockQueinbApiClient) ---

export interface QueinbApiClient {
  getMe(): Promise<UserProfile>;
  getWorkspaces(): Promise<WorkspacesResponse>;
  createTheme(name: string): Promise<Theme>;
  createProject(input: {
    themeId: string;
    name: string;
    visibility?: ProjectVisibility;
  }): Promise<Project>;
  createTask(input: { projectId: string; name: string }): Promise<Task>;

  persistEventsBatch(events: Omit<BrowsingEvent, 'userId'>[]): Promise<BatchEventsResponse>;
  createBookmark(input: CreateBookmarkRequest): Promise<CreateBookmarkResponse>;
  updateBookmark(id: string, input: UpdateBookmarkRequest): Promise<BookmarkCard>;
  deleteBookmark(id: string): Promise<{ deletedId: string }>;

  getProjectCards(projectId: string): Promise<ProjectCardsResponse>;
  getProjectCardsBySlug(slug: string): Promise<ProjectCardsResponse>;
  getPublicProjects(): Promise<ExplorePublicResponse>;
  followPublicProject(projectId: string): Promise<{ projectId: string; inWorkspace: boolean }>;
  unfollowPublicProject(projectId: string): Promise<{ projectId: string; inWorkspace: boolean }>;
  getAllMyBookmarks(filter?: { visibility?: 'private' | 'project_level' }): Promise<{
    cards: BookmarkCard[];
  }>;
  getBookmarkContext(
    bookmarkId: string,
    query?: { beforeCursor?: string; afterCursor?: string; limit?: number }
  ): Promise<ContextWindow>;

  updateProjectSharing(projectId: string, visibility: ProjectVisibility): Promise<Project>;
  addProjectMember(
    projectId: string,
    input: { email: string; role?: ProjectRole }
  ): Promise<ProjectMember>;
  updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember>;
  removeProjectMember(projectId: string, memberId: string): Promise<{ removedId: string }>;

  getExclusionSettings(): Promise<ExclusionSettings>;
  updateExclusionSettings(input: UpdateExclusionsRequest): Promise<ExclusionSettings>;
}

// --- Real HTTP Client (Contract C2) ---

export class HttpQueinbApiClient implements QueinbApiClient {
  private readonly baseUrl: string;
  private readonly getAuthToken?: () => Promise<string | null> | string | null;

  constructor(options: {
    baseUrl?: string;
    getAuthToken?: () => Promise<string | null> | string | null;
  } = {}) {
    this.baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');
    this.getAuthToken = options.getAuthToken;
  }

  private async request<T>(
    path: string,
    init: RequestInit = {},
    schema?: z.ZodType<T, z.ZodTypeDef, unknown>
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };

    if (this.getAuthToken) {
      const token = await this.getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers,
        credentials: 'include',
      });
    } catch (networkErr) {
      throw new QueinbApiError(
        {
          code: 'NETWORK_ERROR',
          message:
            networkErr instanceof Error
              ? networkErr.message
              : 'Network request failed',
          retryable: true,
        },
        0
      );
    }

    const raw = await res.json().catch(() => null);

    if (!res.ok) {
      const parsedErr = ApiErrorSchema.safeParse(raw);
      if (parsedErr.success) {
        throw new QueinbApiError(parsedErr.data, res.status);
      }
      throw new QueinbApiError(
        {
          code: `HTTP_${res.status}`,
          message: `Request failed with status ${res.status}`,
          retryable: res.status >= 500 || res.status === 429,
        },
        res.status
      );
    }

    return schema ? schema.parse(raw) : (raw as T);
  }

  async getMe(): Promise<UserProfile> {
    const res = await this.request('/api/v1/me', { method: 'GET' });
    return UserProfileSchema.parse((res as { user: unknown }).user);
  }

  async getWorkspaces(): Promise<WorkspacesResponse> {
    return this.request('/api/v1/workspaces', { method: 'GET' }, WorkspacesResponseSchema);
  }

  async createTheme(name: string): Promise<Theme> {
    const res = await this.request(
      '/api/v1/themes',
      { method: 'POST', body: JSON.stringify({ name }) },
      CreateThemeResponseSchema
    );
    return res.theme;
  }

  async createProject(input: {
    themeId: string;
    name: string;
    visibility?: ProjectVisibility;
  }): Promise<Project> {
    const res = await this.request(
      '/api/v1/projects',
      { method: 'POST', body: JSON.stringify(input) },
      CreateProjectResponseSchema
    );
    return res.project;
  }

  async createTask(input: { projectId: string; name: string }): Promise<Task> {
    const res = await this.request(
      '/api/v1/tasks',
      { method: 'POST', body: JSON.stringify(input) },
      CreateTaskResponseSchema
    );
    return res.task;
  }

  async persistEventsBatch(
    events: Omit<BrowsingEvent, 'userId'>[]
  ): Promise<BatchEventsResponse> {
    return this.request(
      '/api/v1/events/batch',
      { method: 'POST', body: JSON.stringify({ events }) },
      BatchEventsResponseSchema
    );
  }

  async createBookmark(input: CreateBookmarkRequest): Promise<CreateBookmarkResponse> {
    return this.request(
      '/api/v1/bookmarks',
      { method: 'POST', body: JSON.stringify(input) },
      CreateBookmarkResponseSchema
    );
  }

  async updateBookmark(id: string, input: UpdateBookmarkRequest): Promise<BookmarkCard> {
    const res = await this.request(
      `/api/v1/bookmarks/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(input) },
      UpdateBookmarkResponseSchema
    );
    return res.bookmark;
  }

  async deleteBookmark(id: string): Promise<{ deletedId: string }> {
    return this.request(
      `/api/v1/bookmarks/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      DeleteBookmarkResponseSchema
    );
  }

  async getProjectCards(projectId: string): Promise<ProjectCardsResponse> {
    return this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/cards`,
      { method: 'GET' },
      ProjectCardsResponseSchema
    );
  }

  async getProjectCardsBySlug(slug: string): Promise<ProjectCardsResponse> {
    return this.request(
      `/api/v1/projects/by-slug/${encodeURIComponent(slug)}/cards`,
      { method: 'GET' },
      ProjectCardsResponseSchema
    );
  }

  async getPublicProjects(): Promise<ExplorePublicResponse> {
    return this.request(
      '/api/v1/projects/public',
      { method: 'GET' },
      ExplorePublicResponseSchema
    );
  }

  async followPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    return this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/workspace`,
      { method: 'POST' },
      z.object({ projectId: z.string(), inWorkspace: z.boolean() })
    );
  }

  async unfollowPublicProject(
    projectId: string
  ): Promise<{ projectId: string; inWorkspace: boolean }> {
    return this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/workspace`,
      { method: 'DELETE' },
      z.object({ projectId: z.string(), inWorkspace: z.boolean() })
    );
  }

  async getAllMyBookmarks(filter?: {
    visibility?: 'private' | 'project_level';
  }): Promise<{ cards: BookmarkCard[] }> {
    const qs = filter?.visibility ? `?visibility=${filter.visibility}` : '';
    return this.request(
      `/api/v1/bookmarks${qs}`,
      { method: 'GET' },
      z.object({ cards: z.array(BookmarkCardSchema) })
    );
  }

  async getBookmarkContext(
    bookmarkId: string,
    query: { beforeCursor?: string; afterCursor?: string; limit?: number } = {}
  ): Promise<ContextWindow> {
    const params = new URLSearchParams();
    if (query.beforeCursor) params.set('beforeCursor', query.beforeCursor);
    if (query.afterCursor) params.set('afterCursor', query.afterCursor);
    if (query.limit) params.set('limit', String(query.limit));
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request(
      `/api/v1/bookmarks/${encodeURIComponent(bookmarkId)}/context${qs}`,
      { method: 'GET' },
      ContextWindowSchema
    );
  }

  async updateProjectSharing(
    projectId: string,
    visibility: ProjectVisibility
  ): Promise<Project> {
    const res = await this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/sharing`,
      { method: 'PATCH', body: JSON.stringify({ visibility }) },
      UpdateSharingResponseSchema
    );
    return res.project;
  }

  async addProjectMember(
    projectId: string,
    input: { email: string; role?: ProjectRole }
  ): Promise<ProjectMember> {
    const res = await this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/members`,
      { method: 'POST', body: JSON.stringify(input) },
      AddMemberResponseSchema
    );
    return res.member;
  }

  async updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    const res = await this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'PATCH', body: JSON.stringify({ role }) },
      UpdateMemberRoleResponseSchema
    );
    return res.member;
  }

  async removeProjectMember(
    projectId: string,
    memberId: string
  ): Promise<{ removedId: string }> {
    return this.request(
      `/api/v1/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' }
    );
  }

  async getExclusionSettings(): Promise<ExclusionSettings> {
    return this.request(
      '/api/v1/settings/exclusions',
      { method: 'GET' },
      ExclusionSettingsSchema
    );
  }

  async updateExclusionSettings(
    input: UpdateExclusionsRequest
  ): Promise<ExclusionSettings> {
    return this.request(
      '/api/v1/settings/exclusions',
      { method: 'PUT', body: JSON.stringify(input) },
      ExclusionSettingsSchema
    );
  }
}

export type { BookmarkEntry };
