import {
  type AiStreamEvent,
  type ApiError,
  type BookmarkCardView,
  type BrowsingEvent,
  type CombSuggestInput,
  type ContextWindow,
  type CorrectionAction,
  type CreateBookmarkInput,
  type CreateProjectInput,
  type CreateTaskInput,
  type CreateThemeInput,
  type KnowledgeCard,
  MockQueinbApiClient,
  type MutateWisdomThemeInput,
  type PinGuidingQuestionInput,
  type PinnableCardField,
  type PrivacySettings,
  type Project,
  type ProjectCatchUpBrief,
  type ProjectMember,
  type ProjectRole,
  type ProjectVisibility,
  type QueinbApiClient,
  QueinbContractError,
  type ReadingDepth,
  type StreamCallback,
  type Task,
  type Theme,
  type UnderstandingTab,
  type UpdateBookmarkInput,
  type UpdatePrivacyInput,
  type WisdomRibbonSuggestion,
  type WisdomTraceSnapshot,
  type WorkspaceSnapshot,
} from "@queinb/contracts";

export const DEFAULT_DASHBOARD_ORIGIN = "http://localhost:3003";
export const DEFAULT_API_BASE_URL = `${DEFAULT_DASHBOARD_ORIGIN}/api/v1`;

type NdjsonEnvelope<TResult, TStream = unknown> =
  | { type: "event"; event: AiStreamEvent<TStream> }
  | { type: "result"; data: TResult }
  | { type: "error"; error: ApiError };

function shouldBypassLiveProbeInTest(): boolean {
  const isVitest =
    (typeof process !== "undefined" && Boolean(process.env?.VITEST)) ||
    Boolean((import.meta as unknown as { env?: { VITEST?: boolean } }).env?.VITEST);
  if (!isVitest) return false;
  const fetchFn = globalThis.fetch as unknown as { mock?: unknown } | undefined;
  return !fetchFn?.mock;
}

/**
 * Resilient Extension API Client (v3):
 * Connects to `http://localhost:3003/api/v1` when the local QueinB Hive dashboard is running,
 * syncs the active Worker-Bee persona from `chrome.storage.local`, and falls back seamlessly
 * to an in-memory `MockQueinbApiClient` when offline or in unit tests.
 */
export class ResilientExtensionApiClient implements QueinbApiClient {
  private readonly apiBaseUrl: string;
  private readonly fallbackClient: MockQueinbApiClient;
  private offlineMode: boolean;
  private currentUserId: string;

  constructor(options?: {
    apiBaseUrl?: string;
    initialUserId?: string;
    streamDelayMs?: number;
  }) {
    this.apiBaseUrl = (options?.apiBaseUrl ?? DEFAULT_API_BASE_URL).replace(/\/$/, "");
    this.currentUserId = options?.initialUserId ?? "user-aarav";
    this.fallbackClient = new MockQueinbApiClient({
      initialUserId: this.currentUserId,
      streamDelayMs: options?.streamDelayMs ?? 12,
    });
    this.offlineMode = shouldBypassLiveProbeInTest();
  }

  isUsingFallback(): boolean {
    return this.offlineMode;
  }

  getCurrentUserId(): string {
    return this.currentUserId;
  }

  private headers(): Record<string, string> {
    return {
      "Content-Type": "application/json",
      "x-queinb-user-id": this.currentUserId,
    };
  }

