import type { BrowsingEvent, PrivacySettings } from "@queinb/contracts";
import {
  curateForagingNoise,
  prunePageAttentionAdaptive,
  type RawDomSectionObservation,
} from "../capture/attention-pruner";
import { evaluateGuardBees, type SensitiveDomSignals } from "../capture/guard-bees";
import {
  distillLocalWisdom,
  pruneExpiredUnbookmarkedEvents,
  type SyncedHoneyDigest,
} from "../capture/local-wisdom";
import { segmentEventsByIntentCluster, traceDiscoveryJourney } from "../capture/partitioner";

export const DASHBOARD_ORIGIN = "http://localhost:3003";
export const EVENTS_BATCH_ENDPOINT = `${DASHBOARD_ORIGIN}/api/v1/events/batch`;
export const PRIVACY_SYNC_ENDPOINT = `${DASHBOARD_ORIGIN}/api/v1/settings/privacy`;

export const STORAGE_KEYS = {
  PRIVACY: "queinb.v3.privacySettings",
  PENDING_EVENTS: "queinb.v3.pendingEvents",
  RECENT_EVENTS: "queinb.v3.recentEvents",
  ACTIVE_USER_ID: "queinb.v3.activeUserId",
  HONEY_DIGEST: "queinb.v3.honeyDigest",
} as const;

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  captureEnabled: true,
  aiEnabled: true,
  intentGuardBeesEnabled: true,
  localWisdomRetentionDays: 30,
  builtInExclusions: ["incognito", "banking", "personal_email"],
  customExcludedDomains: [],
  dailyAiUsed: 0,
  dailyAiLimit: 100,
  captureCoach: {
    shieldedSensitivePages: 0,
    bouncesMerged: 0,
    adaptations: [],
  },
};

const MAX_RECENT_EVENTS = 80;

async function readStorage<T>(key: string, fallback: T): Promise<T> {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return fallback;
  }
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (result) => {
      resolve((result?.[key] as T | undefined) ?? fallback);
    });
  });
}

async function writeStorage(items: Record<string, unknown>): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.storage?.local) {
    return;
  }
  return new Promise((resolve) => {
    chrome.storage.local.set(items, () => resolve());
  });
}

function safeDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "web.resource";
  }
}

interface ActiveVisitDraft {
  id: string;
  url: string;
  domain: string;
  title: string;
  startedAtMs: number;
  highlights: string[];
  prunedExcerpt: string;
  readingDepth: "skimmed" | "moderate" | "deep";
  sectionSummary?: BrowsingEvent["sectionSummary"];
  clickSourceEventId: string | null;
  discoveryOrigin: BrowsingEvent["discoveryOrigin"];
  searchQuery: string | null;
}

export class BackgroundCaptureCoordinator {
  private settings: PrivacySettings = { ...DEFAULT_PRIVACY_SETTINGS };
  private userId = "user-aarav";
  private honeyDigest: SyncedHoneyDigest | null = null;
  private activeVisit: ActiveVisitDraft | null = null;
  private pendingOutboundClicks = new Map<string, { fromEventId: string; fromUrl: string }>();
  private allowOnceUrls = new Set<string>();
  private syncing = false;

  async initialize(): Promise<void> {
    const storedPrivacy = await readStorage<PrivacySettings | null>(STORAGE_KEYS.PRIVACY, null);
    const storedUserId = await readStorage<string>(STORAGE_KEYS.ACTIVE_USER_ID, "user-aarav");
    const storedHoney = await readStorage<SyncedHoneyDigest | null>(STORAGE_KEYS.HONEY_DIGEST, null);

    this.userId = storedUserId || "user-aarav";
    this.honeyDigest = storedHoney;

    if (storedPrivacy) {
      this.settings = { ...DEFAULT_PRIVACY_SETTINGS, ...storedPrivacy };
    } else {
      this.settings = { ...DEFAULT_PRIVACY_SETTINGS };
      await writeStorage({ [STORAGE_KEYS.PRIVACY]: this.settings });
    }
  }

  getSettings(): PrivacySettings {
    return { ...this.settings };
  }

  getActiveUserId(): string {
    return this.userId;
  }

  async syncSessionFromDashboard(payload: {
    userId?: string;
    privacy?: Partial<PrivacySettings>;
    honeyDigest?: SyncedHoneyDigest | null;
  }): Promise<void> {
    if (payload.userId && payload.userId.trim()) {
      this.userId = payload.userId.trim();
      await writeStorage({ [STORAGE_KEYS.ACTIVE_USER_ID]: this.userId });
    }
    if (payload.privacy) {
      this.settings = { ...this.settings, ...payload.privacy };
      await writeStorage({ [STORAGE_KEYS.PRIVACY]: this.settings });
    }
    if (payload.honeyDigest !== undefined) {
      this.honeyDigest = payload.honeyDigest;
      await writeStorage({ [STORAGE_KEYS.HONEY_DIGEST]: this.honeyDigest });
    }
  }

