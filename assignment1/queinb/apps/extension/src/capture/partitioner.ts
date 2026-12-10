import {
  checkUrlExclusion,
  normalizeDomainPattern,
  type ExclusionReason,
} from '@queinb/contracts';
import type { LocalBrowsingEvent } from '../shared/storage';

export interface PartitionerOptions {
  captureEnabled?: boolean;
  customExcludedDomains?: string[];
  maxRollingBuffer?: number;
  maxContinuousGapMs?: number;
  now?: () => number;
  idGenerator?: () => string;
  onPartitionFinalized?: (event: LocalBrowsingEvent) => void;
  onTrailingEventLinked?: (bookmarkId: string, event: LocalBrowsingEvent) => void;
}

export interface VisitInput {
  url: string;
  title: string;
  isIncognito?: boolean;
  tabId?: number;
}

export interface EngagementInput {
  url: string;
  title?: string;
  isIncognito?: boolean;
  highlights?: string[];
  pageExcerpt?: string;
}

interface ActivePartition {
  id: string;
  domain: string;
  url: string;
  title: string;
  startedAtMs: number;
  endedAtMs: number;
  dwellMs: number;
  lastFocusStartMs: number | null;
  highlights: string[];
  pageExcerpt?: string;
  tabId?: number;
}

interface TrailingBookmarkTracker {
  bookmarkId: string;
  anchorEventId: string | null;
  remaining: number;
  linkedEvents: LocalBrowsingEvent[];
}

const DEFAULT_MAX_ROLLING_BUFFER = 50;
const DEFAULT_MAX_CONTINUOUS_GAP_MS = 5 * 60 * 1000; // 5 minutes
const MAX_EXCERPT_LENGTH = 4000;

export function sanitizePageExcerpt(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, MAX_EXCERPT_LENGTH);
}

/**
 * Partitioned Capture Engine (PDP Pillar 1 & 2)
 *
 * - Partitions browsing by website (domain) + continuous time interval spent there.
 * - Records page visits, active tab dwell/focus duration, highlighted text, and sanitized page excerpt.
 * - Uses checkUrlExclusion from @queinb/contracts to skip Incognito, Banking, Personal Email,
 *   and custom excluded domains BEFORE recording or syncing anything.
 * - Immediately halts new recording when captureEnabled is false.
 * - Maintains a local rolling buffer so saving a bookmark attaches -5 prior events
 *   and links +5 trailing events as browsing continues.
 */
export class PartitionedCaptureEngine {
  private captureEnabled: boolean;
  private customExcludedDomains: string[];
  private readonly maxRollingBuffer: number;
  private readonly maxContinuousGapMs: number;
  private readonly now: () => number;
  private readonly idGenerator: () => string;
  private readonly onPartitionFinalized?: (event: LocalBrowsingEvent) => void;
  private readonly onTrailingEventLinked?: (
    bookmarkId: string,
    event: LocalBrowsingEvent
  ) => void;

  private activePartition: ActivePartition | null = null;
  private rollingBuffer: LocalBrowsingEvent[] = [];
  private pendingSyncQueue: LocalBrowsingEvent[] = [];
  private trailingTrackers: Map<string, TrailingBookmarkTracker> = new Map();
  private seq = 0;

  constructor(options: PartitionerOptions = {}) {
    this.captureEnabled = options.captureEnabled ?? true;
    this.customExcludedDomains = (options.customExcludedDomains ?? [])
      .map(normalizeDomainPattern)
      .filter(Boolean);
    this.maxRollingBuffer = options.maxRollingBuffer ?? DEFAULT_MAX_ROLLING_BUFFER;
    this.maxContinuousGapMs =
      options.maxContinuousGapMs ?? DEFAULT_MAX_CONTINUOUS_GAP_MS;
    this.now = options.now ?? (() => Date.now());
    this.idGenerator =
      options.idGenerator ??
      (() => {
        this.seq += 1;
        return `evt_${this.now()}_${this.seq}`;
      });
    this.onPartitionFinalized = options.onPartitionFinalized;
    this.onTrailingEventLinked = options.onTrailingEventLinked;
  }

  public isCaptureEnabled(): boolean {
    return this.captureEnabled;
  }

