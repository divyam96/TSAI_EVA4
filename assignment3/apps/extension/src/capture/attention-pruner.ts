import {
  BrowsingEvent,
  ReadingDepth,
  SectionAttentionSummary,
  SectionEngagement,
} from "@queinb/contracts";

export interface RawDomSectionObservation {
  heading?: string;
  text: string;
  dwellMs: number;
  highlighted?: boolean;
  /** Raw telemetry fields that MUST NEVER leave the device */
  rawScrollVelocityPxPerSec?: number;
  rawCursorSamples?: number;
}

export interface AdaptivePruneResult {
  prunedExcerpt: string;
  readingDepth: ReadingDepth;
  sectionSummary: SectionAttentionSummary;
}

/**
 * Adaptive Attention Reader:
 * Scales the deep-read vs. skim threshold by each section's word count and the
 * researcher's personal reading pace (`wordsPerMinute`, default 220 WPM).
 * Strips all raw scroll/cursor telemetry before producing the pruned excerpt.
 */
export function prunePageAttentionAdaptive(
  sections: RawDomSectionObservation[],
  options?: { userWpm?: number; maxChars?: number }
): AdaptivePruneResult {
  const userWpm = Math.max(100, Math.min(450, options?.userWpm ?? 220));
  const maxChars = options?.maxChars ?? 3600;

  let deepReadSections = 0;
  let skimmedSections = 0;
  let skippedSections = 0;
  let totalChars = 0;
  const keptSnippets: string[] = [];

  for (const sec of sections) {
    const cleanText = sec.text.replace(/\s+/g, " ").trim();
    if (!cleanText) continue;
    totalChars += cleanText.length;

    const wordCount = Math.max(8, cleanText.split(/\s+/).length);
    const expectedFullReadMs = (wordCount / userWpm) * 60_000;
    // Deep-read if highlighted OR dwell >= 45% of expected reading time (floored at 3.5s)
    const deepThresholdMs = Math.max(3500, expectedFullReadMs * 0.45);
    const skimThresholdMs = Math.max(1200, expectedFullReadMs * 0.12);

    let engagement: SectionEngagement;
    if (sec.highlighted || sec.dwellMs >= deepThresholdMs) {
      engagement = "deep_read";
      deepReadSections += 1;
      keptSnippets.push(sec.heading ? `${sec.heading}: ${cleanText}` : cleanText);
    } else if (sec.dwellMs >= skimThresholdMs) {
      engagement = "skimmed";
      skimmedSections += 1;
      const firstSentence = cleanText.split(/(?<=[.!?])\s+/)[0] ?? cleanText.slice(0, 140);
      keptSnippets.push(sec.heading ? `${sec.heading}: ${firstSentence}` : firstSentence);
    } else {
      engagement = "skipped";
      skippedSections += 1;
    }
    void engagement;
  }

  const prunedExcerpt = keptSnippets.join("\n").slice(0, maxChars);
  const prunedRatio =
    totalChars > 0 ? Math.min(1, Math.max(0, 1 - prunedExcerpt.length / totalChars)) : 0;

  const readingDepth: ReadingDepth =
    deepReadSections >= 2 || (deepReadSections === 1 && skimmedSections === 0)
      ? "deep"
      : deepReadSections === 1 || skimmedSections >= 2
        ? "moderate"
        : "skimmed";

  return {
    prunedExcerpt,
    readingDepth,
    sectionSummary: {
      deepReadSections,
      skimmedSections,
      skippedSections,
      prunedRatio: Number(prunedRatio.toFixed(2)),
    },
  };
}

export function canonicalizeForagingUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = "";
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.startsWith("utm_") || key === "fbclid" || key === "gclid" || key === "ref") {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Noise Curator:
 * - Drops `<2000ms` accidental bounces (unless the user highlighted text)
 * - Merges consecutive or duplicate canonical URLs within the same session window
 */
export function curateForagingNoise(
  events: BrowsingEvent[],
  minDwellMs = 2000
): { curated: BrowsingEvent[]; droppedBounces: number; mergedDuplicates: number } {
  const byCanonical = new Map<string, BrowsingEvent>();
  let droppedBounces = 0;
  let mergedDuplicates = 0;

  for (const evt of events) {
    if (evt.dwellMs < minDwellMs && evt.highlights.length === 0) {
      droppedBounces += 1;
      continue;
    }
    const key = `${evt.userId}::${canonicalizeForagingUrl(evt.url)}`;
    const existing = byCanonical.get(key);
    if (!existing) {
      byCanonical.set(key, { ...evt, highlights: [...evt.highlights] });
    } else {
      mergedDuplicates += 1;
      existing.dwellMs += evt.dwellMs;
      existing.endedAt = evt.endedAt > existing.endedAt ? evt.endedAt : existing.endedAt;
      existing.highlights = Array.from(new Set([...existing.highlights, ...evt.highlights]));
      if (evt.readingDepth === "deep") existing.readingDepth = "deep";
      if (evt.localWisdom && !existing.localWisdom) {
        existing.localWisdom = evt.localWisdom;
      }
    }
  }

  return {
    curated: Array.from(byCanonical.values()),
    droppedBounces,
    mergedDuplicates,
  };
}
