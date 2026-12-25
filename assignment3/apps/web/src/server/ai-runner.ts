import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
  AiStreamEvent,
  BookmarkCardView,
  CombSuggestInput,
  CreateBookmarkInput,
  KnowledgeCard,
  ProjectCatchUpBrief,
  QueinbContractError,
  StreamCallback,
  UnderstandingTab,
  WisdomRibbonSuggestion,
  WisdomTraceSnapshot,
} from "@queinb/contracts";
import { getRequestUserId, getScopedClient, getServerStore } from "./store";

type PythonBridgeTask =
  | "queen_bee_synthesis"
  | "selective_synergy"
  | "wisdom_tracer"
  | "understanding_calibration"
  | "comb_organizer"
  | "knowledge_card";

function resolveRepoRoot(): string {
  const candidates = [
    process.cwd(),
    path.resolve(process.cwd(), ".."),
    path.resolve(process.cwd(), "../.."),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "services/ai-engine/cli_bridge.py"))) {
      return dir;
    }
  }
  return process.cwd();
}

function loadRootDotEnvOnce(): void {
  const rootEnv = path.join(resolveRepoRoot(), ".env");
  if (!fs.existsSync(rootEnv)) return;
  const content = fs.readFileSync(rootEnv, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

export function isPythonAiMode(): boolean {
  loadRootDotEnvOnce();
  return (
    process.env.QUEINB_AI_MODE === "python" &&
    Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0)
  );
}

async function runPythonCliBridge<TPayload>(
  task: PythonBridgeTask,
  context: Record<string, unknown>,
  onStream?: StreamCallback<unknown>
): Promise<{ payload: TPayload; iterations: number }> {
  const root = resolveRepoRoot();
  const venvPy = path.join(root, ".venv/bin/python");
  const pythonBin =
    process.env.QUEINB_PYTHON_BIN || (fs.existsSync(venvPy) ? venvPy : "python3");
  const scriptPath = path.join(root, "services/ai-engine/cli_bridge.py");

  return new Promise((resolve, reject) => {
    const child = spawn(pythonBin, [scriptPath], {
      cwd: path.join(root, "services/ai-engine"),
      env: { ...process.env },
      stdio: ["pipe", "pipe", "pipe"],
    });

    // Forward code5.py-style LLM + tool iteration logs live to the server console!
    child.stderr.on("data", (chunk: Buffer) => {
      if (process.env.QUEINB_SILENT_AGENT_LOGS !== "1") {
        process.stderr.write(chunk);
      }
    });

    let stdoutBuf = "";
    let finalPayload: TPayload | undefined;
    let lastIteration = 1;

    const handleLine = (rawLine: string) => {
      const line = rawLine.trim();
      if (!line) return;
      let evt: AiStreamEvent<TPayload>;
      try {
        evt = JSON.parse(line) as AiStreamEvent<TPayload>;
      } catch {
        return;
      }
      if (evt.iteration) lastIteration = evt.iteration;
      onStream?.(evt);
      if (evt.stage === "complete" && evt.payload !== undefined) {
        finalPayload = evt.payload;
      } else if (evt.stage === "error") {
        reject(
          new QueinbContractError(
            "AI_ENGINE_ERROR",
            evt.label || "Python AI Engine failed.",
            Boolean(evt.retryable)
          )
        );
      }
    };

    child.stdout.on("data", (chunk: Buffer) => {
      stdoutBuf += chunk.toString("utf8");
      const lines = stdoutBuf.split("\n");
      stdoutBuf = lines.pop() ?? "";
      for (const l of lines) handleLine(l);
    });

    child.on("error", (err) => {
      reject(new QueinbContractError("AI_ENGINE_SPAWN_ERROR", err.message, true));
    });

    child.on("close", (code) => {
      if (stdoutBuf.trim()) handleLine(stdoutBuf);
      if (finalPayload !== undefined) {
        resolve({ payload: finalPayload, iterations: lastIteration });
      } else if (code !== 0) {
        reject(
          new QueinbContractError(
            "AI_ENGINE_EXIT_ERROR",
            `Python AI Engine exited with code ${code}.`,
            true
          )
        );
      } else {
        reject(
          new QueinbContractError(
            "STREAM_INCOMPLETE",
            "Python AI Engine completed without returning a validated payload.",
            true
          )
        );
      }
    });

    child.stdin.write(JSON.stringify({ task, context }));
    child.stdin.end();
  });
}

export async function executeSuggestCombAndRibbon(
  request: Request,
  input: CombSuggestInput
): Promise<WisdomRibbonSuggestion> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.suggestCombAndRibbon(input);
  }
  try {
    const ws = await client.getWorkspace();
    const { payload } = await runPythonCliBridge<WisdomRibbonSuggestion>("comb_organizer", {
      title: input.title,
      url: input.url,
      excerpt: input.excerpt,
      projects: ws.projects,
      tasks: ws.tasks,
    });
    return payload;
  } catch {
    // Never block or break S1 extension popover if Gemini is slow or rate-limited
    return client.suggestCombAndRibbon(input);
  }
}

