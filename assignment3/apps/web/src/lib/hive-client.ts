import {
  AiStreamEvent,
  ApiError,
  BookmarkCardView,
  BrowsingEvent,
  CombSuggestInput,
  ContextWindow,
  CorrectionAction,
  CreateBookmarkInput,
  CreateProjectInput,
  CreateTaskInput,
  CreateThemeInput,
  KnowledgeCard,
  MutateWisdomThemeInput,
  PinGuidingQuestionInput,
  PinnableCardField,
  PrivacySettings,
  Project,
  ProjectCatchUpBrief,
  ProjectMember,
  ProjectRole,
  ProjectVisibility,
  QueinbApiClient,
  QueinbContractError,
  ReadingDepth,
  StreamCallback,
  Task,
  Theme,
  UnderstandingTab,
  UpdateBookmarkInput,
  UpdatePrivacyInput,
  WisdomRibbonSuggestion,
  WisdomTraceSnapshot,
  WorkspaceSnapshot,
} from "@queinb/contracts";

export type NdjsonEnvelope<TResult, TStream = unknown> =
  | { type: "event"; event: AiStreamEvent<TStream> }
  | { type: "result"; data: TResult }
  | { type: "error"; error: ApiError };

const USER_STORAGE_KEY = "queinb.v3.activeUserId";

export class HttpQueinbApiClient implements QueinbApiClient {
  private currentUserId: string;
  private baseUrl: string;

  constructor(baseUrl = "", initialUserId = "user-aarav") {
    this.baseUrl = baseUrl;
    if (typeof window !== "undefined") {
      this.currentUserId = window.localStorage.getItem(USER_STORAGE_KEY) || initialUserId;
    } else {
      this.currentUserId = initialUserId;
    }
  }

  getCurrentUserId(): string {
    return this.currentUserId;
  }

