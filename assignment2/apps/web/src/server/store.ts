import {
  BookmarkCardView,
  BookmarkEntry,
  KnowledgeCard,
  MockQueinbApiClient,
  PrivacySettings,
  Project,
  ProjectRole,
  QueinbApiClient,
  QueinbContractError,
  SeedDatabase,
  UserProfile,
  createInitialSeedDatabase,
} from "@queinb/contracts";

export const USER_ID_HEADER = "x-queinb-user-id";
export const DEFAULT_USER_ID = "user-tenzin";

export interface DeletedBookmarkSnapshot {
  entry: BookmarkEntry;
  card: KnowledgeCard | null;
}

export class ServerHiveStore {
  readonly db: SeedDatabase;
  readonly deletedBookmarks = new Map<string, DeletedBookmarkSnapshot>();

  constructor(seed?: SeedDatabase) {
    this.db = seed ?? createInitialSeedDatabase();
  }

  getUserOrThrow(userId: string): UserProfile {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) {
      throw new QueinbContractError("UNAUTHORIZED", "Signed-in user not found.");
    }
    return user;
  }

  getUserPrivacy(userId: string): PrivacySettings {
    if (!this.db.privacyByUser[userId]) {
      this.db.privacyByUser[userId] = {
        captureEnabled: true,
        aiEnabled: true,
        builtInExclusions: ["incognito", "banking", "personal_email"],
        customExcludedDomains: [],
        dailyAiUsed: 0,
        dailyAiLimit: 100,
      };
    }
    return this.db.privacyByUser[userId];
  }

  getMemberRole(projectId: string, userId: string): ProjectRole | null {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) return null;
    if (project.createdBy === userId) return "admin";
    const member = this.db.members.find(
      (m) => m.projectId === projectId && m.userId === userId
    );
    return member?.role ?? null;
  }

  getProjectOrThrow(projectId: string): Project {
    const project = this.db.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new QueinbContractError("NOT_FOUND", "Project not found.");
    }
    return project;
  }

  assertCanViewProject(
    projectId: string,
    userId: string
  ): { project: Project; role: ProjectRole | null } {
    const project = this.getProjectOrThrow(projectId);
    const role = this.getMemberRole(project.id, userId);
    if (project.visibility === "personal" && project.createdBy !== userId) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "This Personal hive is private to its owner."
      );
    }
    if (project.visibility === "private_group" && !role) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Only invited hive members can view this Email Group project."
      );
    }
    return { project, role };
  }

  assertProjectMember(
    projectId: string,
    userId: string
  ): { project: Project; role: ProjectRole } {
    const { project, role } = this.assertCanViewProject(projectId, userId);
    if (!role) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Public viewers have read-only access; only added members can contribute."
      );
    }
    return { project, role };
  }

  assertBookmarkCreator(bookmarkId: string, userId: string): BookmarkEntry {
    const entry = this.db.bookmarks.find((b) => b.id === bookmarkId);
    if (!entry) {
      throw new QueinbContractError("NOT_FOUND", "Bookmark not found.");
    }
    if (entry.creatorId !== userId) {
      throw new QueinbContractError(
        "FORBIDDEN",
        "Only the card creator can modify or regenerate this Bookmark Entry."
      );
    }
    return entry;
  }

  assertAiAvailable(userId: string): PrivacySettings {
    const privacy = this.getUserPrivacy(userId);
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
    return privacy;
  }

  createScopedClient(userId: string, streamDelayMs?: number): QueinbApiClient {
    const delay =
      streamDelayMs ?? (process.env.NODE_ENV === "test" ? 0 : 180);
    const baseClient = new MockQueinbApiClient({
      seed: this.db,
      initialUserId: userId,
      streamDelayMs: delay,
    });
    const store = this;

    return {
      getCurrentUserId: () => baseClient.getCurrentUserId(),
      switchPersona: (nextUserId) => baseClient.switchPersona(nextUserId),
      getWorkspace: () => baseClient.getWorkspace(),
      createTheme: (input) => baseClient.createTheme(input),
      createProject: (input) => baseClient.createProject(input),
      createTask: (input) => baseClient.createTask(input),
      ingestEvents: (events) => baseClient.ingestEvents(events),
      createBookmark: (input, onStream) =>
        baseClient.createBookmark(input, onStream),
      updateBookmark: (bookmarkId, input) =>
        baseClient.updateBookmark(bookmarkId, input),
      async deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }> {
        const existingEntry = store.db.bookmarks.find((b) => b.id === bookmarkId);
        const existingCard = existingEntry
          ? (store.db.knowledgeCards[bookmarkId] ?? null)
          : null;
        const result = await baseClient.deleteBookmark(bookmarkId);
        if (existingEntry) {
          store.deletedBookmarks.set(bookmarkId, {
            entry: structuredClone(existingEntry),
            card: existingCard ? structuredClone(existingCard) : null,
          });
        }
        return result;
      },
      async restoreBookmark(bookmarkId: string): Promise<BookmarkCardView> {
        store.getUserOrThrow(userId);
        const saved = store.deletedBookmarks.get(bookmarkId);
        if (!saved) {
          throw new QueinbContractError(
            "NOT_FOUND",
            "Nothing to undo for this bookmark."
          );
        }
        if (saved.entry.creatorId !== userId) {
          throw new QueinbContractError(
            "FORBIDDEN",
            "Members can only restore their own Bookmark Entries."
          );
        }
        store.db.bookmarks.unshift(structuredClone(saved.entry));
        if (saved.card) {
          store.db.knowledgeCards[bookmarkId] = structuredClone(saved.card);
        }
        store.deletedBookmarks.delete(bookmarkId);
        const cards = await baseClient.getAllMyCards();
        const restored = cards.find((c) => c.id === bookmarkId);
        if (!restored) {
          throw new QueinbContractError(
            "NOT_FOUND",
            "Restored bookmark could not be loaded."
          );
        }
        return restored;
      },
      getAllMyCards: (filter) => baseClient.getAllMyCards(filter),
      getProjectCards: (projectId) => baseClient.getProjectCards(projectId),
      getProjectBySlug: (slug) => baseClient.getProjectBySlug(slug),
      getContextWindow: (bookmarkId, options) =>
        baseClient.getContextWindow(bookmarkId, options),
      updateKnowledgeCardField: (bookmarkId, field, value) =>
        baseClient.updateKnowledgeCardField(bookmarkId, field, value),
      unpinKnowledgeCardField: (bookmarkId, field) =>
        baseClient.unpinKnowledgeCardField(bookmarkId, field),
      streamRegenerateCard: (bookmarkId, onStream) =>
        baseClient.streamRegenerateCard(bookmarkId, onStream),
      streamProjectRefresh: (projectId, onStream) =>
        baseClient.streamProjectRefresh(projectId, onStream),
      getUnderstandingTab: (projectId) =>
        baseClient.getUnderstandingTab(projectId),
      saveUnderstandingCorrection: (projectId, statementId, action, userText) =>
        baseClient.saveUnderstandingCorrection(
          projectId,
          statementId,
          action,
          userText
        ),
      clearUnderstandingCorrection: (projectId, statementId) =>
        baseClient.clearUnderstandingCorrection(projectId, statementId),
      streamRefreshUnderstandingTab: (projectId, onStream) =>
        baseClient.streamRefreshUnderstandingTab(projectId, onStream),
      getCatchUpBrief: (projectId) => baseClient.getCatchUpBrief(projectId),
      streamCatchUpBrief: (projectId, onStream) =>
        baseClient.streamCatchUpBrief(projectId, onStream),
      getProjectMembers: (projectId) => baseClient.getProjectMembers(projectId),
      updateProjectSharing: (projectId, visibility) =>
        baseClient.updateProjectSharing(projectId, visibility),
      inviteProjectMember: (projectId, email, role, displayName) =>
        baseClient.inviteProjectMember(projectId, email, role, displayName),
      updateProjectMemberRole: (projectId, memberId, role) =>
        baseClient.updateProjectMemberRole(projectId, memberId, role),
      removeProjectMember: (projectId, memberId) =>
        baseClient.removeProjectMember(projectId, memberId),
      getPrivacySettings: () => baseClient.getPrivacySettings(),
      updatePrivacySettings: (input) => baseClient.updatePrivacySettings(input),
    };
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __queinbServerHiveStore: ServerHiveStore | undefined;
}

export function getServerStore(): ServerHiveStore {
  if (!globalThis.__queinbServerHiveStore) {
    globalThis.__queinbServerHiveStore = new ServerHiveStore();
  }
  return globalThis.__queinbServerHiveStore;
}

export function resetServerStore(seed?: SeedDatabase): ServerHiveStore {
  globalThis.__queinbServerHiveStore = new ServerHiveStore(seed);
  return globalThis.__queinbServerHiveStore;
}

export function getRequestUserId(request: Request): string {
  const headerVal = request.headers.get(USER_ID_HEADER)?.trim();
  return headerVal && headerVal.length > 0 ? headerVal : DEFAULT_USER_ID;
}

export function getScopedClient(request: Request): QueinbApiClient {
  const userId = getRequestUserId(request);
  return getServerStore().createScopedClient(userId);
}