export async function executeCreateBookmarkStream(
  request: Request,
  input: CreateBookmarkInput,
  onStream?: StreamCallback<KnowledgeCard>
): Promise<BookmarkCardView> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.createBookmark(input, onStream);
  }
  const created = await client.createBookmark(input);
  try {
    const { payload } = await runPythonCliBridge<{
      aiSummary: string;
      keyClaims: string[];
      personalTakeaways: string[];
      concepts: { name: string; weight: number }[];
      readingDepth: "skimmed" | "moderate" | "deep";
      connections: string[];
      aiTrailSummary: string;
    }>(
      "knowledge_card",
      {
        title: input.title,
        url: input.url,
        userInsight: input.userInsight,
        highlights: input.highlights,
        prunedExcerpt: input.prunedExcerpt,
        readingDepth: input.readingDepth,
      },
      onStream as StreamCallback<unknown>
    );

    const store = getServerStore();
    const kc = store.db.knowledgeCards[created.id];
    if (kc) {
      kc.pagePart.aiSummary = payload.aiSummary;
      kc.pagePart.keyClaims = payload.keyClaims;
      kc.personalPart.personalTakeaways = payload.personalTakeaways;
      kc.personalPart.concepts = payload.concepts;
      kc.personalPart.readingDepth = payload.readingDepth;
      kc.personalPart.connections = payload.connections;
      kc.lastUpdatedAt = new Date().toISOString();
      store.saveToDisk();
    }
    const refreshed = (await client.getAllMyCards()).find((c) => c.id === created.id);
    return refreshed ?? created;
  } catch (err) {
    // Bookmark MUST always succeed cleanly even if Gemini extraction fails or hits 429/503!
    onStream?.({
      stage: "progress",
      label: `Saved bookmark cleanly (Gemini extraction fallback: ${err instanceof Error ? err.message : "unavailable"}).`,
    });
    return created;
  }
}

