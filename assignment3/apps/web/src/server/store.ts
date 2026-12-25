import fs from "node:fs";
import path from "node:path";
import {
  BookmarkCardView,
  BookmarkEntry,
  KnowledgeCard,
  LatentWisdomTheme,
  MockQueinbApiClient,
  QueinbApiClient,
  QueinbContractError,
  SeedDatabase,
  WisdomTraceSnapshot,
  createInitialSeedDatabase,
} from "@queinb/contracts";

export const USER_ID_HEADER = "x-queinb-user-id";
export const DEFAULT_USER_ID = "user-aarav";

function resolveStoreFilePath(): string | null {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return null;
  }
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), ".."),
    path.resolve(process.cwd(), "../.."),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "services/ai-engine/cli_bridge.py"))) {
      return path.join(dir, ".queinb-hive-store.json");
    }
  }
  return path.join(process.cwd(), ".queinb-hive-store.json");
}

export class ServerHiveStore {
  db: SeedDatabase;
  readonly deletedBookmarks = new Map<
    string,
    { entry: BookmarkEntry; card: KnowledgeCard | null }
  >();
  readonly dismissedThemes = new Map<string, LatentWisdomTheme>();
  private readonly storeFilePath: string | null;
  private lastLoadedMtimeMs = 0;

  constructor(seed?: SeedDatabase) {
    this.storeFilePath = seed ? null : resolveStoreFilePath();
    this.db = seed ?? this.loadFromDiskOrSeed();
  }