  allowOnceForUrl(url: string): void {
    this.allowOnceUrls.add(url);
  }

  async updatePrivacy(
    patch: Partial<
      Pick<
        PrivacySettings,
        | "captureEnabled"
        | "aiEnabled"
        | "intentGuardBeesEnabled"
        | "localWisdomRetentionDays"
        | "customExcludedDomains"
      >
    >
  ): Promise<PrivacySettings> {
    this.settings = {
      ...this.settings,
      ...(patch.captureEnabled !== undefined ? { captureEnabled: patch.captureEnabled } : {}),
      ...(patch.aiEnabled !== undefined ? { aiEnabled: patch.aiEnabled } : {}),
      ...(patch.intentGuardBeesEnabled !== undefined
        ? { intentGuardBeesEnabled: patch.intentGuardBeesEnabled }
        : {}),
      ...(patch.localWisdomRetentionDays !== undefined
        ? { localWisdomRetentionDays: patch.localWisdomRetentionDays }
        : {}),
      ...(patch.customExcludedDomains !== undefined
        ? {
            customExcludedDomains: Array.from(
              new Set(
                patch.customExcludedDomains
                  .map((d) => d.trim().toLowerCase())
                  .filter((d) => d.length > 0)
              )
            ),
          }
        : {}),
    };

    await writeStorage({ [STORAGE_KEYS.PRIVACY]: this.settings });

    if (!this.settings.captureEnabled && this.activeVisit) {
      const flushed = await this.finalizeActiveVisit(Date.now());
      if (flushed) await this.persistFlushedEvent(flushed);
    }

    fetch(PRIVACY_SYNC_ENDPOINT, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-queinb-user-id": this.userId,
      },
      body: JSON.stringify({
        captureEnabled: this.settings.captureEnabled,
        aiEnabled: this.settings.aiEnabled,
        intentGuardBeesEnabled: this.settings.intentGuardBeesEnabled,
        localWisdomRetentionDays: this.settings.localWisdomRetentionDays,
        customExcludedDomains: this.settings.customExcludedDomains,
      }),
    }).catch(() => undefined);

    return this.getSettings();
  }

  async handleTabVisit(tab: {
    url?: string;
    title?: string;
    incognito?: boolean;
    domSignals?: SensitiveDomSignals;
  }): Promise<BrowsingEvent | null> {
    const url = tab.url ?? "";
    const guard = evaluateGuardBees({
      url,
      isIncognito: Boolean(tab.incognito),
      privacy: this.settings,
      domSignals: tab.domSignals ?? { title: tab.title ?? "" },
      allowOnceOverride: this.allowOnceUrls.has(url),
    });

    this.updateActionBadge(guard.allowed, guard.reason);

    const now = Date.now();
    let flushed: BrowsingEvent | null = null;
    if (this.activeVisit && this.activeVisit.url !== url) {
      flushed = await this.finalizeActiveVisit(now);
      if (flushed) {
        await this.persistFlushedEvent(flushed);
        void this.syncPendingEventsToBackend();
      }
    }

    if (!guard.allowed) {
      this.activeVisit = null;
      return flushed;
    }

    if (this.activeVisit && this.activeVisit.url === url) {
      if (tab.title) this.activeVisit.title = tab.title;
      return flushed;
    }

    const clickLink = this.pendingOutboundClicks.get(url);
    if (clickLink) this.pendingOutboundClicks.delete(url);

    const journey = traceDiscoveryJourney({
      url,
      title: tab.title || safeDomain(url),
      openerEventId: clickLink?.fromEventId ?? null,
      referrerUrl: clickLink?.fromUrl ?? null,
    });

    this.activeVisit = {
      id: `evt-ext-${now}-${Math.random().toString(36).slice(2, 6)}`,
      url,
      domain: safeDomain(url),
      title: tab.title || safeDomain(url),
      startedAtMs: now,
      highlights: [],
      prunedExcerpt: "",
      readingDepth: "moderate",
      clickSourceEventId: journey.clickSourceEventId,
      discoveryOrigin: journey.discoveryOrigin,
      searchQuery: journey.searchQuery,
    };

    return flushed;
  }

  handleOutboundClick(payload: { fromUrl: string; toUrl: string; timestampMs?: number }): void {
    const fromCheck = evaluateGuardBees({
      url: payload.fromUrl,
      isIncognito: false,
      privacy: this.settings,
      allowOnceOverride: this.allowOnceUrls.has(payload.fromUrl),
    });
    if (!fromCheck.allowed) return;

    const fromEventId = this.activeVisit?.id ?? `evt-click-${payload.timestampMs ?? Date.now()}`;
    this.pendingOutboundClicks.set(payload.toUrl, {
      fromEventId,
      fromUrl: payload.fromUrl,
    });
  }

  handleHighlight(payload: { url: string; text: string; timestampMs?: number }): void {
    if (!this.activeVisit || this.activeVisit.url !== payload.url) return;
    if (!this.activeVisit.highlights.includes(payload.text)) {
      this.activeVisit.highlights.push(payload.text);
      this.activeVisit.readingDepth = "deep";
    }
  }

  handleSectionAttention(payload: {
    url: string;
    sections: RawDomSectionObservation[];
  }): void {
    if (!this.activeVisit || this.activeVisit.url !== payload.url) return;
    const pruned = prunePageAttentionAdaptive(payload.sections);
    this.activeVisit.prunedExcerpt = pruned.prunedExcerpt;
    this.activeVisit.readingDepth = pruned.readingDepth;
    this.activeVisit.sectionSummary = pruned.sectionSummary;
  }

  async flushAndSync(): Promise<{ syncedCount: number; pendingCount: number }> {
    const flushed = await this.finalizeActiveVisit(Date.now());
    if (flushed) {
      await this.persistFlushedEvent(flushed);
    }
    return this.syncPendingEventsToBackend();
  }

  private async finalizeActiveVisit(endedAtMs: number): Promise<BrowsingEvent | null> {
    const draft = this.activeVisit;
    this.activeVisit = null;
    if (!draft) return null;

    const dwellMs = Math.max(0, endedAtMs - draft.startedAtMs);
    if (dwellMs < 2000 && draft.highlights.length === 0) {
      // Noise Curator: drop accidental <2s bounces
      return null;
    }

    const recent = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.RECENT_EVENTS, []);
    const recentTrailTitles = recent.slice(-4).map((e) => e.title);
    const recentTrailThemes = recent
      .slice(-6)
      .map((e) => e.localWisdom?.emergentThemeHint)
      .filter((x): x is string => Boolean(x));

    const localWisdom = distillLocalWisdom({
      honey: this.honeyDigest,
      recentTrailTitles,
      recentTrailThemes,
      currentPage: {
        title: draft.title,
        domain: draft.domain,
        prunedExcerpt: draft.prunedExcerpt,
        highlights: draft.highlights,
        readingDepth: draft.readingDepth,
      },
    });

    const evt: BrowsingEvent = {
      id: draft.id,
      userId: this.userId,
      domain: draft.domain,
      url: draft.url,
      title: draft.title,
      startedAt: new Date(draft.startedAtMs).toISOString(),
      endedAt: new Date(endedAtMs).toISOString(),
      dwellMs,
      highlights: draft.highlights,
      prunedExcerpt: draft.prunedExcerpt,
      readingDepth: draft.readingDepth,
      sectionSummary: draft.sectionSummary,
      clickSourceEventId: draft.clickSourceEventId,
      discoveryOrigin: draft.discoveryOrigin,
      searchQuery: draft.searchQuery,
      localWisdom,
      aiTrailSummary: localWisdom.takeaway,
    };

    return evt;
  }

  private async persistFlushedEvent(event: BrowsingEvent): Promise<void> {
    const pending = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.PENDING_EVENTS, []);
    const recent = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.RECENT_EVENTS, []);

    const { retained } = pruneExpiredUnbookmarkedEvents({
      events: [...recent, event],
      bookmarkedAnchorEventIds: [],
      retentionDays: this.settings.localWisdomRetentionDays,
    });
    const { curated } = curateForagingNoise([...pending, event]);
    const segmented = segmentEventsByIntentCluster(curated);

    await writeStorage({
      [STORAGE_KEYS.PENDING_EVENTS]: segmented,
      [STORAGE_KEYS.RECENT_EVENTS]: retained.slice(-MAX_RECENT_EVENTS),
    });
  }

  async syncPendingEventsToBackend(): Promise<{ syncedCount: number; pendingCount: number }> {
    const pending = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.PENDING_EVENTS, []);
    if (this.syncing || pending.length === 0 || !this.settings.captureEnabled) {
      return { syncedCount: 0, pendingCount: pending.length };
    }

    this.syncing = true;
    try {
      const response = await fetch(EVENTS_BATCH_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-queinb-user-id": this.userId,
        },
        body: JSON.stringify({ events: pending }),
      });

      if (!response.ok) {
        return { syncedCount: 0, pendingCount: pending.length };
      }

      const body = (await response.json().catch(() => null)) as { acceptedIds?: string[] } | null;
      const acceptedSet = new Set(body?.acceptedIds ?? pending.map((e) => e.id));
      const remaining = pending.filter((evt) => !acceptedSet.has(evt.id));

      await writeStorage({ [STORAGE_KEYS.PENDING_EVENTS]: remaining });
      return {
        syncedCount: pending.length - remaining.length,
        pendingCount: remaining.length,
      };
    } catch {
      return { syncedCount: 0, pendingCount: pending.length };
    } finally {
      this.syncing = false;
    }
  }

  private updateActionBadge(allowed: boolean, reason?: string): void {
    try {
      if (typeof chrome === "undefined" || !chrome.action?.setBadgeText) return;
      if (allowed) {
        chrome.action.setBadgeText({ text: "●" });
        chrome.action.setBadgeBackgroundColor?.({ color: "#0E6F5C" });
      } else if (reason === "capture_paused") {
        chrome.action.setBadgeText({ text: "OFF" });
        chrome.action.setBadgeBackgroundColor?.({ color: "#91887B" });
      } else {
        chrome.action.setBadgeText({ text: "EXCL" });
        chrome.action.setBadgeBackgroundColor?.({ color: "#9E5A00" });
      }
    } catch {
      // Safe no-op outside Chrome runtime
    }
  }
}