export async function executeRegenerateCardStream(
  request: Request,
  bookmarkId: string,
  onStream?: StreamCallback<KnowledgeCard>
): Promise<KnowledgeCard> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.streamRegenerateCard(bookmarkId, onStream);
  }
  const cards = await client.getAllMyCards();
  const target = cards.find((c) => c.id === bookmarkId);
  if (!target) {
    return client.streamRegenerateCard(bookmarkId, onStream);
  }
  const { payload } = await runPythonCliBridge<{
    aiSummary: string;
    keyClaims: string[];
    personalTakeaways: string[];
    concepts: { name: string; weight: number }[];
    readingDepth: "skimmed" | "moderate" | "deep";
    connections: string[];
    aiTrailSummary: string;
  }>(
    "knowledge_card",
    {
      title: target.title,
      url: target.url,
      userInsight: target.userInsight,
      readingDepth: target.knowledgeCard?.personalPart.readingDepth ?? "moderate",
    },
    onStream as StreamCallback<unknown>
  );

  const store = getServerStore();
  const existing = store.db.knowledgeCards[bookmarkId];
  if (!existing) {
    return client.streamRegenerateCard(bookmarkId, onStream);
  }
  const pinned = new Set(existing.pinnedFields);
  if (!pinned.has("aiSummary")) existing.pagePart.aiSummary = payload.aiSummary;
  if (!pinned.has("keyClaims")) existing.pagePart.keyClaims = payload.keyClaims;
  if (!pinned.has("personalTakeaways"))
    existing.personalPart.personalTakeaways = payload.personalTakeaways;
  existing.personalPart.concepts = payload.concepts;
  if (!pinned.has("readingDepth")) existing.personalPart.readingDepth = payload.readingDepth;
  if (!pinned.has("connections")) existing.personalPart.connections = payload.connections;
  existing.lastUpdatedAt = new Date().toISOString();
  store.saveToDisk();
  return structuredClone(existing);
}

export async function executeProjectRefreshStream(
  request: Request,
  projectId: string,
  onStream?: StreamCallback<{ updatedCount: number; skippedCount: number }>
): Promise<BookmarkCardView[]> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.streamProjectRefresh(projectId, onStream);
  }
  const userId = getRequestUserId(request);
  const { project, cards } = await client.getProjectCards(projectId);
  const ownCards = cards.filter((c) => c.creatorId === userId);
  const { payload } = await runPythonCliBridge<{
    updatedCards: {
      bookmarkId: string;
      personalTakeaways: string[];
      concepts: { name: string; weight: number }[];
      readingDepth: "skimmed" | "moderate" | "deep";
      connections: string[];
    }[];
    skippedCount: number;
  }>(
    "selective_synergy",
    { projectId, projectName: project.name, cards: ownCards },
    onStream as StreamCallback<unknown>
  );

  const store = getServerStore();
  for (const upd of payload.updatedCards) {
    const kc = store.db.knowledgeCards[upd.bookmarkId];
    if (!kc) continue;
    const pinned = new Set(kc.pinnedFields);
    if (!pinned.has("personalTakeaways"))
      kc.personalPart.personalTakeaways = upd.personalTakeaways;
    kc.personalPart.concepts = upd.concepts;
    if (!pinned.has("readingDepth")) kc.personalPart.readingDepth = upd.readingDepth;
    if (!pinned.has("connections")) kc.personalPart.connections = upd.connections;
    kc.lastUpdatedAt = new Date().toISOString();
  }
  store.saveToDisk();
  return (await client.getProjectCards(projectId)).cards;
}

export async function executeUnderstandingStream(
  request: Request,
  projectId: string,
  onStream?: StreamCallback<UnderstandingTab>
): Promise<UnderstandingTab> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.streamRefreshUnderstandingTab(projectId, onStream);
  }
  const userId = getRequestUserId(request);
  const current = await client.getUnderstandingTab(projectId);
  const { project, cards } = await client.getProjectCards(projectId);
  const ownCards = cards.filter((c) => c.creatorId === userId);
  const corrections = current.statements
    .filter((s) => s.correction)
    .map((s) => ({ statementId: s.id, text: s.text, ...s.correction }));

  const { payload } = await runPythonCliBridge<{
    overview: string;
    statements: UnderstandingTab["statements"];
  }>(
    "understanding_calibration",
    {
      projectId,
      projectName: project.name,
      projectGoal: project.goal,
      cards: ownCards,
      corrections,
    },
    onStream as StreamCallback<unknown>
  );

  const updated: UnderstandingTab = {
    userId,
    projectId,
    overview: payload.overview,
    statements: payload.statements.map((st) => {
      const prev = current.statements.find((p) => p.id === st.id);
      return { ...st, correction: prev?.correction ?? null };
    }),
    lastUpdatedAt: new Date().toISOString(),
  };
  const store = getServerStore();
  store.db.understandingTabs[`${userId}::${projectId}`] = structuredClone(updated);
  store.saveToDisk();
  return updated;
}