  private async fetchWithTimeout(path: string, init?: RequestInit, timeoutMs = 6000): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(`${this.apiBaseUrl}${path}`, {
        ...init,
        headers: {
          ...this.headers(),
          ...(init?.headers as Record<string, string> | undefined),
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async withFallback<T>(
    httpCall: () => Promise<T>,
    mockCall: () => Promise<T>
  ): Promise<T> {
    if (this.offlineMode) return mockCall();
    try {
      return await httpCall();
    } catch (err) {
      if (err instanceof QueinbContractError) throw err;
      // Do NOT permanently latch offlineMode=true: a slow AI call (e.g. comb-suggest)
      // must never disconnect future createTheme/createProject/createBookmark calls from localhost:3003!
      return mockCall();
    }
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await this.fetchWithTimeout(path, init);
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

  private async requestNdjsonStream<TResult, TStream = unknown>(
    path: string,
    payload: unknown,
    onStream?: StreamCallback<TStream>
  ): Promise<TResult> {
    const res = await this.fetchWithTimeout(
      path,
      { method: "POST", body: JSON.stringify(payload ?? {}) },
      25000
    );

    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      const apiErr: ApiError = errBody?.error ?? {
        code: `HTTP_${res.status}`,
        message: errBody?.message ?? `Streaming request failed (${res.status})`,
        retryable: res.status >= 500 || res.status === 429,
      };
      throw new QueinbContractError(apiErr.code, apiErr.message, apiErr.retryable);
    }

    if (!res.body) return (await res.json()) as TResult;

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
      else if (parsed.type === "error") {
        throw new QueinbContractError(parsed.error.code, parsed.error.message, parsed.error.retryable);
      }
    }

    if (finalResult === undefined) {
      throw new QueinbContractError("STREAM_INCOMPLETE", "Stream ended without validated payload.", true);
    }
    return finalResult;
  }

  async switchPersona(userId: string): Promise<WorkspaceSnapshot> {
    this.currentUserId = userId;
    await this.fallbackClient.switchPersona(userId);
    return this.getWorkspace();
  }

  getWorkspace(): Promise<WorkspaceSnapshot> {
    return this.withFallback(
      () => this.requestJson<WorkspaceSnapshot>("/workspace"),
      () => this.fallbackClient.getWorkspace()
    );
  }

  createTheme(input: CreateThemeInput): Promise<Theme> {
    return this.withFallback(
      () => this.requestJson<Theme>("/themes", { method: "POST", body: JSON.stringify(input) }),
      () => this.fallbackClient.createTheme(input)
    );
  }

  createProject(input: CreateProjectInput): Promise<Project> {
    return this.withFallback(
      () => this.requestJson<Project>("/projects", { method: "POST", body: JSON.stringify(input) }),
      () => this.fallbackClient.createProject(input)
    );
  }

  createTask(input: CreateTaskInput): Promise<Task> {
    return this.withFallback(
      () => this.requestJson<Task>("/tasks", { method: "POST", body: JSON.stringify(input) }),
      () => this.fallbackClient.createTask(input)
    );
  }

  suggestCombAndRibbon(input: CombSuggestInput): Promise<WisdomRibbonSuggestion> {
    return this.withFallback(
      () =>
        this.requestJson<WisdomRibbonSuggestion>("/comb-suggest", {
          method: "POST",
          body: JSON.stringify(input),
        }),
      () => this.fallbackClient.suggestCombAndRibbon(input)
    );
  }

  ingestEvents(events: BrowsingEvent[]): Promise<{ acceptedIds: string[] }> {
    return this.withFallback(
      () =>
        this.requestJson<{ acceptedIds: string[] }>("/events/batch", {
          method: "POST",
          body: JSON.stringify({ events }),
        }),
      () => this.fallbackClient.ingestEvents(events)
    );
  }

  createBookmark(
    input: CreateBookmarkInput,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<BookmarkCardView> {
    return this.withFallback(
      () => this.requestNdjsonStream<BookmarkCardView, KnowledgeCard>("/bookmarks", input, onStream),
      () => this.fallbackClient.createBookmark(input, onStream)
    );
  }

  updateBookmark(bookmarkId: string, input: UpdateBookmarkInput): Promise<BookmarkCardView> {
    return this.withFallback(
      () =>
        this.requestJson<BookmarkCardView>(`/bookmarks/${bookmarkId}`, {
          method: "PATCH",
          body: JSON.stringify(input),
        }),
      () => this.fallbackClient.updateBookmark(bookmarkId, input)
    );
  }

  deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }> {
    return this.withFallback(
      () => this.requestJson<{ deletedId: string }>(`/bookmarks/${bookmarkId}`, { method: "DELETE" }),
      () => this.fallbackClient.deleteBookmark(bookmarkId)
    );
  }

  restoreBookmark(bookmarkId: string): Promise<BookmarkCardView> {
    return this.withFallback(
      () =>
        this.requestJson<BookmarkCardView>(`/bookmarks/${bookmarkId}/restore`, { method: "POST" }),
      () => this.fallbackClient.restoreBookmark(bookmarkId)
    );
  }

  getAllMyCards(filter?: { privateOnly?: boolean }): Promise<BookmarkCardView[]> {
    const qs = filter?.privateOnly ? "?privateOnly=true" : "";
    return this.withFallback(
      async () => (await this.requestJson<{ cards: BookmarkCardView[] }>(`/cards${qs}`)).cards,
      () => this.fallbackClient.getAllMyCards(filter)
    );
  }

  getProjectCards(projectId: string) {
    return this.withFallback(
      () =>
        this.requestJson<{
          project: Project;
          cards: BookmarkCardView[];
          members: ProjectMember[];
        }>(`/projects/${projectId}/cards`),
      () => this.fallbackClient.getProjectCards(projectId)
    );
  }

  getProjectBySlug(slug: string) {
    return this.withFallback(
      () =>
        this.requestJson<{
          project: Project;
          cards: BookmarkCardView[];
          members: ProjectMember[];
        }>(`/projects/by-slug/${slug}`),
      () => this.fallbackClient.getProjectBySlug(slug)
    );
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
    return this.withFallback(
      () => this.requestJson<ContextWindow>(`/bookmarks/${bookmarkId}/context${qs}`),
      () => this.fallbackClient.getContextWindow(bookmarkId, options)
    );
  }

  updateKnowledgeCardField(
    bookmarkId: string,
    field: PinnableCardField,
    value: string | string[] | ReadingDepth
  ): Promise<BookmarkCardView> {
    return this.withFallback(
      () =>
        this.requestJson<BookmarkCardView>(`/bookmarks/${bookmarkId}/card-field`, {
          method: "PATCH",
          body: JSON.stringify({ field, value }),
        }),
      () => this.fallbackClient.updateKnowledgeCardField(bookmarkId, field, value)
    );
  }

  unpinKnowledgeCardField(bookmarkId: string, field: PinnableCardField): Promise<BookmarkCardView> {
    return this.withFallback(
      () =>
        this.requestJson<BookmarkCardView>(`/bookmarks/${bookmarkId}/unpin`, {
          method: "POST",
          body: JSON.stringify({ field }),
        }),
      () => this.fallbackClient.unpinKnowledgeCardField(bookmarkId, field)
    );
  }

  streamRegenerateCard(
    bookmarkId: string,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<KnowledgeCard> {
    return this.withFallback(
      () =>
        this.requestNdjsonStream<KnowledgeCard, KnowledgeCard>(
          `/bookmarks/${bookmarkId}/regenerate`,
          {},
          onStream
        ),
      () => this.fallbackClient.streamRegenerateCard(bookmarkId, onStream)
    );
  }

  streamProjectRefresh(
    projectId: string,
    onStream?: StreamCallback<{ updatedCount: number; skippedCount: number }>
  ): Promise<BookmarkCardView[]> {
    return this.withFallback(
      async () =>
        (
          await this.requestNdjsonStream<
            { cards: BookmarkCardView[] },
            { updatedCount: number; skippedCount: number }
          >(`/projects/${projectId}/refresh`, {}, onStream)
        ).cards,
      () => this.fallbackClient.streamProjectRefresh(projectId, onStream)
    );
  }

  getUnderstandingTab(projectId: string): Promise<UnderstandingTab> {
    return this.withFallback(
      () => this.requestJson<UnderstandingTab>(`/projects/${projectId}/understanding`),
      () => this.fallbackClient.getUnderstandingTab(projectId)
    );
  }

  saveUnderstandingCorrection(
    projectId: string,
    statementId: string,
    action: CorrectionAction,
    userText?: string
  ): Promise<UnderstandingTab> {
    return this.withFallback(
      () =>
        this.requestJson<UnderstandingTab>(`/projects/${projectId}/understanding/corrections`, {
          method: "POST",
          body: JSON.stringify({ statementId, action, userText }),
        }),
      () => this.fallbackClient.saveUnderstandingCorrection(projectId, statementId, action, userText)
    );
  }

  clearUnderstandingCorrection(projectId: string, statementId: string): Promise<UnderstandingTab> {
    return this.withFallback(
      () =>
        this.requestJson<UnderstandingTab>(
          `/projects/${projectId}/understanding/corrections?statementId=${encodeURIComponent(statementId)}`,
          { method: "DELETE" }
        ),
      () => this.fallbackClient.clearUnderstandingCorrection(projectId, statementId)
    );
  }

  streamRefreshUnderstandingTab(
    projectId: string,
    onStream?: StreamCallback<UnderstandingTab>
  ): Promise<UnderstandingTab> {
    return this.withFallback(
      () =>
        this.requestNdjsonStream<UnderstandingTab, UnderstandingTab>(
          `/projects/${projectId}/understanding/stream`,
          {},
          onStream
        ),
      () => this.fallbackClient.streamRefreshUnderstandingTab(projectId, onStream)
    );
  }

  getCatchUpBrief(projectId: string): Promise<ProjectCatchUpBrief> {
    return this.withFallback(
      () => this.requestJson<ProjectCatchUpBrief>(`/projects/${projectId}/catch-up`),
      () => this.fallbackClient.getCatchUpBrief(projectId)
    );
  }

  streamCatchUpBrief(
    projectId: string,
    onStream?: StreamCallback<ProjectCatchUpBrief>
  ): Promise<ProjectCatchUpBrief> {
    return this.withFallback(
      () =>
        this.requestNdjsonStream<ProjectCatchUpBrief, ProjectCatchUpBrief>(
          `/projects/${projectId}/catch-up/stream`,
          {},
          onStream
        ),
      () => this.fallbackClient.streamCatchUpBrief(projectId, onStream)
    );
  }

  getWisdomTrace(projectId: string): Promise<WisdomTraceSnapshot> {
    return this.withFallback(
      () => this.requestJson<WisdomTraceSnapshot>(`/projects/${projectId}/wisdom-trace`),
      () => this.fallbackClient.getWisdomTrace(projectId)
    );
  }

  streamDecodeWisdomTrace(
    projectId: string,
    onStream?: StreamCallback<WisdomTraceSnapshot>
  ): Promise<WisdomTraceSnapshot> {
    return this.withFallback(
      () =>
        this.requestNdjsonStream<WisdomTraceSnapshot, WisdomTraceSnapshot>(
          `/projects/${projectId}/wisdom-trace/stream`,
          {},
          onStream
        ),
      () => this.fallbackClient.streamDecodeWisdomTrace(projectId, onStream)
    );
  }

  pinGuidingQuestion(
    projectId: string,
    input: PinGuidingQuestionInput
  ): Promise<WisdomTraceSnapshot> {
    return this.withFallback(
      () =>
        this.requestJson<WisdomTraceSnapshot>(`/projects/${projectId}/wisdom-trace/pin`, {
          method: "POST",
          body: JSON.stringify(input),
        }),
      () => this.fallbackClient.pinGuidingQuestion(projectId, input)
    );
  }

  mutateWisdomTheme(
    projectId: string,
    input: MutateWisdomThemeInput
  ): Promise<{ trace: WisdomTraceSnapshot; promotedProject?: Project }> {
    return this.withFallback(
      () =>
        this.requestJson<{ trace: WisdomTraceSnapshot; promotedProject?: Project }>(
          `/projects/${projectId}/wisdom-trace/mutate`,
          { method: "POST", body: JSON.stringify(input) }
        ),
      () => this.fallbackClient.mutateWisdomTheme(projectId, input)
    );
  }

  restoreDismissedWisdomTheme(projectId: string, themeId: string): Promise<WisdomTraceSnapshot> {
    return this.withFallback(
      () =>
        this.requestJson<WisdomTraceSnapshot>(`/projects/${projectId}/wisdom-trace/restore`, {
          method: "POST",
          body: JSON.stringify({ themeId }),
        }),
      () => this.fallbackClient.restoreDismissedWisdomTheme(projectId, themeId)
    );
  }

  getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    return this.withFallback(
      async () =>
        (await this.requestJson<{ members: ProjectMember[] }>(`/projects/${projectId}/members`))
          .members,
      () => this.fallbackClient.getProjectMembers(projectId)
    );
  }

  updateProjectSharing(projectId: string, visibility: ProjectVisibility): Promise<Project> {
    return this.withFallback(
      () =>
        this.requestJson<Project>(`/projects/${projectId}/sharing`, {
          method: "PATCH",
          body: JSON.stringify({ visibility }),
        }),
      () => this.fallbackClient.updateProjectSharing(projectId, visibility)
    );
  }

  inviteProjectMember(
    projectId: string,
    email: string,
    role?: ProjectRole,
    displayName?: string
  ): Promise<ProjectMember> {
    return this.withFallback(
      () =>
        this.requestJson<ProjectMember>(`/projects/${projectId}/members`, {
          method: "POST",
          body: JSON.stringify({ email, role, displayName }),
        }),
      () => this.fallbackClient.inviteProjectMember(projectId, email, role, displayName)
    );
  }

  updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    return this.withFallback(
      () =>
        this.requestJson<ProjectMember>(`/projects/${projectId}/members/${memberId}`, {
          method: "PATCH",
          body: JSON.stringify({ role }),
        }),
      () => this.fallbackClient.updateProjectMemberRole(projectId, memberId, role)
    );
  }

  removeProjectMember(projectId: string, memberId: string): Promise<void> {
    return this.withFallback(
      async () => {
        await this.requestJson<{ ok: boolean }>(`/projects/${projectId}/members/${memberId}`, {
          method: "DELETE",
        });
      },
      () => this.fallbackClient.removeProjectMember(projectId, memberId)
    );
  }

  getPrivacySettings(): Promise<PrivacySettings> {
    return this.withFallback(
      () => this.requestJson<PrivacySettings>("/settings/privacy"),
      () => this.fallbackClient.getPrivacySettings()
    );
  }

  updatePrivacySettings(input: UpdatePrivacyInput): Promise<PrivacySettings> {
    return this.withFallback(
      () =>
        this.requestJson<PrivacySettings>("/settings/privacy", {
          method: "PUT",
          body: JSON.stringify(input),
        }),
      () => this.fallbackClient.updatePrivacySettings(input)
    );
  }
}
