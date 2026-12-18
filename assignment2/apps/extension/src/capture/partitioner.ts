import type {
  BrowsingEvent,
  PrivacySettings,
  ReadingDepth,
  SectionAttentionSummary,
} from "@queinb/contracts";
import { evaluateGuardBees, extractDomainInfo } from "./guard-bees";

export interface PageVisitSignal {
  url: string;
  title: string;
  timestampMs: number;
  incognito?: boolean;
  highlights?: string[];
  prunedExcerpt?: string;
  readingDepth?: ReadingDepth;
  sectionSummary?: SectionAttentionSummary;
}

export interface OutboundClickSignal {
  fromUrl: string;
  toUrl: string;
  timestampMs: number;
}

export interface PartitionerOptions {
  userId?: string;
  maxIdleGapMs?: number;
  clickLinkTtlMs?: number;
  settings?: Partial<
    Pick<PrivacySettings, "captureEnabled" | "builtInExclusions" | "customExcludedDomains">
  >;
}

interface ActivePartition {
  id: string;
  userId: string;
  domain: string;
  url: string;
  title: string;
  startedAtMs: number;
  lastActiveMs: number;
  highlights: string[];
  prunedExcerpt: string;
  readingDepth: ReadingDepth;
  sectionSummary?: SectionAttentionSummary;
  clickSourceEventId: string | null;
}

interface PendingClickLink {
  sourceEventId: string;
  sourceDomain: string;
  targetUrl: string;
  targetDomain: string;
  clickedAtMs: number;
}

const DEFAULT_MAX_IDLE_GAP_MS = 15 * 60 * 1000; // 15 minutes continuous stretch window
const DEFAULT_CLICK_LINK_TTL_MS = 10 * 60 * 1000; // 10 minutes for background tab opens

