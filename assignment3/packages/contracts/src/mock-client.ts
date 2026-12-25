import {
  CombSuggestInput,
  CreateBookmarkInput,
  CreateBookmarkInputSchema,
  CreateProjectInput,
  CreateProjectInputSchema,
  CreateTaskInput,
  CreateTaskInputSchema,
  CreateThemeInput,
  CreateThemeInputSchema,
  InviteMemberInputSchema,
  MutateWisdomThemeInput,
  PinGuidingQuestionInput,
  PinGuidingQuestionInputSchema,
  QueinbApiClient,
  StreamCallback,
  UpdateBookmarkInput,
  UpdatePrivacyInput,
} from "./api.js";
import {
  ApiError,
  BookmarkCardView,
  BookmarkEntry,
  BrowsingEvent,
  ClaimComparison,
  ContextWindow,
  CorrectionAction,
  KnowledgeCard,
  KnowledgeCardPagePart,
  LatentWisdomTheme,
  MemberStanding,
  ObjectiveTraceItem,
  PinnableCardField,
  PrivacySettings,
  Project,
  ProjectCatchUpBrief,
  ProjectMember,
  ProjectRole,
  ProjectVisibility,
  ReadingDepth,
  ReadingPathStep,
  Task,
  Theme,
  UnderstandingTab,
  WisdomRibbonSuggestion,
  WisdomTraceSnapshot,
  WorkspaceSnapshot,
  buildTrailHeadline,
  getDefaultBookmarkVisibility,
} from "./domain.js";
import { SeedDatabase, createInitialSeedDatabase } from "./seed-data.js";

export class QueinbContractError extends Error {
  readonly apiError: ApiError;

  constructor(code: string, message: string, retryable = false, details?: Record<string, unknown>) {
    super(message);
    this.name = "QueinbContractError";
    this.apiError = { code, message, retryable, details };
  }
}

export interface MockClientOptions {
  initialUserId?: string;
  streamDelayMs?: number;
  seed?: SeedDatabase;
  consoleLogger?: (line: string) => void;
}

const sleep = (ms: number) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "web.resource";
  }
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `hive-${Date.now()}`
  );
}

export class MockQueinbApiClient implements QueinbApiClient {
  private db: SeedDatabase;
  private currentUserId: string;
  private streamDelayMs: number;
  private consoleLogger?: (line: string) => void;
  private deletedBookmarks = new Map<
    string,
    { entry: BookmarkEntry; card: KnowledgeCard | null }
  >();
  private dismissedThemes = new Map<string, LatentWisdomTheme>();
  private pagePartCache = new Map<string, KnowledgeCardPagePart>();

  constructor(options: MockClientOptions = {}) {
    this.db = options.seed ?? createInitialSeedDatabase();
    this.currentUserId = options.initialUserId ?? "user-aarav";
    this.streamDelayMs = options.streamDelayMs ?? 150;
    this.consoleLogger = options.consoleLogger;

    for (const bm of this.db.bookmarks) {
      const card = this.db.knowledgeCards[bm.id];
      if (card) {
        this.pagePartCache.set(bm.url, card.pagePart);
      }
    }
  }

  private logAgentStep(lines: string[]) {
    if (!this.consoleLogger) return;
    for (const line of lines) {
      this.consoleLogger(line);
    }
  }

  getCurrentUserId(): string {
    return this.currentUserId;
  }

  private getCurrentUser() {
    const user = this.db.users.find((u) => u.id === this.currentUserId);
    if (!user) {
      throw new QueinbContractError("UNAUTHORIZED", "Signed-in user not found.");
    }
    return user;
  }

  private getUserPrivacy(userId = this.currentUserId): PrivacySettings {
    if (!this.db.privacyByUser[userId]) {
      this.db.privacyByUser[userId] = {
        captureEnabled: true,
        aiEnabled: true,
        intentGuardBeesEnabled: true,
        localWisdomRetentionDays: 30,
        builtInExclusions: ["incognito", "banking", "personal_email"],
        customExcludedDomains: [],
        dailyAiUsed: 0,
        dailyAiLimit: 100,
        captureCoach: { shieldedSensitivePages: 0, bouncesMerged: 0, adaptations: [] },
      };
    }
    return this.db.privacyByUser[userId];
  }

