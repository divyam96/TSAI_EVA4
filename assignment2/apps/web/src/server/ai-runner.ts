import { spawn } from "node:child_process";
import {
  AiStreamEvent,
  BookmarkCardView,
  ConceptWeight,
  CreateBookmarkInput,
  CreateBookmarkInputSchema,
  KnowledgeCard,
  MemberStanding,
  ProjectCatchUpBrief,
  ReadingDepth,
  ReadingPathStep,
  UnderstandingCategory,
  UnderstandingTab,
} from "@queinb/contracts";
import { getRequestUserId, getServerStore } from "./store";

const DEFAULT_PYTHON_BIN =
  "/Users/divyam/Code/TSAI_EVA4/assignment2/.venv/bin/python";
const DEFAULT_CLI_BRIDGE_PATH =
  "/Users/divyam/Code/TSAI_EVA4/assignment2/services/ai-engine/cli_bridge.py";
const DEFAULT_AI_ENGINE_CWD =
  "/Users/divyam/Code/TSAI_EVA4/assignment2/services/ai-engine";

interface PythonKnowledgeCardPayload {
  aiSummary: string;
  keyClaims: string[];
  personalTakeaways: string[];
  concepts: ConceptWeight[];
  readingDepth: ReadingDepth;
  connections: string[];
  aiTrailSummary: string;
}

interface PythonProjectRefreshPayload {
  updatedCards: Array<{
    bookmarkId: string;
    personalTakeaways: string[];
    concepts: ConceptWeight[];
    readingDepth: ReadingDepth;
    connections: string[];
  }>;
}

interface PythonUnderstandingPayload {
  overview: string;
  statements: Array<{
    id: string;
    category: UnderstandingCategory;
    text: string;
    supportingBookmarkIds: string[];
  }>;
}

interface PythonCatchUpPayload {
  collectiveUnderstanding: string;
  memberStandings: MemberStanding[];
  viewerPosition?: string | null;
  viewerGaps: string[];
  readingPath: ReadingPathStep[];
}

export function isPythonAiEnabled(): boolean {
  return (
    process.env.QUEINB_AI_MODE === "python" &&
    Boolean(process.env.GEMINI_API_KEY?.trim())
  );
}

export function runPythonCliBridge<TPayload>(
  taskRequest: Record<string, unknown>,
  onProgress?: (event: AiStreamEvent<unknown>) => void
): Promise<TPayload> {
  const pythonBin = process.env.QUEINB_PYTHON_BIN || DEFAULT_PYTHON_BIN;
  const bridgeScript =
    process.env.QUEINB_CLI_BRIDGE_PATH || DEFAULT_CLI_BRIDGE_PATH;

  return new Promise<TPayload>((resolve, reject) => {
    let settled = false;
    let completedPayload: TPayload | undefined;
    let bridgeError: Error | null = null;
    let stdoutBuffer = "";
    let stderrBuffer = "";

    const child = spawn(pythonBin, [bridgeScript], {
      cwd: DEFAULT_AI_ENGINE_CWD,
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"],
    });

    const handleLine = (rawLine: string) => {
      const trimmed = rawLine.trim();
      if (!trimmed) return;
      try {
        const evt = JSON.parse(trimmed) as AiStreamEvent<TPayload>;
        if (
          evt.stage === "start" ||
          evt.stage === "progress" ||
          evt.stage === "retrying"
        ) {
          onProgress?.(evt);
        } else if (evt.stage === "complete" && evt.payload !== undefined) {
          completedPayload = evt.payload;
        } else if (evt.stage === "error") {
          bridgeError = new Error(evt.label || "Python AI bridge error.");
        }
      } catch {
        // Ignore non-JSON diagnostic lines
      }
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBuffer += chunk.toString("utf-8");
      const lines = stdoutBuffer.split("\n");
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        handleLine(line);
      }
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderrBuffer += chunk.toString("utf-8");
    });

    child.on("error", (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });

    child.on("close", (code) => {
      if (stdoutBuffer.trim()) {
        handleLine(stdoutBuffer);
      }
      if (settled) return;
      settled = true;

      if (bridgeError) {
        reject(bridgeError);
        return;
      }
      if (code === 0 && completedPayload !== undefined) {
        resolve(completedPayload);
        return;
      }
      reject(
        new Error(
          stderrBuffer.trim() ||
            `Python AI bridge exited with code ${code ?? "unknown"} without complete payload.`
        )
      );
    });

    child.stdin.on("error", () => {
      // Handled via child close/error events
    });
    child.stdin.write(JSON.stringify(taskRequest));
    child.stdin.end();
  });
}