  private setUserId(userId: string) {
    this.currentUserId = userId;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(USER_STORAGE_KEY, userId);
    }
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    return {
      "Content-Type": "application/json",
      "x-queinb-user-id": this.currentUserId,
      ...extra,
    };
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: this.headers(init?.headers as Record<string, string> | undefined),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const apiErr: ApiError = body?.error ?? {
        code: `HTTP_${res.status}`,
        message: body?.message ?? `Request failed (${res.status})`,
        retryable: res.status >= 500 || res.status === 429,
      };
      throw new QueinbContractError(apiErr.code, apiErr.message, apiErr.retryable, apiErr.details);
    }
    return body as T;
  }

  private async requestStream<TResult, TStream = unknown>(
    path: string,
    bodyPayload: unknown,
    onStream?: StreamCallback<TStream>
  ): Promise<TResult> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(bodyPayload ?? {}),
    });

    if (!res.ok || !res.body) {
      const errBody = await res.json().catch(() => null);
      const apiErr: ApiError = errBody?.error ?? {
        code: `HTTP_${res.status}`,
        message: errBody?.message ?? `Streaming request failed (${res.status})`,
        retryable: res.status >= 500 || res.status === 429,
      };
      throw new QueinbContractError(apiErr.code, apiErr.message, apiErr.retryable);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: TResult | undefined;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        const parsed = JSON.parse(line) as NdjsonEnvelope<TResult, TStream>;
        if (parsed.type === "event") onStream?.(parsed.event);
        else if (parsed.type === "result") finalResult = parsed.data;
        else if (parsed.type === "error") {
          throw new QueinbContractError(
            parsed.error.code,
            parsed.error.message,
            parsed.error.retryable,
            parsed.error.details
          );
        }
      }
    }

    if (buffer.trim()) {
      const parsed = JSON.parse(buffer.trim()) as NdjsonEnvelope<TResult, TStream>;
      if (parsed.type === "result") finalResult = parsed.data;
      if (parsed.type === "error") {
        throw new QueinbContractError(parsed.error.code, parsed.error.message, parsed.error.retryable);
      }
    }

    if (finalResult === undefined) {
      throw new QueinbContractError("STREAM_INCOMPLETE", "Stream ended without validated payload.", true);
    }
    return finalResult;
  }

  async switchPersona(userId: string): Promise<WorkspaceSnapshot> {
    this.setUserId(userId);
    return this.getWorkspace();
  }

  getWorkspace(): Promise<WorkspaceSnapshot> {
    return this.requestJson<WorkspaceSnapshot>("/api/v1/workspace");
  }

  createTheme(input: CreateThemeInput): Promise<Theme> {
    return this.requestJson<Theme>("/api/v1/themes", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  createProject(input: CreateProjectInput): Promise<Project> {
    return this.requestJson<Project>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  createTask(input: CreateTaskInput): Promise<Task> {
    return this.requestJson<Task>("/api/v1/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  suggestCombAndRibbon(input: CombSuggestInput): Promise<WisdomRibbonSuggestion> {
    return this.requestJson<WisdomRibbonSuggestion>("/api/v1/comb-suggest", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  ingestEvents(events: BrowsingEvent[]): Promise<{ acceptedIds: string[] }> {
    return this.requestJson<{ acceptedIds: string[] }>("/api/v1/events/batch", {
      method: "POST",
      body: JSON.stringify({ events }),
    });
  }

  createBookmark(
    input: CreateBookmarkInput,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<BookmarkCardView> {
    return this.requestStream<BookmarkCardView, KnowledgeCard>("/api/v1/bookmarks", input, onStream);
  }

  updateBookmark(bookmarkId: string, input: UpdateBookmarkInput): Promise<BookmarkCardView> {
    return this.requestJson<BookmarkCardView>(`/api/v1/bookmarks/${bookmarkId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }> {
    return this.requestJson<{ deletedId: string }>(`/api/v1/bookmarks/${bookmarkId}`, {
      method: "DELETE",
    });
  }

  restoreBookmark(bookmarkId: string): Promise<BookmarkCardView> {
    return this.requestJson<BookmarkCardView>(`/api/v1/bookmarks/${bookmarkId}/restore`, {
      method: "POST",
    });
  }

  async getAllMyCards(filter?: { privateOnly?: boolean }): Promise<BookmarkCardView[]> {
    const qs = filter?.privateOnly ? "?privateOnly=true" : "";
    const res = await this.requestJson<{ cards: BookmarkCardView[] }>(`/api/v1/cards${qs}`);
    return res.cards;
  }

  getProjectCards(projectId: string) {
    return this.requestJson<{
      project: Project;
      cards: BookmarkCardView[];
      members: ProjectMember[];
    }>(`/api/v1/projects/${projectId}/cards`);
  }

  getProjectBySlug(slug: string) {
    return this.requestJson<{
      project: Project;
      cards: BookmarkCardView[];
      members: ProjectMember[];
    }>(`/api/v1/projects/by-slug/${slug}`);
  }

  getContextWindow(
    bookmarkId: string,
    options?: { beforeOffset?: number; afterOffset?: number; limit?: number }
  ): Promise<ContextWindow> {
    const params = new URLSearchParams();
    if (options?.beforeOffset !== undefined) params.set("beforeOffset", String(options.beforeOffset));
    if (options?.afterOffset !== undefined) params.set("afterOffset", String(options.afterOffset));
    if (options?.limit !== undefined) params.set("limit", String(options.limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return this.requestJson<ContextWindow>(`/api/v1/bookmarks/${bookmarkId}/context${qs}`);
  }

  updateKnowledgeCardField(
    bookmarkId: string,
    field: PinnableCardField,
    value: string | string[] | ReadingDepth
  ): Promise<BookmarkCardView> {
    return this.requestJson<BookmarkCardView>(`/api/v1/bookmarks/${bookmarkId}/card-field`, {
      method: "PATCH",
      body: JSON.stringify({ field, value }),
    });
  }

  unpinKnowledgeCardField(bookmarkId: string, field: PinnableCardField): Promise<BookmarkCardView> {
    return this.requestJson<BookmarkCardView>(`/api/v1/bookmarks/${bookmarkId}/unpin`, {
      method: "POST",
      body: JSON.stringify({ field }),
    });
  }

  streamRegenerateCard(
    bookmarkId: string,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<KnowledgeCard> {
    return this.requestStream<KnowledgeCard, KnowledgeCard>(
      `/api/v1/bookmarks/${bookmarkId}/regenerate`,
      {},
      onStream
    );
  }

  async streamProjectRefresh(
    projectId: string,
    onStream?: StreamCallback<{ updatedCount: number; skippedCount: number }>
  ): Promise<BookmarkCardView[]> {
    const res = await this.requestStream<
      { cards: BookmarkCardView[] },
      { updatedCount: number; skippedCount: number }
    >(`/api/v1/projects/${projectId}/refresh`, {}, onStream);
    return res.cards;
  }

  getUnderstandingTab(projectId: string): Promise<UnderstandingTab> {
    return this.requestJson<UnderstandingTab>(`/api/v1/projects/${projectId}/understanding`);
  }

  saveUnderstandingCorrection(
    projectId: string,
    statementId: string,
    action: CorrectionAction,
    userText?: string
  ): Promise<UnderstandingTab> {
    return this.requestJson<UnderstandingTab>(
      `/api/v1/projects/${projectId}/understanding/corrections`,
      {
        method: "POST",
        body: JSON.stringify({ statementId, action, userText }),
      }
    );
  }

  clearUnderstandingCorrection(projectId: string, statementId: string): Promise<UnderstandingTab> {
    return this.requestJson<UnderstandingTab>(
      `/api/v1/projects/${projectId}/understanding/corrections?statementId=${encodeURIComponent(statementId)}`,
      { method: "DELETE" }
    );
  }

  streamRefreshUnderstandingTab(
    projectId: string,
    onStream?: StreamCallback<UnderstandingTab>
  ): Promise<UnderstandingTab> {
    return this.requestStream<UnderstandingTab, UnderstandingTab>(
      `/api/v1/projects/${projectId}/understanding/stream`,
      {},
      onStream
    );
  }

  getCatchUpBrief(projectId: string): Promise<ProjectCatchUpBrief> {
    return this.requestJson<ProjectCatchUpBrief>(`/api/v1/projects/${projectId}/catch-up`);
  }

  streamCatchUpBrief(
    projectId: string,
    onStream?: StreamCallback<ProjectCatchUpBrief>
  ): Promise<ProjectCatchUpBrief> {
    return this.requestStream<ProjectCatchUpBrief, ProjectCatchUpBrief>(
      `/api/v1/projects/${projectId}/catch-up/stream`,
      {},
      onStream
    );
  }

  getWisdomTrace(projectId: string): Promise<WisdomTraceSnapshot> {
    return this.requestJson<WisdomTraceSnapshot>(`/api/v1/projects/${projectId}/wisdom-trace`);
  }

  streamDecodeWisdomTrace(
    projectId: string,
    onStream?: StreamCallback<WisdomTraceSnapshot>
  ): Promise<WisdomTraceSnapshot> {
    return this.requestStream<WisdomTraceSnapshot, WisdomTraceSnapshot>(
      `/api/v1/projects/${projectId}/wisdom-trace/stream`,
      {},
      onStream
    );
  }

  pinGuidingQuestion(
    projectId: string,
    input: PinGuidingQuestionInput
  ): Promise<WisdomTraceSnapshot> {
    return this.requestJson<WisdomTraceSnapshot>(
      `/api/v1/projects/${projectId}/wisdom-trace/pin`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  }

  mutateWisdomTheme(
    projectId: string,
    input: MutateWisdomThemeInput
  ): Promise<{ trace: WisdomTraceSnapshot; promotedProject?: Project }> {
    return this.requestJson<{ trace: WisdomTraceSnapshot; promotedProject?: Project }>(
      `/api/v1/projects/${projectId}/wisdom-trace/mutate`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  }

  restoreDismissedWisdomTheme(projectId: string, themeId: string): Promise<WisdomTraceSnapshot> {
    return this.requestJson<WisdomTraceSnapshot>(
      `/api/v1/projects/${projectId}/wisdom-trace/restore`,
      {
        method: "POST",
        body: JSON.stringify({ themeId }),
      }
    );
  }

  async getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    const res = await this.requestJson<{ members: ProjectMember[] }>(
      `/api/v1/projects/${projectId}/members`
    );
    return res.members;
  }

  updateProjectSharing(projectId: string, visibility: ProjectVisibility): Promise<Project> {
    return this.requestJson<Project>(`/api/v1/projects/${projectId}/sharing`, {
      method: "PATCH",
      body: JSON.stringify({ visibility }),
    });
  }

  inviteProjectMember(
    projectId: string,
    email: string,
    role: ProjectRole = "member",
    displayName?: string
  ): Promise<ProjectMember> {
    return this.requestJson<ProjectMember>(`/api/v1/projects/${projectId}/members`, {
      method: "POST",
      body: JSON.stringify({ email, role, displayName }),
    });
  }

  updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    return this.requestJson<ProjectMember>(
      `/api/v1/projects/${projectId}/members/${memberId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }
    );
  }

  async removeProjectMember(projectId: string, memberId: string): Promise<void> {
    await this.requestJson<{ ok: boolean }>(
      `/api/v1/projects/${projectId}/members/${memberId}`,
      { method: "DELETE" }
    );
  }

  getPrivacySettings(): Promise<PrivacySettings> {
    return this.requestJson<PrivacySettings>("/api/v1/settings/privacy");
  }

  updatePrivacySettings(input: UpdatePrivacyInput): Promise<PrivacySettings> {
    return this.requestJson<PrivacySettings>("/api/v1/settings/privacy", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  }
}
