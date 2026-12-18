import type {
  ReadingDepth,
  SectionAttentionSummary,
  SectionEngagement,
} from "@queinb/contracts";

/**
 * Local-only DOM telemetry collected in the browser tab.
 * Raw dwellMs, cursorHovers, and scrollStops MUST NEVER leave the browser.
 */
export interface RawDomSection {
  heading: string;
  text: string;
  dwellMs: number;
  cursorHovers: number;
  scrollStops: number;
  highlightedSnippets: string[];
}

/**
 * Sanitized per-section output after Attention-Weighted Context Pruning.
 * Notice: zero raw cursor, scroll, or dwell numbers exist on this type.
 */
export interface PrunedSectionSummary {
  heading: string;
  engagement: SectionEngagement;
  retainedText: string;
}

export interface PrunedAttentionPayload {
  readingDepth: ReadingDepth;
  sectionSummary: SectionAttentionSummary;
  prunedExcerpt: string;
  highlights: string[];
  sections: PrunedSectionSummary[];
}

interface ChromeBuiltInSummarizerSession {
  summarize: (input: string) => Promise<string>;
  destroy?: () => void;
}

interface ChromeBuiltInAiGlobal {
  ai?: {
    summarizer?: {
      create?: () => Promise<ChromeBuiltInSummarizerSession>;
      summarize?: (input: string) => Promise<string>;
    };
  };
}

const MAX_PRUNED_EXCERPT_CHARS = 5000;
const SKIMMED_FIRST_SENTENCE_MAX_CHARS = 88;

/**
 * Classifies a DOM section using local engagement signals:
 * - `deep_read`: user highlighted text in the section OR (`dwellMs >= 8000` with hover/scroll engagement)
 * - `skimmed`: `dwellMs >= 1500`
 * - `skipped`: `dwellMs < 1500`
 */