export function registerServiceWorkerListeners(
  coordinator = new BackgroundCaptureCoordinator()
): BackgroundCaptureCoordinator {
  if (typeof chrome === "undefined" || !chrome.runtime?.onMessage) {
    return coordinator;
  }

  void coordinator.initialize();

  chrome.runtime.onInstalled?.addListener(() => {
    void coordinator.initialize();
  });

  chrome.tabs?.onActivated?.addListener((activeInfo) => {
    chrome.tabs.get(activeInfo.tabId, (tab) => {
      if (chrome.runtime.lastError || !tab) return;
      void coordinator.handleTabVisit(tab);
    });
  });

  chrome.tabs?.onUpdated?.addListener((_tabId, changeInfo, tab) => {
    if (changeInfo.status === "complete" && tab.active) {
      void coordinator.handleTabVisit(tab);
    }
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const type = (message as { type?: string } | null)?.type;
    if (!type) return false;

    if (type === "QUEINB_OUTBOUND_CLICK") {
      coordinator.handleOutboundClick(
        message as { fromUrl: string; toUrl: string; timestampMs?: number }
      );
      sendResponse({ ok: true });
      return false;
    }

    if (type === "QUEINB_HIGHLIGHT") {
      coordinator.handleHighlight(
        message as { url: string; text: string; timestampMs?: number }
      );
      sendResponse({ ok: true });
      return false;
    }

    if (type === "QUEINB_SECTION_ATTENTION") {
      coordinator.handleSectionAttention(
        message as { url: string; sections: RawDomSectionObservation[] }
      );
      sendResponse({ ok: true });
      return false;
    }

    if (type === "QUEINB_SYNC_SESSION") {
      void coordinator
        .syncSessionFromDashboard(
          message as {
            userId?: string;
            privacy?: Partial<PrivacySettings>;
            honeyDigest?: SyncedHoneyDigest | null;
          }
        )
        .then(() => sendResponse({ ok: true }));
      return true;
    }

    if (type === "QUEINB_ALLOW_ONCE") {
      const url = (message as { url?: string }).url;
      if (url) coordinator.allowOnceForUrl(url);
      sendResponse({ ok: true });
      return false;
    }

    if (type === "QUEINB_SET_PRIVACY") {
      const payload = message as Partial<PrivacySettings>;
      void coordinator.updatePrivacy(payload).then((settings) => {
        sendResponse({ ok: true, settings });
      });
      return true;
    }

    if (type === "QUEINB_FLUSH_SYNC") {
      void coordinator.flushAndSync().then((result) => {
        sendResponse({ ok: true, ...result });
      });
      return true;
    }

    if (type === "QUEINB_GET_STATUS") {
      const url = (message as { url?: string }).url ?? "";
      const incognito = Boolean((message as { incognito?: boolean }).incognito);
      const settings = coordinator.getSettings();
      const guard = evaluateGuardBees({ url, isIncognito: incognito, privacy: settings });
      sendResponse({ ok: true, settings, guard, userId: coordinator.getActiveUserId() });
      return false;
    }

    return false;
  });

  return coordinator;
}

registerServiceWorkerListeners();