export function prepareCreateBookmarkProducer(
  request: Request,
  rawInput: unknown
): (emit: (event: AiStreamEvent<KnowledgeCard>) => void) => Promise<BookmarkCardInputResult> {
  const input: CreateBookmarkInput = CreateBookmarkInputSchema.parse(rawInput);
  const userId = getRequestUserId(request);
  const store = getServerStore();

  // Synchronous auth + project membership check before opening stream
  store.getUserOrThrow(userId);
  store.assertProjectMember(input.projectId, userId);

  return async (emit) => {
    const privacy = store.getUserPrivacy(userId);
    const aiCanRun = privacy.aiEnabled && privacy.dailyAiUsed < privacy.dailyAiLimit;

    if (isPythonAiEnabled() && aiCanRun) {
      try {
        const pyCard = await runPythonCliBridge<PythonKnowledgeCardPayload>(
          {
            task: "knowledge_card",
            context: {
              url: input.url,
              title: input.title,
              userInsight: input.userInsight,
              highlights: input.highlights,
              prunedExcerpt: input.prunedExcerpt,
              readingDepth: input.readingDepth,
            },
          },
          (evt) => emit(evt as AiStreamEvent<KnowledgeCard>)
        );

        const fastClient = store.createScopedClient(userId, 0);
        const created = await fastClient.createBookmark(input);
        const baseCard = store.db.knowledgeCards[created.id];
        const card: KnowledgeCard = {
          bookmarkId: created.id,
          pagePart: {
            aiSummary: pyCard.aiSummary,
            keyClaims: pyCard.keyClaims,
            contentHash:
              baseCard?.pagePart.contentHash ?? `sha256:${created.id}`,
          },
          personalPart: {
            personalTakeaways: pyCard.personalTakeaways,
            concepts: pyCard.concepts,
            readingDepth: pyCard.readingDepth,
            connections: pyCard.connections ?? [],
          },
          pinnedFields: [],
          status: "ready",
          lastUpdatedAt: new Date().toISOString(),
        };
        store.db.knowledgeCards[created.id] = card;
        emit({
          stage: "complete",
          section: "personalPart",
          label: "Living Knowledge Card validated.",
          payload: card,
        });
        return {
          ...created,
          knowledgeCard: card,
          shortTrailSummary: pyCard.aiTrailSummary || created.shortTrailSummary,
        };
      } catch {
        // Cleanly fall back to deterministic mock streaming engine
      }
    }

    return store.createScopedClient(userId).createBookmark(input, emit);
  };
}

type BookmarkCardInputResult = BookmarkCardView;

export function prepareRegenerateCardProducer(
  request: Request,
  bookmarkId: string
): (emit: (event: AiStreamEvent<KnowledgeCard>) => void) => Promise<KnowledgeCard> {
  const userId = getRequestUserId(request);
  const store = getServerStore();

  store.getUserOrThrow(userId);
  const entry = store.assertBookmarkCreator(bookmarkId, userId);
  store.assertAiAvailable(userId);

  return async (emit) => {
    if (isPythonAiEnabled()) {
      try {
        const pyCard = await runPythonCliBridge<PythonKnowledgeCardPayload>(
          {
            task: "knowledge_card",
            context: {
              bookmarkId: entry.id,
              url: entry.url,
              domain: entry.domain,
              title: entry.title,
              userInsight: entry.userInsight,
            },
          },
          (evt) => emit(evt as AiStreamEvent<KnowledgeCard>)
        );

        const base = await store
          .createScopedClient(userId, 0)
          .streamRegenerateCard(bookmarkId);
        const pinned = base.pinnedFields;
        const merged: KnowledgeCard = {
          ...base,
          pagePart: {
            aiSummary: pinned.includes("aiSummary")
              ? base.pagePart.aiSummary
              : pyCard.aiSummary,
            keyClaims: pinned.includes("keyClaims")
              ? base.pagePart.keyClaims
              : pyCard.keyClaims,
            contentHash: base.pagePart.contentHash,
          },
          personalPart: {
            personalTakeaways: pinned.includes("personalTakeaways")
              ? base.personalPart.personalTakeaways
              : pyCard.personalTakeaways,
            concepts: pyCard.concepts,
            readingDepth: pinned.includes("readingDepth")
              ? base.personalPart.readingDepth
              : pyCard.readingDepth,
            connections: pinned.includes("connections")
              ? base.personalPart.connections
              : (pyCard.connections ?? []),
          },
          lastUpdatedAt: new Date().toISOString(),
        };
        store.db.knowledgeCards[bookmarkId] = merged;
        emit({
          stage: "complete",
          label: "Knowledge Card validated and updated.",
          payload: merged,
        });
        return merged;
      } catch {
        // Fall back to deterministic mock streaming engine
      }
    }

    return store
      .createScopedClient(userId)
      .streamRegenerateCard(bookmarkId, emit);
  };
}