export function classifySectionEngagement(section: RawDomSection): SectionEngagement {
  const hasHighlight = section.highlightedSnippets.some((snippet) => snippet.trim().length > 0);
  const hasInteractiveAttention = section.cursorHovers > 0 || section.scrollStops > 0;

  if (hasHighlight || (section.dwellMs >= 8000 && hasInteractiveAttention)) {
    return "deep_read";
  }

  if (section.dwellMs >= 1500) {
    return "skimmed";
  }

  return "skipped";
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function extractCompactFirstSentence(text: string): string {
  const clean = normalizeWhitespace(text);
  if (!clean) return "";

  const sentenceMatch = clean.match(/^[^.!?]+[.!?]?/);
  const candidate = (sentenceMatch ? sentenceMatch[0] : clean).trim();
  if (candidate.length <= SKIMMED_FIRST_SENTENCE_MAX_CHARS) {
    return candidate;
  }
  return `${candidate.slice(0, SKIMMED_FIRST_SENTENCE_MAX_CHARS - 1).trimEnd()}…`;
}

function collapseSkimmedDeterministically(heading: string, text: string): string {
  const cleanHeading = normalizeWhitespace(heading) || "Untitled Section";
  const gist = extractCompactFirstSentence(text);
  return gist ? `[Skimmed ${cleanHeading}] ${gist}` : `[Skimmed ${cleanHeading}] …`;
}

async function trySummarizeSkimmedWithBuiltInAi(
  heading: string,
  text: string,
  session: ChromeBuiltInSummarizerSession | null
): Promise<string> {
  const cleanHeading = normalizeWhitespace(heading) || "Untitled Section";
  const cleanText = normalizeWhitespace(text);
  if (!cleanText) {
    return `[Skimmed ${cleanHeading}] …`;
  }

  const aiNamespace = (globalThis as unknown as ChromeBuiltInAiGlobal).ai?.summarizer;

  try {
    if (session) {
      const summary = normalizeWhitespace(await session.summarize(cleanText));
      if (summary) {
        const clipped =
          summary.length > SKIMMED_FIRST_SENTENCE_MAX_CHARS
            ? `${summary.slice(0, SKIMMED_FIRST_SENTENCE_MAX_CHARS - 1).trimEnd()}…`
            : summary;
        return `[Skimmed ${cleanHeading}] ${clipped}`;
      }
    } else if (typeof aiNamespace?.summarize === "function") {
      const summary = normalizeWhitespace(await aiNamespace.summarize(cleanText));
      if (summary) {
        const clipped =
          summary.length > SKIMMED_FIRST_SENTENCE_MAX_CHARS
            ? `${summary.slice(0, SKIMMED_FIRST_SENTENCE_MAX_CHARS - 1).trimEnd()}…`
            : summary;
        return `[Skimmed ${cleanHeading}] ${clipped}`;
      }
    }
  } catch {
    // Fall back deterministically to local heading + first-sentence pruning
  }

  return collapseSkimmedDeterministically(cleanHeading, cleanText);
}

function computeOverallReadingDepth(
  deepReadSections: number,
  skimmedSections: number,
  skippedSections: number,
  highlightCount: number
): ReadingDepth {
  if (deepReadSections >= 2 || (deepReadSections >= 1 && highlightCount > 0)) {
    return "deep";
  }
  if (
    deepReadSections === 1 ||
    (skimmedSections >= 2 && skimmedSections >= skippedSections)
  ) {
    return "moderate";
  }
  return "skimmed";
}

function assemblePrunedPayload(
  rawSections: RawDomSection[],
  prunedSections: PrunedSectionSummary[]
): PrunedAttentionPayload {
  let deepReadSections = 0;
  let skimmedSections = 0;
  let skippedSections = 0;

  const uniqueHighlights: string[] = [];
  const seenHighlights = new Set<string>();

  for (let idx = 0; idx < rawSections.length; idx += 1) {
    const raw = rawSections[idx];
    const classified = prunedSections[idx];

    if (classified.engagement === "deep_read") deepReadSections += 1;
    else if (classified.engagement === "skimmed") skimmedSections += 1;
    else skippedSections += 1;

    for (const rawSnippet of raw.highlightedSnippets) {
      const trimmed = normalizeWhitespace(rawSnippet);
      if (trimmed && !seenHighlights.has(trimmed)) {
        seenHighlights.add(trimmed);
        uniqueHighlights.push(trimmed);
      }
    }
  }

  const rawCharCount = rawSections.reduce(
    (sum, s) => sum + normalizeWhitespace(s.heading).length + normalizeWhitespace(s.text).length,
    0
  );

  const retainedBlocks = prunedSections
    .filter((s) => s.engagement !== "skipped" && s.retainedText.length > 0)
    .map((s) => s.retainedText);

  const joinedExcerpt = retainedBlocks.join("\n\n").slice(0, MAX_PRUNED_EXCERPT_CHARS);

  const prunedRatio =
    rawCharCount > 0
      ? Number(
          Math.min(1, Math.max(0, (rawCharCount - joinedExcerpt.length) / rawCharCount)).toFixed(2)
        )
      : 0;

  const readingDepth = computeOverallReadingDepth(
    deepReadSections,
    skimmedSections,
    skippedSections,
    uniqueHighlights.length
  );

  return {
    readingDepth,
    sectionSummary: {
      deepReadSections,
      skimmedSections,
      skippedSections,
      prunedRatio,
    },
    prunedExcerpt: joinedExcerpt,
    highlights: uniqueHighlights,
    sections: prunedSections,
  };
}

function formatDeepReadSection(section: RawDomSection): string {
  const cleanHeading = normalizeWhitespace(section.heading);
  const cleanBody = normalizeWhitespace(section.text);
  const cleanHighlights = section.highlightedSnippets
    .map((s) => normalizeWhitespace(s))
    .filter(Boolean);

  const lines: string[] = [];
  if (cleanHeading) {
    lines.push(`## ${cleanHeading}`);
  }
  if (cleanHighlights.length > 0) {
    for (const snippet of cleanHighlights) {
      if (!cleanBody.includes(snippet)) {
        lines.push(`> "${snippet}"`);
      }
    }
  }
  if (cleanBody) {
    lines.push(cleanBody);
  }
  return lines.join("\n");
}

/**
 * Synchronous deterministic local Attention-Weighted Context Pruner.
 * Preserves highlighted snippets + `deep_read` sections verbatim, collapses `skimmed`
 * sections to `[Skimmed Heading] <first sentence>`, drops `skipped` sections completely,
 * and strips all raw cursor/scroll/dwell numbers.
 */
export function pruneAttentionSectionsSync(rawSections: RawDomSection[]): PrunedAttentionPayload {
  const prunedSections: PrunedSectionSummary[] = rawSections.map((section) => {
    const heading = normalizeWhitespace(section.heading) || "Untitled Section";
    const engagement = classifySectionEngagement(section);

    if (engagement === "deep_read") {
      return {
        heading,
        engagement,
        retainedText: formatDeepReadSection(section),
      };
    }

    if (engagement === "skimmed") {
      return {
        heading,
        engagement,
        retainedText: collapseSkimmedDeterministically(heading, section.text),
      };
    }

    // `skipped` sections are dropped completely
    return {
      heading,
      engagement: "skipped",
      retainedText: "",
    };
  });

  return assemblePrunedPayload(rawSections, prunedSections);
}

/**
 * Attention-Weighted Context Pruner using Chrome Built-in AI (`globalThis.ai?.summarizer`,
 * Gemini Nano on-device) when available, with deterministic local heading + first-sentence
 * fallback. Raw cursor and scroll telemetry never appears in the returned object.
 */
export async function pruneAttentionSections(
  rawSections: RawDomSection[]
): Promise<PrunedAttentionPayload> {
  const aiSummarizer = (globalThis as unknown as ChromeBuiltInAiGlobal).ai?.summarizer;
  let session: ChromeBuiltInSummarizerSession | null = null;

  const hasSkimmed = rawSections.some((s) => classifySectionEngagement(s) === "skimmed");
  if (hasSkimmed && typeof aiSummarizer?.create === "function") {
    try {
      session = await aiSummarizer.create();
    } catch {
      session = null;
    }
  }

  try {
    const prunedSections: PrunedSectionSummary[] = [];
    for (const section of rawSections) {
      const heading = normalizeWhitespace(section.heading) || "Untitled Section";
      const engagement = classifySectionEngagement(section);

      if (engagement === "deep_read") {
        prunedSections.push({
          heading,
          engagement,
          retainedText: formatDeepReadSection(section),
        });
      } else if (engagement === "skimmed") {
        const collapsed = await trySummarizeSkimmedWithBuiltInAi(heading, section.text, session);
        prunedSections.push({
          heading,
          engagement,
          retainedText: collapsed,
        });
      } else {
        prunedSections.push({
          heading,
          engagement: "skipped",
          retainedText: "",
        });
      }
    }

    return assemblePrunedPayload(rawSections, prunedSections);
  } finally {
    session?.destroy?.();
  }
}