export async function executeCatchUpStream(
  request: Request,
  projectId: string,
  onStream?: StreamCallback<ProjectCatchUpBrief>
): Promise<ProjectCatchUpBrief> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.streamCatchUpBrief(projectId, onStream);
  }
  const userId = getRequestUserId(request);
  const { project, cards, members } = await client.getProjectCards(projectId);
  const sharedCards = cards.filter((c) => c.visibility === "project_level");

  const { payload, iterations } = await runPythonCliBridge<{
    collectiveUnderstanding: string;
    claimComparisons: ProjectCatchUpBrief["claimComparisons"];
    memberStandings: ProjectCatchUpBrief["memberStandings"];
    viewerPosition?: string | null;
    viewerGaps: string[];
    readingPath: ProjectCatchUpBrief["readingPath"];
  }>(
    "queen_bee_synthesis",
    {
      projectId,
      projectName: project.name,
      projectGoal: project.goal,
      viewerUserId: project.myRole ? userId : null,
      cards: sharedCards,
      members,
    },
    onStream as StreamCallback<unknown>
  );

  const brief: ProjectCatchUpBrief = {
    projectId,
    collectiveUnderstanding: payload.collectiveUnderstanding,
    claimComparisons: payload.claimComparisons,
    memberStandings: payload.memberStandings,
    viewerPosition: project.myRole ? (payload.viewerPosition ?? null) : null,
    viewerGaps: project.myRole ? payload.viewerGaps : [],
    readingPath: payload.readingPath,
    isPublicReadOnlyViewer: !project.myRole,
    sourceCardCount: sharedCards.length,
    agentIterationsUsed: iterations,
    lastUpdatedAt: new Date().toISOString(),
  };
  const store = getServerStore();
  store.db.catchUpBriefs[projectId] = structuredClone(brief);
  store.saveToDisk();
  return brief;
}

export async function executeWisdomTraceStream(
  request: Request,
  projectId: string,
  onStream?: StreamCallback<WisdomTraceSnapshot>
): Promise<WisdomTraceSnapshot> {
  const client = getScopedClient(request);
  if (!isPythonAiMode()) {
    return client.streamDecodeWisdomTrace(projectId, onStream);
  }
  const userId = getRequestUserId(request);
  const current = await client.getWisdomTrace(projectId);
  const { project, cards } = await client.getProjectCards(projectId);
  const store = getServerStore();
  const userEvents = store.db.events.filter((e) => e.userId === userId);
  const ownCards = cards.filter((c) => c.creatorId === userId);

  const { payload } = await runPythonCliBridge<{
    objectiveCoverageSummary: string;
    decodedThemes: WisdomTraceSnapshot["themes"];
  }>(
    "wisdom_tracer",
    {
      projectId,
      projectName: project.name,
      projectGoal: project.goal,
      events: userEvents,
      cards: ownCards,
    },
    onStream as StreamCallback<unknown>
  );

  const existingGuiding = current.themes.filter((t) => t.isGuidingQuestion);
  const mergedThemes: WisdomTraceSnapshot["themes"] = [
    ...existingGuiding,
    ...payload.decodedThemes.map((t) => ({
      ...t,
      isGuidingQuestion: false,
      confirmed: false,
      promotedProjectId: null,
      updatedAt: new Date().toISOString(),
    })),
  ];
  store.db.userThemesByUser[userId] = structuredClone(mergedThemes);
  store.saveToDisk();
  return {
    ...current,
    objectiveCoverageSummary: payload.objectiveCoverageSummary,
    themes: mergedThemes,
    lastUpdatedAt: new Date().toISOString(),
  };
}