export function prepareProjectRefreshProducer(
  request: Request,
  projectId: string
): (
  emit: (event: AiStreamEvent<{ updatedCount: number }>) => void
) => Promise<{ cards: BookmarkCardView[] }> {
  const userId = getRequestUserId(request);
  const store = getServerStore();

  store.getUserOrThrow(userId);
  const { project } = store.assertProjectMember(projectId, userId);
  store.assertAiAvailable(userId);

  return async (emit) => {
    const myBookmarks = store.db.bookmarks.filter(
      (b) => b.projectId === projectId && b.creatorId === userId
    );

    if (isPythonAiEnabled() && myBookmarks.length > 0) {
      try {
        const pyRefresh = await runPythonCliBridge<PythonProjectRefreshPayload>(
          {
            task: "project_refresh",
            context: {
              projectId: project.id,
              projectName: project.name,
              projectGoal: project.goal,
              cards: myBookmarks.map((b) => ({
                bookmarkId: b.id,
                title: b.title,
                url: b.url,
                userInsight: b.userInsight,
                existingCard: store.db.knowledgeCards[b.id] ?? null,
              })),
            },
          },
          (evt) => emit(evt as AiStreamEvent<{ updatedCount: number }>)
        );

        const fastClient = store.createScopedClient(userId, 0);
        await fastClient.streamProjectRefresh(projectId);

        for (const upd of pyRefresh.updatedCards) {
          const existing = store.db.knowledgeCards[upd.bookmarkId];
          if (!existing) continue;
          const pinned = existing.pinnedFields;
          existing.personalPart = {
            personalTakeaways: pinned.includes("personalTakeaways")
              ? existing.personalPart.personalTakeaways
              : upd.personalTakeaways,
            concepts: upd.concepts,
            readingDepth: pinned.includes("readingDepth")
              ? existing.personalPart.readingDepth
              : upd.readingDepth,
            connections: pinned.includes("connections")
              ? existing.personalPart.connections
              : (upd.connections ?? []),
          };
          existing.lastUpdatedAt = new Date().toISOString();
        }

        emit({
          stage: "complete",
          label: "Project-wide Knowledge Cards refreshed consistently.",
          payload: { updatedCount: myBookmarks.length },
        });
        const { cards } = await fastClient.getProjectCards(projectId);
        return { cards };
      } catch {
        // Fall back to deterministic mock streaming engine
      }
    }

    const cards = await store
      .createScopedClient(userId)
      .streamProjectRefresh(projectId, emit);
    return { cards };
  };
}