  private loadFromDiskOrSeed(): SeedDatabase {
    if (this.storeFilePath && fs.existsSync(this.storeFilePath)) {
      try {
        const stat = fs.statSync(this.storeFilePath);
        const raw = fs.readFileSync(this.storeFilePath, "utf8");
        const parsed = JSON.parse(raw) as SeedDatabase;
        if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.bookmarks)) {
          this.lastLoadedMtimeMs = stat.mtimeMs;
          return parsed;
        }
      } catch {
        // Fall through to fresh seed if file was corrupted
      }
    }
    const fresh = createInitialSeedDatabase();
    this.db = fresh;
    this.saveToDisk();
    return fresh;
  }

  syncFromDiskIfUpdated(): void {
    if (!this.storeFilePath || !fs.existsSync(this.storeFilePath)) return;
    try {
      const stat = fs.statSync(this.storeFilePath);
      if (stat.mtimeMs > this.lastLoadedMtimeMs) {
        const raw = fs.readFileSync(this.storeFilePath, "utf8");
        const parsed = JSON.parse(raw) as SeedDatabase;
        if (parsed && Array.isArray(parsed.projects) && Array.isArray(parsed.bookmarks)) {
          this.db = parsed;
          this.lastLoadedMtimeMs = stat.mtimeMs;
        }
      }
    } catch {
      // Ignore transient read issues
    }
  }

  saveToDisk(): void {
    if (!this.storeFilePath) return;
    try {
      const tmp = `${this.storeFilePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2), "utf8");
      fs.renameSync(tmp, this.storeFilePath);
      this.lastLoadedMtimeMs = fs.statSync(this.storeFilePath).mtimeMs;
    } catch {
      // Non-fatal in read-only environments
    }
  }

  createScopedClient(userId: string, streamDelayMs?: number): QueinbApiClient {
    this.syncFromDiskIfUpdated();
    const delay = streamDelayMs ?? (process.env.NODE_ENV === "test" ? 0 : 120);
    const baseClient = new MockQueinbApiClient({
      seed: this.db,
      initialUserId: userId,
      streamDelayMs: delay,
      consoleLogger: (line) => {
        if (process.env.QUEINB_SILENT_AGENT_LOGS !== "1") {
          console.info(line);
        }
      },
    });
    const store = this;

    const persist = async <T>(op: () => Promise<T>): Promise<T> => {
      const result = await op();
      store.saveToDisk();
      return result;
    };

    return {
      ...baseClient,
      getCurrentUserId: () => baseClient.getCurrentUserId(),
      switchPersona: (u) => baseClient.switchPersona(u),
      getWorkspace: () => baseClient.getWorkspace(),
      createTheme: (i) => persist(() => baseClient.createTheme(i)),
      createProject: (i) => persist(() => baseClient.createProject(i)),
      createTask: (i) => persist(() => baseClient.createTask(i)),
      suggestCombAndRibbon: (i) => baseClient.suggestCombAndRibbon(i),
      ingestEvents: (e) => persist(() => baseClient.ingestEvents(e)),
      createBookmark: (i, s) => persist(() => baseClient.createBookmark(i, s)),
      updateBookmark: (id, i) => persist(() => baseClient.updateBookmark(id, i)),
      async deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }> {
        const entry = store.db.bookmarks.find((b) => b.id === bookmarkId);
        const card = entry ? (store.db.knowledgeCards[bookmarkId] ?? null) : null;
        const res = await baseClient.deleteBookmark(bookmarkId);
        if (entry) {
          store.deletedBookmarks.set(bookmarkId, {
            entry: structuredClone(entry),
            card: card ? structuredClone(card) : null,
          });
        }
        store.saveToDisk();
        return res;
      },
      async restoreBookmark(bookmarkId: string): Promise<BookmarkCardView> {
        const saved = store.deletedBookmarks.get(bookmarkId);
        if (!saved) {
          throw new QueinbContractError("NOT_FOUND", "Nothing to undo for this bookmark.");
        }
        if (saved.entry.creatorId !== userId) {
          throw new QueinbContractError("FORBIDDEN", "Cannot restore another member's card.");
        }
        store.db.bookmarks.unshift(structuredClone(saved.entry));
        if (saved.card) store.db.knowledgeCards[bookmarkId] = structuredClone(saved.card);
        store.deletedBookmarks.delete(bookmarkId);
        store.saveToDisk();
        const all = await baseClient.getAllMyCards();
        const found = all.find((c) => c.id === bookmarkId);
        if (!found) throw new QueinbContractError("NOT_FOUND", "Restored bookmark missing.");
        return found;
      },
      getAllMyCards: (f) => baseClient.getAllMyCards(f),
      getProjectCards: (id) => baseClient.getProjectCards(id),
      getProjectBySlug: (slug) => baseClient.getProjectBySlug(slug),
      getContextWindow: (id, o) => baseClient.getContextWindow(id, o),
      updateKnowledgeCardField: (id, f, v) =>
        persist(() => baseClient.updateKnowledgeCardField(id, f, v)),
      unpinKnowledgeCardField: (id, f) =>
        persist(() => baseClient.unpinKnowledgeCardField(id, f)),
      streamRegenerateCard: (id, s) => persist(() => baseClient.streamRegenerateCard(id, s)),
      streamProjectRefresh: (id, s) => persist(() => baseClient.streamProjectRefresh(id, s)),
      getUnderstandingTab: (id) => baseClient.getUnderstandingTab(id),
      saveUnderstandingCorrection: (p, st, a, t) =>
        persist(() => baseClient.saveUnderstandingCorrection(p, st, a, t)),
      clearUnderstandingCorrection: (p, st) =>
        persist(() => baseClient.clearUnderstandingCorrection(p, st)),
      streamRefreshUnderstandingTab: (id, s) =>
        persist(() => baseClient.streamRefreshUnderstandingTab(id, s)),
      getCatchUpBrief: (id) => baseClient.getCatchUpBrief(id),
      streamCatchUpBrief: (id, s) => persist(() => baseClient.streamCatchUpBrief(id, s)),
      getWisdomTrace: (id) => baseClient.getWisdomTrace(id),
      streamDecodeWisdomTrace: (id, s) =>
        persist(() => baseClient.streamDecodeWisdomTrace(id, s)),
      pinGuidingQuestion: (id, i) => persist(() => baseClient.pinGuidingQuestion(id, i)),
      async mutateWisdomTheme(projectId, input) {
        if (input.action === "dismiss") {
          const list = store.db.userThemesByUser[userId] ?? [];
          const found = list.find((t) => t.id === input.themeId);
          if (found) store.dismissedThemes.set(found.id, structuredClone(found));
        }
        const res = await baseClient.mutateWisdomTheme(projectId, input);
        store.saveToDisk();
        return res;
      },
      async restoreDismissedWisdomTheme(projectId, themeId): Promise<WisdomTraceSnapshot> {
        const saved = store.dismissedThemes.get(themeId);
        if (!saved) throw new QueinbContractError("NOT_FOUND", "Theme not found to restore.");
        const list = store.db.userThemesByUser[userId] ?? [];
        store.db.userThemesByUser[userId] = [structuredClone(saved), ...list];
        store.dismissedThemes.delete(themeId);
        store.saveToDisk();
        return baseClient.getWisdomTrace(projectId);
      },
      getProjectMembers: (id) => baseClient.getProjectMembers(id),
      updateProjectSharing: (id, v) => persist(() => baseClient.updateProjectSharing(id, v)),
      inviteProjectMember: (id, e, r, d) =>
        persist(() => baseClient.inviteProjectMember(id, e, r, d)),
      updateProjectMemberRole: (id, m, r) =>
        persist(() => baseClient.updateProjectMemberRole(id, m, r)),
      removeProjectMember: (id, m) => persist(() => baseClient.removeProjectMember(id, m)),
      getPrivacySettings: () => baseClient.getPrivacySettings(),
      updatePrivacySettings: (i) => persist(() => baseClient.updatePrivacySettings(i)),
    };
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __queinbV3Store: ServerHiveStore | undefined;
}

export function getServerStore(): ServerHiveStore {
  if (!globalThis.__queinbV3Store) {
    globalThis.__queinbV3Store = new ServerHiveStore();
  } else {
    globalThis.__queinbV3Store.syncFromDiskIfUpdated();
  }
  return globalThis.__queinbV3Store;
}

export function resetServerStore(seed?: SeedDatabase): ServerHiveStore {
  globalThis.__queinbV3Store = new ServerHiveStore(seed);
  return globalThis.__queinbV3Store;
}

export function getRequestUserId(request: Request): string {
  const val = request.headers.get(USER_ID_HEADER)?.trim();
  return val && val.length > 0 ? val : DEFAULT_USER_ID;
}

export function getScopedClient(request: Request): QueinbApiClient {
  return getServerStore().createScopedClient(getRequestUserId(request));
}
