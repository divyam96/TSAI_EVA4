import {
  BrowsingEvent,
  LocalWisdomPacket,
  ObjectiveAlignment,
  ReadingDepth,
} from "@queinb/contracts";

export interface SyncedHoneyDigest {
  projectId: string;
  projectName: string;
  projectGoal: string;
  knownConcepts: string[];
  openGaps: string[];
}

export interface ThreeWindsInput {
  honey?: SyncedHoneyDigest | null;
  recentTrailTitles: string[];
  recentTrailThemes: string[];
  currentPage: {
    title: string;
    domain: string;
    prunedExcerpt: string;
    highlights: string[];
    readingDepth: ReadingDepth;
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 4);
}

/**
 * Local Wisdom Distiller — The Three Winds:
 * 1. Synced Honey (Collective Wisdom): what the hive already knows & what gaps remain
 * 2. Trail's Latent Concepts: emerging threads across the last few stops
 * 3. Current Page at Hand: pruned deep-read text and highlights
 */
export function distillLocalWisdom(input: ThreeWindsInput): LocalWisdomPacket {
  const { honey, recentTrailTitles, recentTrailThemes, currentPage } = input;
  const pageText = `${currentPage.title} ${currentPage.highlights.join(" ")} ${currentPage.prunedExcerpt}`;
  const pageTokens = new Set(tokenize(pageText));

  // Wind 1: Honey relation & Objective Alignment
  let objectiveAlignment: ObjectiveAlignment = "moderate";
  let honeyRelation = "Standalone foraging note awaiting hive assignment.";

  if (honey) {
    const goalTokens = tokenize(`${honey.projectName} ${honey.projectGoal}`);
    const gapMatches = honey.openGaps.filter((gap) =>
      tokenize(gap).some((tok) => pageTokens.has(tok))
    );
    const conceptMatches = honey.knownConcepts.filter((c) =>
      tokenize(c).some((tok) => pageTokens.has(tok))
    );
    const goalOverlap = goalTokens.filter((tok) => pageTokens.has(tok)).length;

    if (gapMatches.length > 0) {
      objectiveAlignment = "strong";
      honeyRelation = `Addresses open hive gap "${gapMatches[0]}" in ${honey.projectName}.`;
    } else if (goalOverlap >= 2 || conceptMatches.length > 0) {
      objectiveAlignment = "strong";
      honeyRelation = conceptMatches.length
        ? `Deepens known hive concept "${conceptMatches[0]}" for ${honey.projectName}.`
        : `Directly supports the declared goal of ${honey.projectName}.`;
    } else if (goalOverlap === 1) {
      objectiveAlignment = "moderate";
      honeyRelation = `Touches background context around ${honey.projectName}.`;
    } else {
      objectiveAlignment = "detour";
      honeyRelation = `Steps outside ${honey.projectName}'s immediate goal — logged neutrally as an exploratory detour.`;
    }
  }

  // Wind 2: Trail's Latent Concepts
  let trailThread = "Fresh opening stop in this foraging session.";
  let emergentThemeHint: string | null = null;

  if (recentTrailThemes.length > 0) {
    const matchingTheme = recentTrailThemes.find((th) =>
      tokenize(th).some((tok) => pageTokens.has(tok))
    );
    if (matchingTheme) {
      emergentThemeHint = matchingTheme;
      trailThread = `Echoes recurring trail motif "${matchingTheme}".`;
    }
  }

  if (!emergentThemeHint && recentTrailTitles.length > 0) {
    const prev = recentTrailTitles[recentTrailTitles.length - 1];
    const shared = tokenize(prev).filter((tok) => pageTokens.has(tok));
    if (shared.length > 0) {
      trailThread = `Continues inquiry from "${prev}" around ${shared.slice(0, 2).join(" & ")}.`;
    } else {
      trailThread = `Pivots from "${prev}" into ${currentPage.domain}.`;
    }
    if (objectiveAlignment === "detour") {
      emergentThemeHint = "Building a self-reliant, low-waste home";
    }
  }

  // Wind 3: Current Page Takeaway
  const primaryHighlight = currentPage.highlights[0]?.trim();
  const excerptSentence = currentPage.prunedExcerpt.split(/(?<=[.!?])\s+/)[0]?.trim();
  const takeaway = primaryHighlight
    ? `Highlighted insight on ${currentPage.domain}: "${primaryHighlight.slice(0, 140)}"`
    : excerptSentence && excerptSentence.length > 15
      ? `${excerptSentence.slice(0, 160)}`
      : `${currentPage.readingDepth === "deep" ? "Deeply read" : "Reviewed"} ${currentPage.title} on ${currentPage.domain}.`;

  return {
    takeaway,
    honeyRelation,
    trailThread,
    objectiveAlignment,
    emergentThemeHint,
  };
}

/**
 * 30-Day Rolling Retention Window:
 * Automatically prunes unbookmarked foraging events older than `retentionDays`
 * while preserving any event anchored to a saved Bookmark Card.
 */
export function pruneExpiredUnbookmarkedEvents(params: {
  events: BrowsingEvent[];
  bookmarkedAnchorEventIds: Iterable<string>;
  retentionDays?: number;
  nowMs?: number;
}): { retained: BrowsingEvent[]; prunedCount: number } {
  const { events, bookmarkedAnchorEventIds, retentionDays = 30, nowMs = Date.now() } = params;
  const anchors = new Set(bookmarkedAnchorEventIds);
  const cutoffMs = nowMs - retentionDays * 24 * 60 * 60 * 1000;

  const retained: BrowsingEvent[] = [];
  let prunedCount = 0;

  for (const evt of events) {
    if (anchors.has(evt.id)) {
      retained.push(evt);
      continue;
    }
    const endedMs = Date.parse(evt.endedAt || evt.startedAt);
    if (Number.isNaN(endedMs) || endedMs >= cutoffMs) {
      retained.push(evt);
    } else {
      prunedCount += 1;
    }
  }

  return { retained, prunedCount };
}