  public getCustomExcludedDomains(): string[] {
    return [...this.customExcludedDomains];
  }

  public hydrate(state: {
    captureEnabled?: boolean;
    customExcludedDomains?: string[];
    rollingBuffer?: LocalBrowsingEvent[];
    pendingSyncQueue?: LocalBrowsingEvent[];
  }): void {
    if (state.captureEnabled !== undefined) {
      this.captureEnabled = state.captureEnabled;
    }
    if (state.customExcludedDomains) {
      this.customExcludedDomains = state.customExcludedDomains
        .map(normalizeDomainPattern)
        .filter(Boolean);
    }
    if (state.rollingBuffer) {
      this.rollingBuffer = state.rollingBuffer.slice(-this.maxRollingBuffer);
    }
    if (state.pendingSyncQueue) {
      this.pendingSyncQueue = [...state.pendingSyncQueue];
    }
  }

  public checkExclusion(
    url: string,
    isIncognito = false
  ): { excluded: boolean; reason: ExclusionReason; domain: string } {
    return checkUrlExclusion(url, {
      isIncognito,
      customExcludedDomains: this.customExcludedDomains,
    });
  }

  public setCaptureEnabled(enabled: boolean): LocalBrowsingEvent | null {
    if (this.captureEnabled === enabled) return null;
    this.captureEnabled = enabled;
    if (!enabled) {
      // Immediately halt new recording and finalize any active partition
      return this.finalizeActivePartition();
    }
    return null;
  }

  public setCustomExcludedDomains(domains: string[]): void {
    this.customExcludedDomains = Array.from(
      new Set(domains.map(normalizeDomainPattern).filter(Boolean))
    );
    // If the currently active partition now matches an excluded domain, drop it immediately without syncing
    if (this.activePartition) {
      const check = this.checkExclusion(this.activePartition.url, false);
      if (check.excluded) {
        this.activePartition = null;
      }
    }
  }

  public addExcludedDomain(domain: string): string | null {
    const normalized = normalizeDomainPattern(domain);
    if (!normalized) return null;
    if (!this.customExcludedDomains.includes(normalized)) {
      this.customExcludedDomains.push(normalized);
    }
    // Drop active partition immediately if it belongs to the newly excluded domain
    if (this.activePartition) {
      const check = this.checkExclusion(this.activePartition.url, false);
      if (check.excluded) {
        this.activePartition = null;
      }
    }
    return normalized;
  }

  /**
   * Called when user navigates to a URL or activates a browser tab.
   */
  public onTabVisit(input: VisitInput): {
    recorded: boolean;
    excluded: boolean;
    reason: ExclusionReason;
    finalizedEvent: LocalBrowsingEvent | null;
  } {
    const check = this.checkExclusion(input.url, Boolean(input.isIncognito));

    if (!this.captureEnabled) {
      const finalizedEvent = this.finalizeActivePartition();
      return {
        recorded: false,
        excluded: check.excluded,
        reason: check.reason,
        finalizedEvent,
      };
    }

    if (check.excluded) {
      // Never record or sync excluded/incognito visits; finalize any prior non-excluded partition
      const finalizedEvent = this.finalizeActivePartition();
      return {
        recorded: false,
        excluded: true,
        reason: check.reason,
        finalizedEvent,
      };
    }

    const ts = this.now();

    if (this.activePartition) {
      const sameDomain = this.activePartition.domain === check.domain;
      const gapMs = ts - this.activePartition.endedAtMs;
      const isContinuous = sameDomain && gapMs <= this.maxContinuousGapMs;

      if (isContinuous) {
        // Continue current website + continuous time interval partition
        this.accumulateDwell(ts);
        this.activePartition.url = input.url;
        if (input.title) {
          this.activePartition.title = input.title;
        }
        this.activePartition.endedAtMs = ts;
        this.activePartition.lastFocusStartMs = ts;
        if (input.tabId !== undefined) {
          this.activePartition.tabId = input.tabId;
        }
        return {
          recorded: true,
          excluded: false,
          reason: null,
          finalizedEvent: null,
        };
      }
    }

    // Different domain or exceeded continuity gap: finalize old partition and start new one
    const finalizedEvent = this.finalizeActivePartition(ts);
    this.activePartition = {
      id: this.idGenerator(),
      domain: check.domain,
      url: input.url,
      title: input.title || check.domain,
      startedAtMs: ts,
      endedAtMs: ts,
      dwellMs: 0,
      lastFocusStartMs: ts,
      highlights: [],
      tabId: input.tabId,
    };

    return {
      recorded: true,
      excluded: false,
      reason: null,
      finalizedEvent,
    };
  }