  private getMemberRole(projectId: string, userId = this.currentUserId): ProjectRole | null {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) return null;
    if (project.createdBy === userId) return "admin";
    const member = this.db.members.find(
      (m) => m.projectId === projectId && m.userId === userId
    );
    return member?.role ?? null;
  }

  private assertCanViewProject(project: Project, userId = this.currentUserId): ProjectRole | null {
    const role = this.getMemberRole(project.id, userId);
    if (project.visibility === "personal" && project.createdBy !== userId) {
      throw new QueinbContractError("FORBIDDEN", "This Personal hive is private to its owner.");
    }
    if (project.visibility === "private_group" && !role) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Only invited hive members can view this Email Group project."
      );
    }
    return role;
  }

  private assertProjectMember(project: Project, userId = this.currentUserId): ProjectRole {
    const role = this.assertCanViewProject(project, userId);
    if (!role) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Public viewers have read-only access; only added members can contribute."
      );
    }
    return role;
  }

  private assertProjectAdmin(project: Project, userId = this.currentUserId): void {
    const role = this.getMemberRole(project.id, userId);
    if (role !== "admin") {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Only Project Admins can manage visibility and member roles."
      );
    }
  }

  private decorateProject(project: Project): Project {
    const count = this.db.members.filter((m) => m.projectId === project.id).length;
    return {
      ...project,
      myRole: this.getMemberRole(project.id),
      memberCount: Math.max(1, count),
    };
  }

  private computeTrailEvents(entry: BookmarkEntry) {
    const userEvents = this.db.events
      .filter((e) => e.userId === entry.creatorId)
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

    const anchorIdx = entry.anchorEventId
      ? userEvents.findIndex((e) => e.id === entry.anchorEventId)
      : -1;

    let beforeAll: BrowsingEvent[] = [];
    let afterAll: BrowsingEvent[] = [];

    if (anchorIdx >= 0) {
      beforeAll = userEvents.slice(0, anchorIdx);
      afterAll = userEvents.slice(anchorIdx + 1);
    } else {
      beforeAll = userEvents.filter((e) => e.startedAt < entry.createdAt);
      afterAll = userEvents.filter((e) => e.startedAt >= entry.createdAt);
    }

    const anchorId = entry.anchorEventId;
    const windowIds = new Set([
      ...beforeAll.slice(-5).map((e) => e.id),
      ...afterAll.slice(0, 5).map((e) => e.id),
    ]);

    const clickLinkedEvents = anchorId
      ? userEvents.filter(
          (e) =>
            (e.clickSourceEventId === anchorId ||
              userEvents[anchorIdx]?.clickSourceEventId === e.id) &&
            !windowIds.has(e.id)
        )
      : [];

    return { beforeAll, afterAll, clickLinkedEvents };
  }

  private toCardView(entry: BookmarkEntry): BookmarkCardView {
    const { beforeAll, afterAll, clickLinkedEvents } = this.computeTrailEvents(entry);
    const beforeSlice = beforeAll.slice(-5);
    const afterSlice = afterAll.slice(0, 5);
    return {
      ...entry,
      knowledgeCard: this.db.knowledgeCards[entry.id] ?? null,
      shortTrailSummary: buildTrailHeadline(beforeSlice, afterSlice, clickLinkedEvents),
      beforeCount: beforeSlice.length,
      afterCount: afterSlice.length,
      clickLinkedCount: clickLinkedEvents.length,
      canEdit: entry.creatorId === this.currentUserId,
    };
  }

  private consumeAiQuota(): void {
    const privacy = this.getUserPrivacy();
    if (!privacy.aiEnabled) {
      throw new QueinbContractError(
        "AI_DISABLED",
        "AI Processing is currently paused. Switch AI On in Settings or the extension popover."
      );
    }
    if (privacy.dailyAiUsed >= privacy.dailyAiLimit) {
      throw new QueinbContractError(
        "DAILY_QUOTA_REACHED",
        "Daily free-tier AI limit reached. Bookmarking still works normally; AI resumes tomorrow."
      );
    }
    privacy.dailyAiUsed += 1;
  }

  async switchPersona(userId: string): Promise<WorkspaceSnapshot> {
    const exists = this.db.users.find((u) => u.id === userId);
    if (!exists) {
      throw new QueinbContractError("NOT_FOUND", `Unknown persona: ${userId}`);
    }
    this.currentUserId = userId;
    return this.getWorkspace();
  }

  async getWorkspace(): Promise<WorkspaceSnapshot> {
    const currentUser = this.getCurrentUser();
    const visibleProjects = this.db.projects
      .filter((p) => {
        if (p.visibility === "public") return true;
        if (p.createdBy === this.currentUserId) return true;
        return this.getMemberRole(p.id) !== null;
      })
      .map((p) => this.decorateProject(p));

    const visibleThemeIds = new Set(visibleProjects.map((p) => p.themeId));
    const themes = this.db.themes.filter(
      (t) => t.ownerId === this.currentUserId || visibleThemeIds.has(t.id)
    );
    const visibleProjectIds = new Set(visibleProjects.map((p) => p.id));
    const tasks = this.db.tasks.filter((t) => visibleProjectIds.has(t.projectId));

    return {
      currentUser,
      availablePersonas: [...this.db.users],
      themes,
      projects: visibleProjects,
      tasks,
      privacy: structuredClone(this.getUserPrivacy()),
    };
  }

  async createTheme(input: CreateThemeInput): Promise<Theme> {
    const parsed = CreateThemeInputSchema.parse(input);
    const theme: Theme = {
      id: `theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerId: this.currentUserId,
      name: parsed.name,
      createdAt: new Date().toISOString(),
    };
    this.db.themes.push(theme);
    return theme;
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const parsed = CreateProjectInputSchema.parse(input);
    const user = this.getCurrentUser();
    const now = new Date().toISOString();
    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const project: Project = {
      id,
      themeId: parsed.themeId,
      name: parsed.name,
      slug: `${slugify(parsed.name)}-${id.slice(-4)}`,
      goal: parsed.goal,
      visibility: parsed.visibility,
      createdBy: user.id,
      myRole: "admin",
      memberCount: 1,
      lastRefreshedAt: now,
      createdAt: now,
    };
    this.db.projects.push(project);
    this.db.members.push({
      id: `mem-${Date.now()}`,
      projectId: id,
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarInitials: user.avatarInitials,
      role: "admin",
      invitedAt: now,
    });
    return this.decorateProject(project);
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const parsed = CreateTaskInputSchema.parse(input);
    const project = this.db.projects.find((p) => p.id === parsed.projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);

    const task: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: parsed.projectId,
      name: parsed.name,
      createdAt: new Date().toISOString(),
    };
    this.db.tasks.push(task);
    return task;
  }

  // Comb Organizer Agent + S1 Wisdom Ribbon Suggestion
  async suggestCombAndRibbon(input: CombSuggestInput): Promise<WisdomRibbonSuggestion> {
    const snap = await this.getWorkspace();
    const contributable = snap.projects.filter((p) => p.myRole === "admin" || p.myRole === "member");
    const text = `${input.title} ${input.url} ${input.excerpt}`.toLowerCase();

    let matchedProject =
      contributable.find((p) => {
        const words = `${p.name} ${p.goal}`
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => w.length > 4);
        return words.some((w) => text.includes(w));
      }) ?? contributable[0] ?? snap.projects[0];

    const projectTasks = snap.tasks.filter((t) => t.projectId === matchedProject.id);
    const matchedTask =
      projectTasks.find((t) =>
        t.name
          .toLowerCase()
          .split(/\W+/)
          .filter((w) => w.length > 3)
          .some((w) => text.includes(w))
      ) ?? projectTasks[0] ?? null;

    const myThemes = this.db.userThemesByUser[this.currentUserId] ?? [];
    const latent = myThemes[0] ?? null;
    const isStrongMatch = /solar|battery|inverter|panel|kwh|subsidy|sourdough|compost|balcony/.test(
      text
    );

    this.logAgentStep([
      `\n============================================================`,
      `[Agent: comb_organizer] Matching page "${input.title.slice(0, 50)}"`,
      `--- Iteration 1/2 ---`,
      `LLM Response: {"tool_name": "list_user_hives_and_tasks", "tool_arguments": {"user_id": "${this.currentUserId}"}}`,
      `Calling tool: list_user_hives_and_tasks({'user_id': '${this.currentUserId}'})`,
      `Tool Result: {"projects": ${contributable.length}, "tasks": ${projectTasks.length}}`,
      `--- Iteration 2/2 ---`,
      `LLM Response: {"answer": {"suggestedProjectId": "${matchedProject.id}", "objectiveAlignment": "${isStrongMatch ? "strong" : "detour"}"}}`,
      `============================================================`,
    ]);

    return {
      objectiveAlignment: isStrongMatch ? "strong" : "detour",
      objectiveLabel: isStrongMatch
        ? `Strong match for "${matchedProject.name}"`
        : `Detour outside "${matchedProject.name}" objective`,
      latentThemeLabel: latent?.title ?? "Building a self-reliant, low-waste home",
      latentThemeSeason: latent?.season ?? "emerging",
      suggestedThemeId: matchedProject.themeId,
      suggestedProjectId: matchedProject.id,
      suggestedTaskId: matchedTask?.id ?? null,
      combReason: `Comb Organizer matched "${matchedProject.name}"${matchedTask ? ` › ${matchedTask.name}` : ""} from your active hives.`,
    };
  }

  async ingestEvents(events: BrowsingEvent[]): Promise<{ acceptedIds: string[] }> {
    const privacy = this.getUserPrivacy();
    if (!privacy.captureEnabled) return { acceptedIds: [] };

    const acceptedIds: string[] = [];
    for (const evt of events) {
      const blocked = privacy.customExcludedDomains.some(
        (d) => evt.domain === d || evt.domain.endsWith(`.${d}`)
      );
      if (blocked) continue;
      const enriched: BrowsingEvent = {
        ...evt,
        localWisdom: evt.localWisdom ?? {
          takeaway: `Distilled Local Wisdom from ${evt.title} (${evt.domain}).`,
          honeyRelation: "Compared against active hive Collective Understanding.",
          trailThread: "Linked to preceding foraging session.",
          objectiveAlignment: evt.readingDepth === "deep" ? "strong" : "moderate",
          emergentThemeHint: null,
        },
        aiTrailSummary:
          evt.aiTrailSummary ||
          `${evt.readingDepth === "deep" ? "Deep-read" : "Visited"} ${evt.title} on ${evt.domain} (${Math.max(1, Math.round(evt.dwellMs / 1000))}s).`,
      };
      this.db.events.push(enriched);
      acceptedIds.push(evt.id);
    }
    return { acceptedIds };
  }

  private buildCardFromBookmark(
    entry: BookmarkEntry,
    input?: Partial<CreateBookmarkInput>,
    existing?: KnowledgeCard
  ): KnowledgeCard {
    const now = new Date().toISOString();
    let pagePart = this.pagePartCache.get(entry.url);
    if (!pagePart) {
      const excerpt = input?.prunedExcerpt?.trim();
      pagePart = {
        aiSummary: excerpt
          ? `Synthesized from attention-pruned page text: ${excerpt.slice(0, 220)}${excerpt.length > 220 ? "…" : ""}`
          : `${entry.title} (${entry.domain}) provides practical guidance and trade-offs directly relevant to this Project hive.`,
        keyClaims: [
          input?.highlights?.[0] ||
            `Core claim extracted from ${entry.domain} after on-device pruning.`,
          `Base page claims cached once by URL content hash so teammates never pay duplicate token cost.`,
        ],
        contentHash: `sha256:${slugify(entry.url).slice(0, 24)}`,
      };
      this.pagePartCache.set(entry.url, pagePart);
    }

    const projectCards = this.db.bookmarks.filter(
      (b) => b.projectId === entry.projectId && b.id !== entry.id && b.creatorId === entry.creatorId
    );

    const freshPersonal = {
      personalTakeaways: [
        entry.userInsight
          ? `Grounded in your insight: "${entry.userInsight.slice(0, 140)}${entry.userInsight.length > 140 ? "…" : ""}"`
          : `Shaped around the deep-read passages you lingered on at ${entry.domain}.`,
        input?.highlights?.[0]
          ? `Highlighted signal: "${input.highlights[0].slice(0, 120)}"`
          : "Aligned with your surrounding Local-Wisdom foraging trail.",
      ],
      concepts: [
        { name: entry.title.split(" ").slice(0, 3).join(" "), weight: 0.91 },
        { name: `${entry.domain} Guide`, weight: 0.78 },
      ],
      readingDepth: input?.readingDepth ?? existing?.personalPart.readingDepth ?? "moderate",
      connections:
        projectCards.length > 0
          ? [`Connected via Selective Synergy to "${projectCards[0].title}".`]
          : ["Foundational honeycomb cell in this Project hive."],
    };

    const pinned = existing?.pinnedFields ?? [];
    return {
      bookmarkId: entry.id,
      pagePart: {
        aiSummary:
          pinned.includes("aiSummary") && existing
            ? existing.pagePart.aiSummary
            : pagePart.aiSummary,
        keyClaims:
          pinned.includes("keyClaims") && existing
            ? existing.pagePart.keyClaims
            : pagePart.keyClaims,
        contentHash: pagePart.contentHash,
      },
      personalPart: {
        personalTakeaways:
          pinned.includes("personalTakeaways") && existing
            ? existing.personalPart.personalTakeaways
            : freshPersonal.personalTakeaways,
        concepts: freshPersonal.concepts,
        readingDepth:
          pinned.includes("readingDepth") && existing
            ? existing.personalPart.readingDepth
            : freshPersonal.readingDepth,
        connections:
          pinned.includes("connections") && existing
            ? existing.personalPart.connections
            : freshPersonal.connections,
      },
      pinnedFields: [...pinned],
      status: "ready",
      lastUpdatedAt: now,
    };
  }

  async createBookmark(
    input: CreateBookmarkInput,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<BookmarkCardView> {
    const parsed = CreateBookmarkInputSchema.parse(input);
    const project = this.db.projects.find((p) => p.id === parsed.projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Target Project not found.");
    this.assertProjectMember(project);

    const user = this.getCurrentUser();
    const now = new Date().toISOString();
    const id = `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const visibility = parsed.visibility ?? getDefaultBookmarkVisibility(project.visibility);

    const entry: BookmarkEntry = {
      id,
      creatorId: user.id,
      creatorName: user.displayName,
      creatorInitials: user.avatarInitials,
      url: parsed.url,
      domain: extractDomain(parsed.url),
      title: parsed.title,
      userInsight: parsed.userInsight,
      visibility,
      themeId: parsed.themeId,
      projectId: parsed.projectId,
      taskId: parsed.taskId ?? null,
      anchorEventId: null,
      createdAt: now,
      updatedAt: now,
    };

    this.db.bookmarks.unshift(entry);

    const privacy = this.getUserPrivacy();
    if (privacy.aiEnabled && privacy.dailyAiUsed < privacy.dailyAiLimit) {
      privacy.dailyAiUsed += 1;
      onStream?.({
        stage: "start",
        agentName: "knowledge_card_extractor",
        section: "pagePart",
        label: "Pruning page context & streaming Gemini Flash JSON…",
      });
      await sleep(this.streamDelayMs);
      const card = this.buildCardFromBookmark(entry, parsed);
      onStream?.({
        stage: "progress",
        agentName: "knowledge_card_extractor",
        section: "pagePart",
        label: "Page summary & key claims validated…",
        partialData: { pagePart: card.pagePart },
      });
      await sleep(this.streamDelayMs);
      this.db.knowledgeCards[id] = card;
      onStream?.({
        stage: "complete",
        agentName: "knowledge_card_extractor",
        section: "personalPart",
        label: "Living Knowledge Card validated.",
        payload: card,
      });
    }

    return this.toCardView(entry);
  }

  async updateBookmark(bookmarkId: string, input: UpdateBookmarkInput): Promise<BookmarkCardView> {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    if (entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "Members can only edit their own Bookmark Entries.");
    }
    if (input.userInsight !== undefined) entry.userInsight = input.userInsight;
    if (input.visibility !== undefined) entry.visibility = input.visibility;
    if (input.themeId !== undefined) entry.themeId = input.themeId;
    if (input.projectId !== undefined) entry.projectId = input.projectId;
    if (input.taskId !== undefined) entry.taskId = input.taskId;
    entry.updatedAt = new Date().toISOString();
    return this.toCardView(entry);
  }

  async deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }> {
    const idx = this.db.bookmarks.findIndex((b) => b.id === bookmarkId);
    if (idx === -1) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    const entry = this.db.bookmarks[idx];
    if (entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "Members can only delete their own Bookmark Entries.");
    }
    this.db.bookmarks.splice(idx, 1);
    const card = this.db.knowledgeCards[bookmarkId] ?? null;
    delete this.db.knowledgeCards[bookmarkId];
    this.deletedBookmarks.set(bookmarkId, { entry, card });
    return { deletedId: bookmarkId };
  }

  async restoreBookmark(bookmarkId: string): Promise<BookmarkCardView> {
    const saved = this.deletedBookmarks.get(bookmarkId);
    if (!saved) throw new QueinbContractError("NOT_FOUND", "Nothing to undo for this bookmark.");
    this.db.bookmarks.unshift(saved.entry);
    if (saved.card) this.db.knowledgeCards[bookmarkId] = saved.card;
    this.deletedBookmarks.delete(bookmarkId);
    return this.toCardView(saved.entry);
  }

  async getAllMyCards(filter?: { privateOnly?: boolean }): Promise<BookmarkCardView[]> {
    return this.db.bookmarks
      .filter((b) => {
        if (b.creatorId !== this.currentUserId) return false;
        if (filter?.privateOnly && b.visibility !== "private") return false;
        return true;
      })
      .map((b) => this.toCardView(b));
  }

  async getProjectCards(projectId: string) {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertCanViewProject(project);

    const cards = this.db.bookmarks
      .filter(
        (b) =>
          b.projectId === project.id &&
          (b.visibility === "project_level" || b.creatorId === this.currentUserId)
      )
      .map((b) => this.toCardView(b));

    const members = this.db.members.filter((m) => m.projectId === project.id);
    return { project: this.decorateProject(project), cards, members };
  }

  async getProjectBySlug(slug: string) {
    const project = this.db.projects.find((p) => p.slug === slug);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    return this.getProjectCards(project.id);
  }

  async getContextWindow(
    bookmarkId: string,
    options?: { beforeOffset?: number; afterOffset?: number; limit?: number }
  ): Promise<ContextWindow> {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    const project = this.db.projects.find((p) => p.id === entry.projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertCanViewProject(project);
    if (entry.visibility === "private" && entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "This Bookmark Entry is Private.");
    }

    const limit = options?.limit ?? 5;
    const beforeOffset = options?.beforeOffset ?? 0;
    const afterOffset = options?.afterOffset ?? 0;
    const { beforeAll, afterAll, clickLinkedEvents } = this.computeTrailEvents(entry);

    const beforeEnd = Math.max(0, beforeAll.length - beforeOffset);
    const beforeStart = Math.max(0, beforeEnd - limit);
    const beforeEvents = beforeAll.slice(beforeStart, beforeEnd);
    const afterEvents = afterAll.slice(afterOffset, afterOffset + limit);

    return {
      bookmarkId,
      shortTrailSummary: buildTrailHeadline(beforeEvents, afterEvents, clickLinkedEvents),
      beforeEvents,
      afterEvents,
      clickLinkedEvents,
      hasMoreBefore: beforeStart > 0,
      hasMoreAfter: afterOffset + limit < afterAll.length,
      beforeOffset,
      afterOffset,
    };
  }

  async updateKnowledgeCardField(
    bookmarkId: string,
    field: PinnableCardField,
    value: string | string[] | ReadingDepth
  ): Promise<BookmarkCardView> {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    if (entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "Only the card creator can edit AI fields.");
    }

    const card = this.db.knowledgeCards[bookmarkId] ?? this.buildCardFromBookmark(entry);
    if (field === "aiSummary" && typeof value === "string") card.pagePart.aiSummary = value;
    else if (field === "keyClaims" && Array.isArray(value)) card.pagePart.keyClaims = value;
    else if (field === "personalTakeaways" && Array.isArray(value))
      card.personalPart.personalTakeaways = value;
    else if (field === "readingDepth" && typeof value === "string")
      card.personalPart.readingDepth = value as ReadingDepth;
    else if (field === "connections" && Array.isArray(value))
      card.personalPart.connections = value;

    if (!card.pinnedFields.includes(field)) card.pinnedFields.push(field);
    card.lastUpdatedAt = new Date().toISOString();
    this.db.knowledgeCards[bookmarkId] = card;
    return this.toCardView(entry);
  }

  async unpinKnowledgeCardField(
    bookmarkId: string,
    field: PinnableCardField
  ): Promise<BookmarkCardView> {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    if (entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "Only the card creator can unpin fields.");
    }
    const card = this.db.knowledgeCards[bookmarkId];
    if (card) card.pinnedFields = card.pinnedFields.filter((f) => f !== field);
    return this.toCardView(entry);
  }

  async streamRegenerateCard(
    bookmarkId: string,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<KnowledgeCard> {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    if (entry.creatorId !== this.currentUserId) {
      throw new QueinbContractError("FORBIDDEN", "Only the card creator can regenerate.");
    }
    this.consumeAiQuota();

    const existing = this.db.knowledgeCards[bookmarkId];
    onStream?.({
      stage: "start",
      agentName: "knowledge_card_extractor",
      label: "Streaming Knowledge Card from Gemini Flash (preserving pinned edits)…",
    });
    await sleep(this.streamDelayMs);
    const updated = this.buildCardFromBookmark(entry, undefined, existing);
    this.db.knowledgeCards[bookmarkId] = updated;
    onStream?.({
      stage: "complete",
      agentName: "knowledge_card_extractor",
      label: "Knowledge Card validated and updated.",
      payload: updated,
    });
    return updated;
  }

  // Selective Synergy Agent — updates ONLY affected cards (up to 3) & protects Pinned edits
  async streamProjectRefresh(
    projectId: string,
    onStream?: StreamCallback<{ updatedCount: number; skippedCount: number }>
  ): Promise<BookmarkCardView[]> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);
    this.consumeAiQuota();

    const myProjectBookmarks = this.db.bookmarks.filter(
      (b) => b.projectId === projectId && b.creatorId === this.currentUserId
    );
    const affected = myProjectBookmarks.filter((b) => b.visibility === "project_level").slice(0, 3);
    const skippedCount = Math.max(0, myProjectBookmarks.length - affected.length);

    onStream?.({
      stage: "start",
      agentName: "selective_synergy",
      iteration: 1,
      maxIterations: 3,
      label: "Step 1/3: Inspecting recent Local Wisdom & finding affected project cards…",
    });
    await sleep(this.streamDelayMs);

    onStream?.({
      stage: "progress",
      agentName: "selective_synergy",
      iteration: 2,
      maxIterations: 3,
      label: `Step 2/3: Checking pinned fields across ${affected.length} affected card(s) (skipping ${skippedCount} untouched)…`,
    });
    await sleep(this.streamDelayMs);

    this.logAgentStep([
      `\n============================================================`,
      `[Agent: selective_synergy] Project: ${projectId} (User: ${this.currentUserId})`,
      `--- Iteration 1/3 ---`,
      `LLM Response: {"tool_name": "find_affected_cards", "tool_arguments": {"project_id": "${projectId}"}}`,
      `Calling tool: find_affected_cards({'project_id': '${projectId}'})`,
      `Tool Result: {"affected_ids": ${JSON.stringify(affected.map((b) => b.id))}, "skipped_untouched": ${skippedCount}}`,
      `--- Iteration 2/3 ---`,
      `LLM Response: {"tool_name": "get_pinned_fields", "tool_arguments": {"card_ids": ${JSON.stringify(affected.map((b) => b.id))}}}`,
      `Calling tool: get_pinned_fields({'card_ids': ${JSON.stringify(affected.map((b) => b.id))}})`,
      `Tool Result: ${JSON.stringify(Object.fromEntries(affected.map((b) => [b.id, this.db.knowledgeCards[b.id]?.pinnedFields ?? []])))}`,
      `--- Iteration 3/3 ---`,
      `LLM Response: {"answer": {"updatedCount": ${affected.length}, "skippedCount": ${skippedCount}}}`,
      `============================================================`,
    ]);

    const titles = affected.map((b) => b.title);
    for (const bm of affected) {
      const existing = this.db.knowledgeCards[bm.id];
      const next = this.buildCardFromBookmark(bm, undefined, existing);
      if (!next.pinnedFields.includes("connections") && titles.length > 1) {
        const other = titles.find((t) => t !== bm.title);
        next.personalPart.connections = [
          `Selective Synergy linked this card with "${other}" and your latest Local Wisdom.`,
        ];
      }
      this.db.knowledgeCards[bm.id] = next;
    }

    project.lastRefreshedAt = new Date().toISOString();
    onStream?.({
      stage: "complete",
      agentName: "selective_synergy",
      iteration: 3,
      maxIterations: 3,
      label: `Selective Synergy refreshed ${affected.length} card(s) (${skippedCount} untouched skipped).`,
      payload: { updatedCount: affected.length, skippedCount },
    });

    const { cards } = await this.getProjectCards(projectId);
    return cards;
  }

  private synthesizeUnderstandingTab(project: Project): UnderstandingTab {
    const key = `${this.currentUserId}::${project.id}`;
    const existing = this.db.understandingTabs[key];
    if (existing) return existing;

    const myCards = this.db.bookmarks.filter(
      (b) => b.projectId === project.id && b.creatorId === this.currentUserId
    );
    const otherSharedCards = this.db.bookmarks.filter(
      (b) =>
        b.projectId === project.id &&
        b.visibility === "project_level" &&
        b.creatorId !== this.currentUserId
    );

    const now = new Date().toISOString();
    if (myCards.length === 0) {
      return {
        userId: this.currentUserId,
        projectId: project.id,
        overview:
          "Save your first bookmark in this Project hive so QueinB can express what you have understood so far in plain words.",
        statements: [],
        lastUpdatedAt: now,
      };
    }

    const tab: UnderstandingTab = {
      userId: this.currentUserId,
      projectId: project.id,
      overview: `Relative to "${project.goal || project.name}", you have synthesized ${myCards.length} card(s) anchored by "${myCards[0].title}".`,
      statements: [
        {
          id: `st-${Date.now()}-1`,
          category: "solid_grasp",
          text: `You have a solid grasp of the key findings in "${myCards[0].title}".`,
          supportingBookmarkIds: [myCards[0].id],
          correction: null,
        },
        ...(otherSharedCards.length > 0
          ? [
              {
                id: `st-${Date.now()}-2`,
                category: "unexplored" as const,
                text: `You have not yet reviewed teammates' shared findings in "${otherSharedCards[0].title}".`,
                supportingBookmarkIds: [otherSharedCards[0].id],
                correction: null,
              },
            ]
          : []),
      ],
      lastUpdatedAt: now,
    };
    this.db.understandingTabs[key] = tab;
    return tab;
  }

  async getUnderstandingTab(projectId: string): Promise<UnderstandingTab> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);
    return this.synthesizeUnderstandingTab(project);
  }

  // Understanding Calibration Agent — actively retunes concept weights on Dispute / Rewrite
  async saveUnderstandingCorrection(
    projectId: string,
    statementId: string,
    action: CorrectionAction,
    userText?: string
  ): Promise<UnderstandingTab> {
    const tab = await this.getUnderstandingTab(projectId);
    const stmt = tab.statements.find((s) => s.id === statementId);
    if (!stmt) throw new QueinbContractError("NOT_FOUND", "Understanding statement not found.");

    const calibratedConcepts: string[] = [];
    for (const bmId of stmt.supportingBookmarkIds) {
      const bm = this.db.bookmarks.find((b) => b.id === bmId);
      const card = this.db.knowledgeCards[bmId];
      if (bm?.creatorId === this.currentUserId && card) {
        for (const c of card.personalPart.concepts) {
          c.weight =
            action === "disputed"
              ? Math.max(0.2, Number((c.weight - 0.25).toFixed(2)))
              : Math.min(1.0, Number((c.weight + 0.05).toFixed(2)));
          calibratedConcepts.push(c.name);
        }
      }
    }

    this.logAgentStep([
      `\n============================================================`,
      `[Agent: understanding_calibration] Statement: ${statementId} (${action})`,
      `--- Iteration 1/2 ---`,
      `LLM Response: {"tool_name": "get_supporting_cards", "tool_arguments": {"statement_id": "${statementId}"}}`,
      `Calling tool: get_supporting_cards({'statement_id': '${statementId}'})`,
      `Tool Result: {"supporting_cards": ${JSON.stringify(stmt.supportingBookmarkIds)}}`,
      `--- Iteration 2/2 ---`,
      `LLM Response: {"tool_name": "calibrate_concept_weights", "tool_arguments": {"concepts": ${JSON.stringify(calibratedConcepts)}, "action": "${action}"}}`,
      `Calling tool: calibrate_concept_weights({'concepts': ${JSON.stringify(calibratedConcepts)}, 'action': '${action}'})`,
      `Tool Result: {"calibrated": true}`,
      `============================================================`,
    ]);

    stmt.correction = {
      action,
      userText: action === "rewritten" ? userText?.trim() : undefined,
      calibratedConcepts,
      updatedAt: new Date().toISOString(),
    };
    if (action === "rewritten" && userText?.trim()) {
      stmt.text = userText.trim();
    }
    tab.lastUpdatedAt = new Date().toISOString();
    this.db.understandingTabs[`${this.currentUserId}::${projectId}`] = tab;
    return structuredClone(tab);
  }

  async clearUnderstandingCorrection(
    projectId: string,
    statementId: string
  ): Promise<UnderstandingTab> {
    const tab = await this.getUnderstandingTab(projectId);
    const stmt = tab.statements.find((s) => s.id === statementId);
    if (stmt) stmt.correction = null;
    return structuredClone(tab);
  }

  async streamRefreshUnderstandingTab(
    projectId: string,
    onStream?: StreamCallback<UnderstandingTab>
  ): Promise<UnderstandingTab> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);
    this.consumeAiQuota();

    onStream?.({
      stage: "start",
      agentName: "understanding_calibration",
      iteration: 1,
      maxIterations: 2,
      label: "Step 1/2: Reading your cards & calibrated concept weights…",
    });
    await sleep(this.streamDelayMs);

    const existing = this.synthesizeUnderstandingTab(project);
    const correctionsCount = existing.statements.filter((s) => s.correction).length;
    onStream?.({
      stage: "progress",
      agentName: "understanding_calibration",
      iteration: 2,
      maxIterations: 2,
      label:
        correctionsCount > 0
          ? `Step 2/2: Applying ${correctionsCount} calibrated correction(s) via Gemini 4 Hydrogen…`
          : "Step 2/2: Validating plain-words narrative…",
    });
    await sleep(this.streamDelayMs);

    const updated: UnderstandingTab = {
      ...existing,
      overview:
        correctionsCount > 0
          ? `${existing.overview.replace(/ \(Calibrated.*\)$/, "")} (Calibrated to ${correctionsCount} correction${correctionsCount > 1 ? "s" : ""})`
          : existing.overview,
      lastUpdatedAt: new Date().toISOString(),
    };
    this.db.understandingTabs[`${this.currentUserId}::${projectId}`] = updated;
    onStream?.({
      stage: "complete",
      agentName: "understanding_calibration",
      label: "Understanding Tab calibrated and validated.",
      payload: updated,
    });
    return structuredClone(updated);
  }

  private buildDynamicCatchUpBrief(project: Project, role: ProjectRole | null): ProjectCatchUpBrief {
    // CODE-ENFORCED PRIVACY WALL: ONLY Project-level bookmarks enter Queen Bee tools!
    const sharedBookmarks = this.db.bookmarks.filter(
      (b) => b.projectId === project.id && b.visibility === "project_level"
    );
    const projectMembers = this.db.members.filter((m) => m.projectId === project.id);
    const isPublicReadOnlyViewer = role === null && project.visibility === "public";

    if (sharedBookmarks.length === 0) {
      return {
        projectId: project.id,
        collectiveUnderstanding: "",
        claimComparisons: [],
        memberStandings: [],
        viewerPosition: null,
        viewerGaps: [],
        readingPath: [],
        isPublicReadOnlyViewer,
        sourceCardCount: 0,
        agentIterationsUsed: 1,
        lastUpdatedAt: new Date().toISOString(),
      };
    }

    const seeded = this.db.catchUpBriefs[project.id];

    const memberStandings: MemberStanding[] = projectMembers.map((m) => {
      const mCards = sharedBookmarks.filter((b) => b.creatorId === m.userId);
      const seededStanding = seeded?.memberStandings.find((s) => s.userId === m.userId);
      if (seededStanding && mCards.length === seededStanding.sharedCardCount) {
        return seededStanding;
      }
      const concepts = mCards
        .flatMap((b) => this.db.knowledgeCards[b.id]?.personalPart.concepts.map((c) => c.name) ?? [])
        .slice(0, 3);
      return {
        userId: m.userId ?? m.id,
        displayName: m.displayName,
        avatarInitials: m.avatarInitials,
        focusSummary:
          mCards.length > 0
            ? `Exploring ${concepts.join(", ") || mCards[0].title} across ${mCards.length} shared Knowledge Card(s).`
            : "Joined the hive; no Project-level Knowledge Cards shared yet.",
        recentActivity:
          mCards.length > 0
            ? `Latest shared card: "${mCards[0].title}" (${mCards[0].domain}).`
            : "Awaiting first shared foraging session.",
        sharedCardCount: mCards.length,
      };
    });

    const teammateCards = sharedBookmarks.filter((b) => b.creatorId !== this.currentUserId);
    const mySharedCards = sharedBookmarks.filter((b) => b.creatorId === this.currentUserId);

    const readingPath: ReadingPathStep[] = isPublicReadOnlyViewer
      ? sharedBookmarks.slice(0, 3).map((b, idx) => ({
          step: idx + 1,
          bookmarkId: b.id,
          title: b.title,
          domain: b.domain,
          creatorName: b.creatorName,
          reason: `Core shared guide in this public hive from ${b.creatorName}.`,
        }))
      : teammateCards.slice(0, 4).map((b, idx) => {
          const card = this.db.knowledgeCards[b.id];
          const topConcept = card?.personalPart.concepts[0]?.name ?? b.domain;
          return {
            step: idx + 1,
            bookmarkId: b.id,
            title: b.title,
            domain: b.domain,
            creatorName: b.creatorName,
            reason: `Connects ${b.creatorName}'s findings on ${topConcept} to your current focus.`,
          };
        });

    const claimComparisons: ClaimComparison[] =
      seeded?.claimComparisons ??
      (sharedBookmarks.length >= 2
        ? [
            {
              type: "reinforced",
              summary: `Shared cards across ${sharedBookmarks.length} sources reinforce the hive's core approach.`,
              cardIds: sharedBookmarks.slice(0, 2).map((b) => b.id),
            },
          ]
        : []);

    const collectiveUnderstanding =
      seeded?.collectiveUnderstanding && sharedBookmarks.length === seeded.sourceCardCount
        ? seeded.collectiveUnderstanding
        : `Across ${sharedBookmarks.length} shared Project-level Knowledge Card(s), the hive has synthesized: ${sharedBookmarks
            .map((b) => `${b.title} (${b.creatorName})`)
            .join("; ")}.`;

    return {
      projectId: project.id,
      collectiveUnderstanding,
      claimComparisons,
      memberStandings,
      viewerPosition: isPublicReadOnlyViewer
        ? null
        : mySharedCards.length > 0
          ? `You have contributed ${mySharedCards.length} of the hive's ${sharedBookmarks.length} shared Knowledge Cards (${mySharedCards.map((c) => c.title).join(", ")}).`
          : `You haven't shared a Project-level card in this hive yet — follow the Reading Path below to catch up fast.`,
      viewerGaps: isPublicReadOnlyViewer
        ? []
        : teammateCards.map((b) => `${b.title} — researched by ${b.creatorName} (${b.domain})`),
      readingPath,
      isPublicReadOnlyViewer,
      sourceCardCount: sharedBookmarks.length,
      agentIterationsUsed: 4,
      lastUpdatedAt: seeded?.lastUpdatedAt ?? new Date().toISOString(),
    };
  }

  async getCatchUpBrief(projectId: string): Promise<ProjectCatchUpBrief> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    const role = this.assertCanViewProject(project);
    return this.buildDynamicCatchUpBrief(project, role);
  }

  // Queen Bee Synthesis Agent — Multi-step bounded tool investigation
  async streamCatchUpBrief(
    projectId: string,
    onStream?: StreamCallback<ProjectCatchUpBrief>
  ): Promise<ProjectCatchUpBrief> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    const role = this.assertCanViewProject(project);
    this.consumeAiQuota();

    const sharedIds = this.db.bookmarks
      .filter((b) => b.projectId === projectId && b.visibility === "project_level")
      .map((b) => b.id);

    onStream?.({
      stage: "start",
      agentName: "queen_bee_synthesis",
      iteration: 1,
      maxIterations: 4,
      label: "Step 1/4: Surveying shared hive concepts (Private cells excluded in code)…",
    });
    await sleep(this.streamDelayMs);

    onStream?.({
      stage: "progress",
      agentName: "queen_bee_synthesis",
      iteration: 2,
      maxIterations: 4,
      label: `Step 2/4: Reading ${sharedIds.length} shared Knowledge Cards & Local-Wisdom trails…`,
    });
    await sleep(this.streamDelayMs);

    const brief = {
      ...this.buildDynamicCatchUpBrief(project, role),
      lastUpdatedAt: new Date().toISOString(),
    };

    onStream?.({
      stage: "progress",
      agentName: "queen_bee_synthesis",
      iteration: 3,
      maxIterations: 4,
      label: "Step 3/4: Comparing teammate claims for reinforcements & contradictions…",
      partialData: {
        collectiveUnderstanding: brief.collectiveUnderstanding,
        claimComparisons: brief.claimComparisons,
      },
    });
    await sleep(this.streamDelayMs);

    this.logAgentStep([
      `\n============================================================`,
      `[Agent: queen_bee_synthesis] Project: ${projectId} (Viewer: ${this.currentUserId})`,
      `--- Iteration 1/4 ---`,
      `LLM Response: {"tool_name": "list_project_concepts", "tool_arguments": {"project_id": "${projectId}"}}`,
      `Calling tool: list_project_concepts({'project_id': '${projectId}'})`,
      `Tool Result: {"shared_card_ids": ${JSON.stringify(sharedIds)}, "private_filtered_out": true}`,
      `--- Iteration 2/4 ---`,
      `LLM Response: {"tool_name": "read_cards_and_trails", "tool_arguments": {"card_ids": ${JSON.stringify(sharedIds)}}}`,
      `Calling tool: read_cards_and_trails({'card_ids': ${JSON.stringify(sharedIds)}})`,
      `Tool Result: {"loaded_cards": ${sharedIds.length}}`,
      `--- Iteration 3/4 ---`,
      `LLM Response: {"tool_name": "detect_claim_conflicts", "tool_arguments": {"card_ids": ${JSON.stringify(sharedIds)}}}`,
      `Calling tool: detect_claim_conflicts({'card_ids': ${JSON.stringify(sharedIds)}})`,
      `Tool Result: {"comparisons_found": ${brief.claimComparisons.length}}`,
      `--- Iteration 4/4 ---`,
      `LLM Response: {"answer": {"sourceCardCount": ${brief.sourceCardCount}, "readingPathSteps": ${brief.readingPath.length}}}`,
      `[Agent: queen_bee_synthesis] Validated CatchUpBrief in 4 iterations.`,
      `============================================================`,
    ]);

    onStream?.({
      stage: "complete",
      agentName: "queen_bee_synthesis",
      iteration: 4,
      maxIterations: 4,
      label: "Step 4/4: Project Catch-Up Brief validated.",
      payload: brief,
    });
    return brief;
  }

  // Private Wisdom Tracer — Objective Trace & Latent Wisdom Themes (S8)
  private buildWisdomTraceSnapshot(project: Project): WisdomTraceSnapshot {
    const key = `${this.currentUserId}::${project.id}`;
    const themes = this.db.userThemesByUser[this.currentUserId] ?? [];
    const existing = this.db.wisdomTraces[key];

    if (existing) {
      return {
        ...existing,
        themes: structuredClone(themes),
      };
    }

    const myEvents = this.db.events
      .filter((e) => e.userId === this.currentUserId)
      .slice(-5)
      .reverse();
    const myBookmarks = this.db.bookmarks.filter(
      (b) => b.projectId === project.id && b.creatorId === this.currentUserId
    );

    const objectiveTrace: ObjectiveTraceItem[] = [
      ...myBookmarks.map((b) => ({
        id: `ot-bm-${b.id}`,
        eventId: b.anchorEventId ?? null,
        bookmarkId: b.id,
        title: b.title,
        domain: b.domain,
        timestamp: b.createdAt,
        alignment: "strong" as const,
        localWisdomNote:
          b.userInsight || `Saved to ${project.name} supporting the hive objective.`,
        detourThemeLabel: null,
      })),
      ...myEvents
        .filter((e) => e.localWisdom?.objectiveAlignment === "detour")
        .map((e) => ({
          id: `ot-ev-${e.id}`,
          eventId: e.id,
          bookmarkId: null,
          title: e.title,
          domain: e.domain,
          timestamp: e.endedAt,
          alignment: "detour" as const,
          localWisdomNote: e.localWisdom?.takeaway ?? e.aiTrailSummary,
          detourThemeLabel: e.localWisdom?.emergentThemeHint ?? null,
        })),
    ];

    const snap: WisdomTraceSnapshot = {
      userId: this.currentUserId,
      projectId: project.id,
      projectGoal: project.goal,
      objectiveCoverageSummary:
        myBookmarks.length > 0
          ? `You have ${myBookmarks.length} saved card(s) advancing "${project.name}", alongside ${themes.length} tracked Wisdom Theme(s) across your wider reading.`
          : `No bookmarks saved in "${project.name}" yet — keep foraging or pin a personal guiding question below.`,
      objectiveTrace,
      themes: structuredClone(themes),
      lastUpdatedAt: new Date().toISOString(),
    };
    this.db.wisdomTraces[key] = snap;
    return snap;
  }

  async getWisdomTrace(projectId: string): Promise<WisdomTraceSnapshot> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);
    return this.buildWisdomTraceSnapshot(project);
  }

  async streamDecodeWisdomTrace(
    projectId: string,
    onStream?: StreamCallback<WisdomTraceSnapshot>
  ): Promise<WisdomTraceSnapshot> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);
    this.consumeAiQuota();

    onStream?.({
      stage: "start",
      agentName: "wisdom_tracer",
      iteration: 1,
      maxIterations: 3,
      label: "Step 1/3: Scanning 30-day Local Wisdom packets & bookmark User Insights…",
    });
    await sleep(this.streamDelayMs);

    onStream?.({
      stage: "progress",
      agentName: "wisdom_tracer",
      iteration: 2,
      maxIterations: 3,
      label: "Step 2/3: Clustering unmapped detours to decode Latent Wisdom Themes…",
    });
    await sleep(this.streamDelayMs);

    const themes = this.db.userThemesByUser[this.currentUserId] ?? [];
    const myBookmarks = this.db.bookmarks.filter((b) => b.creatorId === this.currentUserId);
    if (themes.length === 0 && myBookmarks.length > 0) {
      const createdTheme: LatentWisdomTheme = {
        id: `wtheme-${Date.now()}`,
        title: `Practical cost & reliability rules around ${myBookmarks[0].title.split(" ").slice(0, 4).join(" ")}`,
        whyItMatters:
          "Decoded from your bookmark User Insights and recent Local Wisdom browsing trail.",
        season: "emerging",
        isGuidingQuestion: false,
        confirmed: false,
        projectNames: [project.name],
        evidence: [
          {
            id: `ev-${Date.now()}`,
            sourceType: "bookmark_insight",
            bookmarkId: myBookmarks[0].id,
            title: myBookmarks[0].title,
            domain: myBookmarks[0].domain,
            projectName: project.name,
            snippet: myBookmarks[0].userInsight || myBookmarks[0].title,
          },
        ],
        promotedProjectId: null,
        updatedAt: new Date().toISOString(),
      };
      this.db.userThemesByUser[this.currentUserId] = [createdTheme];
    }

    const updated = {
      ...this.buildWisdomTraceSnapshot(project),
      lastUpdatedAt: new Date().toISOString(),
    };
    this.db.wisdomTraces[`${this.currentUserId}::${projectId}`] = updated;

    this.logAgentStep([
      `\n============================================================`,
      `[Agent: wisdom_tracer] User: ${this.currentUserId} · Project: ${projectId}`,
      `--- Iteration 1/3 ---`,
      `LLM Response: {"tool_name": "search_unmapped_local_wisdom", "tool_arguments": {"user_id": "${this.currentUserId}", "days": 30}}`,
      `Calling tool: search_unmapped_local_wisdom({'user_id': '${this.currentUserId}', 'days': 30})`,
      `Tool Result: {"events_scanned": ${this.db.events.filter((e) => e.userId === this.currentUserId).length}, "bookmarks_scanned": ${myBookmarks.length}}`,
      `--- Iteration 2/3 ---`,
      `LLM Response: {"tool_name": "cluster_latent_themes", "tool_arguments": {"user_id": "${this.currentUserId}"}}`,
      `Calling tool: cluster_latent_themes({'user_id': '${this.currentUserId}'})`,
      `Tool Result: {"decoded_themes": ${updated.themes.length}}`,
      `--- Iteration 3/3 ---`,
      `LLM Response: {"answer": {"themes": ${updated.themes.length}, "objectiveItems": ${updated.objectiveTrace.length}}}`,
      `============================================================`,
    ]);

    onStream?.({
      stage: "complete",
      agentName: "wisdom_tracer",
      iteration: 3,
      maxIterations: 3,
      label: "Step 3/3: Wisdom Trace & Latent Themes validated.",
      payload: updated,
    });
    return structuredClone(updated);
  }

  async pinGuidingQuestion(
    projectId: string,
    input: PinGuidingQuestionInput
  ): Promise<WisdomTraceSnapshot> {
    const parsed = PinGuidingQuestionInputSchema.parse(input);
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);

    const list = this.db.userThemesByUser[this.currentUserId] ?? [];
    const pinnedTheme: LatentWisdomTheme = {
      id: `wtheme-pin-${Date.now()}`,
      title: parsed.title,
      whyItMatters: parsed.whyItMatters,
      season: "emerging",
      isGuidingQuestion: true,
      confirmed: true,
      projectNames: [project.name],
      evidence: [],
      promotedProjectId: null,
      updatedAt: new Date().toISOString(),
    };
    this.db.userThemesByUser[this.currentUserId] = [pinnedTheme, ...list];
    return this.buildWisdomTraceSnapshot(project);
  }

  async mutateWisdomTheme(
    projectId: string,
    input: MutateWisdomThemeInput
  ): Promise<{ trace: WisdomTraceSnapshot; promotedProject?: Project }> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectMember(project);

    const list = this.db.userThemesByUser[this.currentUserId] ?? [];
    const idx = list.findIndex((t) => t.id === input.themeId);
    if (idx === -1) throw new QueinbContractError("NOT_FOUND", "Wisdom Theme not found.");

    const target = list[idx];
    let promotedProject: Project | undefined;

    if (input.action === "confirm") {
      target.confirmed = true;
      if (target.season === "emerging") target.season = "deepening";
      target.updatedAt = new Date().toISOString();
    } else if (input.action === "rename" && input.newTitle?.trim()) {
      target.title = input.newTitle.trim();
      target.updatedAt = new Date().toISOString();
    } else if (input.action === "dismiss") {
      this.dismissedThemes.set(target.id, structuredClone(target));
      list.splice(idx, 1);
    } else if (input.action === "merge" && input.mergeTargetId) {
      const dest = list.find((t) => t.id === input.mergeTargetId && t.id !== target.id);
      if (dest) {
        dest.evidence = [...dest.evidence, ...target.evidence];
        dest.projectNames = Array.from(new Set([...dest.projectNames, ...target.projectNames]));
        dest.season = dest.projectNames.length > 1 ? "bridging" : "deepening";
        dest.updatedAt = new Date().toISOString();
        this.dismissedThemes.set(target.id, structuredClone(target));
        list.splice(idx, 1);
      }
    } else if (input.action === "promote") {
      promotedProject = await this.createProject({
        themeId: project.themeId,
        name: target.title.slice(0, 72),
        goal: target.whyItMatters.slice(0, 280),
        visibility: "personal",
      });
      target.promotedProjectId = promotedProject.id;
      target.confirmed = true;
      target.updatedAt = new Date().toISOString();
    }

    this.db.userThemesByUser[this.currentUserId] = list;
    return {
      trace: this.buildWisdomTraceSnapshot(project),
      promotedProject,
    };
  }

  async restoreDismissedWisdomTheme(
    projectId: string,
    themeId: string
  ): Promise<WisdomTraceSnapshot> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    const saved = this.dismissedThemes.get(themeId);
    if (!saved) throw new QueinbContractError("NOT_FOUND", "Nothing to restore.");
    const list = this.db.userThemesByUser[this.currentUserId] ?? [];
    this.db.userThemesByUser[this.currentUserId] = [saved, ...list];
    this.dismissedThemes.delete(themeId);
    return this.buildWisdomTraceSnapshot(project);
  }

  async getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertCanViewProject(project);
    return this.db.members.filter((m) => m.projectId === projectId);
  }

  async updateProjectSharing(projectId: string, visibility: ProjectVisibility): Promise<Project> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectAdmin(project);
    project.visibility = visibility;
    return this.decorateProject(project);
  }

  async inviteProjectMember(
    projectId: string,
    email: string,
    role: ProjectRole = "member",
    displayName?: string
  ): Promise<ProjectMember> {
    const parsed = InviteMemberInputSchema.parse({ email, role, displayName });
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectAdmin(project);

    const existing = this.db.members.find(
      (m) => m.projectId === projectId && m.email.toLowerCase() === parsed.email.toLowerCase()
    );
    if (existing) {
      throw new QueinbContractError("DUPLICATE_MEMBER", `${parsed.email} is already in this hive.`);
    }

    const matchedUser = this.db.users.find(
      (u) => u.email.toLowerCase() === parsed.email.toLowerCase()
    );
    const name =
      parsed.displayName ??
      matchedUser?.displayName ??
      parsed.email.split("@")[0].replace(/[._-]+/g, " ");
    const initials =
      name
        .split(" ")
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2) || "WB";

    const member: ProjectMember = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      projectId,
      userId: matchedUser?.id ?? null,
      email: parsed.email,
      displayName: name,
      avatarInitials: initials,
      role: parsed.role,
      invitedAt: new Date().toISOString(),
    };
    this.db.members.push(member);
    return member;
  }

  async updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectAdmin(project);

    const member = this.db.members.find((m) => m.id === memberId && m.projectId === projectId);
    if (!member) throw new QueinbContractError("NOT_FOUND", "Member not found.");
    if (member.userId === project.createdBy && role !== "admin") {
      throw new QueinbContractError("FORBIDDEN", "The Project creator remains a Project Admin.");
    }
    member.role = role;
    return { ...member };
  }

  async removeProjectMember(projectId: string, memberId: string): Promise<void> {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) throw new QueinbContractError("NOT_FOUND", "Project not found.");
    this.assertProjectAdmin(project);

    const idx = this.db.members.findIndex((m) => m.id === memberId && m.projectId === projectId);
    if (idx === -1) throw new QueinbContractError("NOT_FOUND", "Member not found.");
    if (this.db.members[idx].userId === project.createdBy) {
      throw new QueinbContractError("FORBIDDEN", "Cannot remove the Project creator.");
    }
    this.db.members.splice(idx, 1);
  }

  async getPrivacySettings(): Promise<PrivacySettings> {
    return structuredClone(this.getUserPrivacy());
  }

  async updatePrivacySettings(input: UpdatePrivacyInput): Promise<PrivacySettings> {
    const privacy = this.getUserPrivacy();
    if (input.captureEnabled !== undefined) privacy.captureEnabled = input.captureEnabled;
    if (input.aiEnabled !== undefined) privacy.aiEnabled = input.aiEnabled;
    if (input.intentGuardBeesEnabled !== undefined) {
      privacy.intentGuardBeesEnabled = input.intentGuardBeesEnabled;
    }
    if (input.localWisdomRetentionDays !== undefined) {
      privacy.localWisdomRetentionDays = input.localWisdomRetentionDays;
    }
    if (input.customExcludedDomains !== undefined) {
      privacy.customExcludedDomains = input.customExcludedDomains.map((d) =>
        d.toLowerCase().trim()
      );
    }
    if (input.undoAdaptationId) {
      const adapt = privacy.captureCoach.adaptations.find((a) => a.id === input.undoAdaptationId);
      if (adapt) adapt.active = !adapt.active;
    }
    return structuredClone(privacy);
  }
}