function normalizeUrlForClickMatch(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Partitions continuous browsing activity by website (`domain`) and continuous active
 * time interval (`startedAt` -> `endedAt`, `dwellMs`), while linking events via
 * `clickSourceEventId` whenever a page was opened by clicking an outbound link from
 * a previously captured event.
 */
export class BrowsingPartitioner {
  private userId: string;
  private maxIdleGapMs: number;
  private clickLinkTtlMs: number;
  private settings?: PartitionerOptions["settings"];
  private sequence = 0;

  private active: ActivePartition | null = null;
  private completedEvents: BrowsingEvent[] = [];
  private lastEventIdByDomain = new Map<string, string>();
  private pendingClicks: PendingClickLink[] = [];

  constructor(options: PartitionerOptions = {}) {
    this.userId = options.userId ?? "user-tenzin";
    this.maxIdleGapMs = options.maxIdleGapMs ?? DEFAULT_MAX_IDLE_GAP_MS;
    this.clickLinkTtlMs = options.clickLinkTtlMs ?? DEFAULT_CLICK_LINK_TTL_MS;
    this.settings = options.settings;
  }

  setUserId(userId: string): void {
    this.userId = userId;
  }

  updateSettings(settings: PartitionerOptions["settings"]): BrowsingEvent | null {
    this.settings = settings;
    if (this.active) {
      const check = evaluateGuardBees({
        url: this.active.url,
        incognito: false,
        settings: this.settings,
      });
      if (!check.allowed) {
        return this.flushActive(this.active.lastActiveMs);
      }
    }
    return null;
  }

  getActivePartition(): Readonly<ActivePartition> | null {
    return this.active ? { ...this.active, highlights: [...this.active.highlights] } : null;
  }

  getCompletedEvents(): BrowsingEvent[] {
    return [...this.completedEvents];
  }

  drainCompletedEvents(): BrowsingEvent[] {
    const drained = [...this.completedEvents];
    this.completedEvents = [];
    return drained;
  }

  /**
   * Records an outbound link click on a page so that when the destination page
   * opens (in the same tab or a new tab), its resulting BrowsingEvent receives
   * `clickSourceEventId` pointing back to the source BrowsingEvent.
   */
  recordOutboundClick({ fromUrl, toUrl, timestampMs }: OutboundClickSignal): void {
    const fromInfo = extractDomainInfo(fromUrl);
    const toInfo = extractDomainInfo(toUrl);
    if (fromInfo.isInternal || toInfo.isInternal) return;

    const sourceEventId =
      this.active && this.active.domain === fromInfo.domain
        ? this.active.id
        : this.lastEventIdByDomain.get(fromInfo.domain) ?? null;

    if (!sourceEventId) return;

    this.pruneExpiredPendingClicks(timestampMs);
    this.pendingClicks.push({
      sourceEventId,
      sourceDomain: fromInfo.domain,
      targetUrl: normalizeUrlForClickMatch(toUrl),
      targetDomain: toInfo.domain,
      clickedAtMs: timestampMs,
    });
  }

  /**
   * Attaches a user highlight or pruned DOM attention summary to the active website partition.
   */
  enrichActivePartition(update: {
    url?: string;
    highlights?: string[];
    prunedExcerpt?: string;
    readingDepth?: ReadingDepth;
    sectionSummary?: SectionAttentionSummary;
    timestampMs?: number;
  }): void {
    if (!this.active) return;
    if (update.url) {
      const { domain } = extractDomainInfo(update.url);
      if (domain !== this.active.domain) return;
    }

    if (update.timestampMs !== undefined && update.timestampMs >= this.active.lastActiveMs) {
      this.active.lastActiveMs = update.timestampMs;
    }

    if (update.highlights?.length) {
      for (const h of update.highlights) {
        const trimmed = h.trim();
        if (trimmed && !this.active.highlights.includes(trimmed)) {
          this.active.highlights.push(trimmed);
        }
      }
    }

    if (update.prunedExcerpt) {
      this.active.prunedExcerpt = update.prunedExcerpt.slice(0, 5000);
    }
    if (update.readingDepth) {
      this.active.readingDepth = update.readingDepth;
    }
    if (update.sectionSummary) {
      this.active.sectionSummary = update.sectionSummary;
    }
  }

  /**
   * Processes a page visit/activation:
   * - Guard-bee blocked pages close any open partition and are NEVER recorded.
   * - Same-domain visits within `maxIdleGapMs` extend the continuous stretch on that website.
   * - Cross-domain visits (or visits after an idle gap) close & emit the previous BrowsingEvent
   *   and open a new partition, resolving any matching Click-Link (`clickSourceEventId`).
   */
  visitPage(signal: PageVisitSignal): BrowsingEvent | null {
    const decision = evaluateGuardBees({
      url: signal.url,
      incognito: signal.incognito,
      settings: this.settings,
    });

    if (!decision.allowed) {
      return this.flushActive(signal.timestampMs);
    }

    const { domain } = decision;

    // Same website within continuous active stretch -> merge into current partition
    if (
      this.active &&
      this.active.domain === domain &&
      signal.timestampMs >= this.active.lastActiveMs &&
      signal.timestampMs - this.active.lastActiveMs <= this.maxIdleGapMs
    ) {
      this.active.lastActiveMs = signal.timestampMs;
      this.active.url = signal.url;
      if (signal.title.trim()) {
        this.active.title = signal.title.trim();
      }
      this.enrichActivePartition({
        highlights: signal.highlights,
        prunedExcerpt: signal.prunedExcerpt,
        readingDepth: signal.readingDepth,
        sectionSummary: signal.sectionSummary,
      });
      return null;
    }

    // Different website or idle gap exceeded -> finalize previous partition
    let flushed: BrowsingEvent | null = null;
    if (this.active) {
      const endMs =
        signal.timestampMs - this.active.lastActiveMs > this.maxIdleGapMs
          ? this.active.lastActiveMs
          : Math.max(this.active.startedAtMs, signal.timestampMs);
      flushed = this.flushActive(endMs);
    }

    const clickSourceEventId = this.consumeMatchingClickLink(signal.url, domain, signal.timestampMs);

    this.sequence += 1;
    const id = `evt-${signal.timestampMs}-${this.sequence}`;

    this.active = {
      id,
      userId: this.userId,
      domain,
      url: signal.url,
      title: signal.title.trim() || domain,
      startedAtMs: signal.timestampMs,
      lastActiveMs: signal.timestampMs,
      highlights: [...new Set((signal.highlights ?? []).map((h) => h.trim()).filter(Boolean))],
      prunedExcerpt: (signal.prunedExcerpt ?? "").slice(0, 5000),
      readingDepth: signal.readingDepth ?? "moderate",
      sectionSummary: signal.sectionSummary,
      clickSourceEventId,
    };
    this.lastEventIdByDomain.set(domain, id);

    return flushed;
  }

  /**
   * Flushes and closes the currently active partition at `endedAtMs`, returning the
   * finalized `BrowsingEvent`.
   */
  flushActive(endedAtMs?: number): BrowsingEvent | null {
    if (!this.active) return null;

    const current = this.active;
    this.active = null;

    const resolvedEndMs = Math.max(
      current.startedAtMs,
      endedAtMs !== undefined ? endedAtMs : current.lastActiveMs
    );
    const dwellMs = Math.max(0, Math.round(resolvedEndMs - current.startedAtMs));
    const dwellSec = Math.max(1, Math.round(dwellMs / 1000));

    const event: BrowsingEvent = {
      id: current.id,
      userId: current.userId,
      domain: current.domain,
      url: current.url,
      title: current.title || current.domain,
      startedAt: new Date(current.startedAtMs).toISOString(),
      endedAt: new Date(resolvedEndMs).toISOString(),
      dwellMs,
      highlights: current.highlights,
      prunedExcerpt: current.prunedExcerpt,
      readingDepth: current.readingDepth,
      ...(current.sectionSummary ? { sectionSummary: current.sectionSummary } : {}),
      clickSourceEventId: current.clickSourceEventId,
      aiTrailSummary: `${
        current.readingDepth === "deep"
          ? "Deep-read"
          : current.readingDepth === "skimmed"
            ? "Skimmed"
            : "Visited"
      } ${current.title || current.domain} on ${current.domain} (${dwellSec}s).`,
    };

    this.completedEvents.push(event);
    this.lastEventIdByDomain.set(current.domain, event.id);
    return event;
  }

  private pruneExpiredPendingClicks(nowMs: number): void {
    this.pendingClicks = this.pendingClicks.filter(
      (click) => nowMs - click.clickedAtMs <= this.clickLinkTtlMs
    );
  }

  private consumeMatchingClickLink(
    url: string,
    domain: string,
    timestampMs: number
  ): string | null {
    this.pruneExpiredPendingClicks(timestampMs);
    const normalizedUrl = normalizeUrlForClickMatch(url);

    // Prefer exact normalized URL match (most recent first), then target domain match
    for (let i = this.pendingClicks.length - 1; i >= 0; i -= 1) {
      const candidate = this.pendingClicks[i];
      if (candidate.targetUrl === normalizedUrl) {
        this.pendingClicks.splice(i, 1);
        return candidate.sourceEventId;
      }
    }

    for (let i = this.pendingClicks.length - 1; i >= 0; i -= 1) {
      const candidate = this.pendingClicks[i];
      if (candidate.targetDomain === domain && candidate.sourceDomain !== domain) {
        this.pendingClicks.splice(i, 1);
        return candidate.sourceEventId;
      }
    }

    return null;
  }
}