  /**
   * Called when browser window loses or regains focus so dwellMs only tracks active focus time.
   */
  public onWindowFocusChanged(focused: boolean): void {
    if (!this.activePartition) return;
    const ts = this.now();

    if (!focused) {
      this.accumulateDwell(ts);
      this.activePartition.lastFocusStartMs = null;
      this.activePartition.endedAtMs = ts;
    } else if (this.captureEnabled) {
      const gapMs = ts - this.activePartition.endedAtMs;
      if (gapMs > this.maxContinuousGapMs) {
        const { url, title, tabId } = this.activePartition;
        this.finalizeActivePartition(this.activePartition.endedAtMs);
        this.onTabVisit({ url, title, tabId, isIncognito: false });
      } else {
        this.activePartition.lastFocusStartMs = ts;
      }
    }
  }

  /**
   * Records highlighted text and/or sanitized page excerpt on the active partition.
   */
  public recordEngagement(input: EngagementInput): boolean {
    if (!this.captureEnabled) return false;

    const check = this.checkExclusion(input.url, Boolean(input.isIncognito));
    if (check.excluded) return false;

    if (!this.activePartition || this.activePartition.domain !== check.domain) {
      this.onTabVisit({
        url: input.url,
        title: input.title ?? check.domain,
        isIncognito: input.isIncognito,
      });
    }

    if (!this.activePartition) return false;

    const ts = this.now();
    this.accumulateDwell(ts);
    this.activePartition.endedAtMs = ts;

    if (input.title) {
      this.activePartition.title = input.title;
    }

    if (input.highlights && input.highlights.length > 0) {
      for (const rawHighlight of input.highlights) {
        const cleaned = rawHighlight.trim();
        if (cleaned && !this.activePartition.highlights.includes(cleaned)) {
          this.activePartition.highlights.push(cleaned);
        }
      }
    }

    const excerpt = sanitizePageExcerpt(input.pageExcerpt);
    if (excerpt) {
      this.activePartition.pageExcerpt = excerpt;
    }

    return true;
  }

  /**
   * Finalizes the current active partition into the rolling buffer and pending sync queue.
   */
  public finalizeActivePartition(endTimeMs?: number): LocalBrowsingEvent | null {
    if (!this.activePartition) return null;

    const ts = endTimeMs ?? this.now();
    this.accumulateDwell(ts);
    const finalized: LocalBrowsingEvent = {
      id: this.activePartition.id,
      domain: this.activePartition.domain,
      url: this.activePartition.url,
      title: this.activePartition.title,
      startedAt: new Date(this.activePartition.startedAtMs).toISOString(),
      endedAt: new Date(Math.max(this.activePartition.startedAtMs, ts)).toISOString(),
      dwellMs: Math.max(0, Math.round(this.activePartition.dwellMs)),
      highlights: [...this.activePartition.highlights],
      ...(this.activePartition.pageExcerpt
        ? { pageExcerpt: this.activePartition.pageExcerpt }
        : {}),
    };

    this.activePartition = null;
    this.pushToRollingBuffer(finalized);
    this.pendingSyncQueue.push(finalized);
    this.notifyTrailingTrackers(finalized);
    this.onPartitionFinalized?.(finalized);

    return finalized;
  }

  /**
   * Returns a snapshot of the active partition without finalizing it.
   */
  public getActivePartitionSnapshot(): LocalBrowsingEvent | null {
    if (!this.activePartition) return null;
    const ts = this.now();
    const extraDwell =
      this.activePartition.lastFocusStartMs !== null
        ? Math.max(0, ts - this.activePartition.lastFocusStartMs)
        : 0;

    return {
      id: this.activePartition.id,
      domain: this.activePartition.domain,
      url: this.activePartition.url,
      title: this.activePartition.title,
      startedAt: new Date(this.activePartition.startedAtMs).toISOString(),
      endedAt: new Date(Math.max(this.activePartition.startedAtMs, ts)).toISOString(),
      dwellMs: Math.max(0, Math.round(this.activePartition.dwellMs + extraDwell)),
      highlights: [...this.activePartition.highlights],
      ...(this.activePartition.pageExcerpt
        ? { pageExcerpt: this.activePartition.pageExcerpt }
        : {}),
    };
  }