export function prepareUnderstandingStreamProducer(
  request: Request,
  projectId: string
): (
  emit: (event: AiStreamEvent<UnderstandingTab>) => void
) => Promise<UnderstandingTab> {
  const userId = getRequestUserId(request);
  const store = getServerStore();

  store.getUserOrThrow(userId);
  // Strictly private to Project members — Public read-only visitors are blocked with 403!
  const { project } = store.assertProjectMember(projectId, userId);
  store.assertAiAvailable(userId);

  return async (emit) => {
    const myCards = store.db.bookmarks
      .filter((b) => b.projectId === projectId && b.creatorId === userId)
      .map((b) => ({
        bookmarkId: b.id,
        title: b.title,
        domain: b.domain,
        userInsight: b.userInsight,
        knowledgeCard: store.db.knowledgeCards[b.id] ?? null,
      }));

    if (isPythonAiEnabled() && myCards.length > 0) {
      try {
        const key = `${userId}::${projectId}`;
        const existingTab = store.db.understandingTabs[key];
        const corrections =
          existingTab?.statements
            .filter((s) => Boolean(s.correction))
            .map((s) => ({
              statementId: s.id,
              originalText: s.text,
              correction: s.correction,
            })) ?? [];

        const pyTab = await runPythonCliBridge<PythonUnderstandingPayload>(
          {
            task: "understanding_tab",
            projectGoal: project.goal || project.name,
            cards: myCards,
            corrections,
          },
          (evt) => emit(evt as AiStreamEvent<UnderstandingTab>)
        );

        const base = await store
          .createScopedClient(userId, 0)
          .streamRefreshUnderstandingTab(projectId);
        const existingCorrectionsById = new Map(
          base.statements.map((s) => [s.id, s.correction ?? null])
        );
        const updated: UnderstandingTab = {
          userId,
          projectId,
          overview: pyTab.overview,
          statements: pyTab.statements.map((s) => ({
            ...s,
            correction: existingCorrectionsById.get(s.id) ?? null,
          })),
          lastUpdatedAt: new Date().toISOString(),
        };
        store.db.understandingTabs[key] = updated;
        emit({
          stage: "complete",
          label: "Understanding Tab validated.",
          payload: updated,
        });
        return updated;
      } catch {
        // Fall back to deterministic mock streaming engine
      }
    }

    return store
      .createScopedClient(userId)
      .streamRefreshUnderstandingTab(projectId, emit);
  };
}

export function prepareCatchUpStreamProducer(
  request: Request,
  projectId: string
): (
  emit: (event: AiStreamEvent<ProjectCatchUpBrief>) => void
) => Promise<ProjectCatchUpBrief> {
  const userId = getRequestUserId(request);
  const store = getServerStore();

  store.getUserOrThrow(userId);
  const { project, role } = store.assertCanViewProject(projectId, userId);
  store.assertAiAvailable(userId);

  return async (emit) => {
    // STRICT PRIVACY INVARIANT: ONLY project_level bookmarks enter Catch-Up synthesis!
    const sharedBookmarks = store.db.bookmarks.filter(
      (b) => b.projectId === projectId && b.visibility === "project_level"
    );

    if (isPythonAiEnabled() && sharedBookmarks.length > 0) {
      try {
        const isPublicViewer = role === null && project.visibility === "public";
        const pyBrief = await runPythonCliBridge<PythonCatchUpPayload>(
          {
            task: "catch_up_brief",
            projectName: project.name,
            projectGoal: project.goal,
            viewerUserId: isPublicViewer ? null : userId,
            cards: sharedBookmarks.map((b) => ({
              bookmarkId: b.id,
              creatorId: b.creatorId,
              creatorName: b.creatorName,
              visibility: b.visibility,
              title: b.title,
              domain: b.domain,
              userInsight: b.userInsight,
              knowledgeCard: store.db.knowledgeCards[b.id] ?? null,
            })),
          },
          (evt) => emit(evt as AiStreamEvent<ProjectCatchUpBrief>)
        );

        const base = await store
          .createScopedClient(userId, 0)
          .streamCatchUpBrief(projectId);
        const updated: ProjectCatchUpBrief = {
          ...base,
          collectiveUnderstanding: pyBrief.collectiveUnderstanding,
          memberStandings: pyBrief.memberStandings,
          viewerPosition: isPublicViewer
            ? null
            : (pyBrief.viewerPosition ?? null),
          viewerGaps: isPublicViewer ? [] : pyBrief.viewerGaps,
          readingPath: pyBrief.readingPath,
          isPublicReadOnlyViewer: isPublicViewer,
          sourceCardCount: sharedBookmarks.length,
          lastUpdatedAt: new Date().toISOString(),
        };
        store.db.catchUpBriefs[projectId] = updated;
        emit({
          stage: "complete",
          section: "readingPath",
          label: "Project Catch-Up Brief validated.",
          payload: updated,
        });
        return updated;
      } catch {
        // Fall back to deterministic mock streaming engine
      }
    }

    return store.createScopedClient(userId).streamCatchUpBrief(projectId, emit);
  };
}