  /**
   * Returns finalized rolling buffer events.
   */
  public getRollingBuffer(): LocalBrowsingEvent[] {
    return [...this.rollingBuffer];
  }

  /**
   * Builds the -5 prior events + anchor event snapshot when saving a bookmark.
   */
  public getBookmarkContextPayload(beforeLimit = 5): {
    anchorEventId: string | null;
    recentEvents: LocalBrowsingEvent[];
  } {
    const activeSnapshot = this.getActivePartitionSnapshot();
    const prior = this.rollingBuffer.slice(-beforeLimit);

    if (activeSnapshot) {
      return {
        anchorEventId: activeSnapshot.id,
        recentEvents: [...prior, activeSnapshot],
      };
    }

    const lastFinalized = this.rollingBuffer[this.rollingBuffer.length - 1] ?? null;
    return {
      anchorEventId: lastFinalized?.id ?? null,
      recentEvents: this.rollingBuffer.slice(-(beforeLimit + 1)),
    };
  }

  /**
   * Registers a newly saved bookmark so the next +5 finalized partitions are linked
   * and flushed as browsing continues.
   */
  public registerTrailingBookmark(
    bookmarkId: string,
    anchorEventId: string | null,
    afterLimit = 5
  ): void {
    this.trailingTrackers.set(bookmarkId, {
      bookmarkId,
      anchorEventId,
      remaining: afterLimit,
      linkedEvents: [],
    });
  }

  public getTrailingEventsForBookmark(bookmarkId: string): LocalBrowsingEvent[] {
    return [...(this.trailingTrackers.get(bookmarkId)?.linkedEvents ?? [])];
  }

  /**
   * Returns and clears queued events ready to sync to POST /api/v1/events/batch.
   */
  public drainPendingSyncQueue(): LocalBrowsingEvent[] {
    if (this.pendingSyncQueue.length === 0) return [];
    const batch = [...this.pendingSyncQueue];
    this.pendingSyncQueue = [];
    return batch;
  }

  public requeuePendingSyncEvents(events: LocalBrowsingEvent[]): void {
    if (events.length === 0) return;
    const existingIds = new Set(this.pendingSyncQueue.map((e) => e.id));
    const toPrepend = events.filter((e) => !existingIds.has(e.id));
    this.pendingSyncQueue = [...toPrepend, ...this.pendingSyncQueue].slice(
      -this.maxRollingBuffer
    );
  }

  public getPendingSyncQueue(): LocalBrowsingEvent[] {
    return [...this.pendingSyncQueue];
  }

  private accumulateDwell(ts: number): void {
    if (!this.activePartition) return;
    if (this.activePartition.lastFocusStartMs !== null) {
      const delta = Math.max(0, ts - this.activePartition.lastFocusStartMs);
      this.activePartition.dwellMs += delta;
      this.activePartition.lastFocusStartMs = ts;
    }
  }

  private pushToRollingBuffer(event: LocalBrowsingEvent): void {
    const idx = this.rollingBuffer.findIndex((e) => e.id === event.id);
    if (idx >= 0) {
      this.rollingBuffer[idx] = event;
    } else {
      this.rollingBuffer.push(event);
    }
    if (this.rollingBuffer.length > this.maxRollingBuffer) {
      this.rollingBuffer = this.rollingBuffer.slice(-this.maxRollingBuffer);
    }
  }

  private notifyTrailingTrackers(event: LocalBrowsingEvent): void {
    for (const [bookmarkId, tracker] of this.trailingTrackers.entries()) {
      if (event.id === tracker.anchorEventId) continue;
      if (tracker.remaining > 0) {
        tracker.linkedEvents.push(event);
        tracker.remaining -= 1;
        this.onTrailingEventLinked?.(bookmarkId, event);
      }
    }
  }
}
