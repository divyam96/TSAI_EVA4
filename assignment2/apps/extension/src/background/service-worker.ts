import type { BrowsingEvent, PrivacySettings } from "@queinb/contracts";
import { pruneAttentionSections, type RawDomSection } from "../capture/attention-pruner";
import { evaluateGuardBees } from "../capture/guard-bees";
import { BrowsingPartitioner } from "../capture/partitioner";

export const EVENTS_BATCH_ENDPOINT = "http://localhost:3002/api/v1/events/batch";
export const PRIVACY_SYNC_ENDPOINT = "http://localhost:3002/api/v1/settings/privacy";

export const STORAGE_KEYS = {
  PRIVACY: "queinb.privacySettings",
  PENDING_EVENTS: "queinb.pendingEvents",
  RECENT_EVENTS: "queinb.recentEvents",
  ACTIVE_USER_ID: "queinb.activeUserId",
} as const;

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  captureEnabled: true,
  aiEnabled: true,
  builtInExclusions: ["incognito", "banking", "personal_email"],
  customExcludedDomains: [],
  dailyAiUsed: 0,
  dailyAiLimit: 100,
};

const MAX_RECENT_EVENTS = 60;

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

export class BackgroundCaptureCoordinator {
  private settings: PrivacySettings = { ...DEFAULT_PRIVACY_SETTINGS };
  private userId = "user-tenzin";
  private partitioner: BrowsingPartitioner;
  private syncing = false;

  constructor() {
    this.partitioner = new BrowsingPartitioner({
      userId: this.userId,
      settings: this.settings,
    });
  }

  async initialize(): Promise<void> {
    const storedPrivacy = await readStorage<PrivacySettings | null>(STORAGE_KEYS.PRIVACY, null);
    const storedUserId = await readStorage<string>(STORAGE_KEYS.ACTIVE_USER_ID, "user-tenzin");
    this.userId = storedUserId || "user-tenzin";

    if (storedPrivacy) {
      this.settings = { ...DEFAULT_PRIVACY_SETTINGS, ...storedPrivacy };
    } else {
      this.settings = { ...DEFAULT_PRIVACY_SETTINGS };
      await writeStorage({ [STORAGE_KEYS.PRIVACY]: this.settings });
    }

    this.partitioner.setUserId(this.userId);
    this.partitioner.updateSettings(this.settings);
  }

  getSettings(): PrivacySettings {
    return { ...this.settings };
  }

  async updatePrivacy(
    patch: Partial<Pick<PrivacySettings, "captureEnabled" | "aiEnabled" | "customExcludedDomains">>
  ): Promise<PrivacySettings> {
    this.settings = {
      ...this.settings,
      ...(patch.captureEnabled !== undefined ? { captureEnabled: patch.captureEnabled } : {}),
      ...(patch.aiEnabled !== undefined ? { aiEnabled: patch.aiEnabled } : {}),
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

    const flushed = this.partitioner.updateSettings(this.settings);
    await writeStorage({ [STORAGE_KEYS.PRIVACY]: this.settings });

    if (flushed) {
      await this.persistFlushedEvent(flushed);
    }

    // Best-effort sync of privacy toggles with local dashboard backend
    fetch(PRIVACY_SYNC_ENDPOINT, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-queinb-user-id": this.userId,
      },
      body: JSON.stringify({
        captureEnabled: this.settings.captureEnabled,
        aiEnabled: this.settings.aiEnabled,
        customExcludedDomains: this.settings.customExcludedDomains,
      }),
    }).catch(() => undefined);

    return this.getSettings();
  }

  async handleTabVisit(tab: {
    url?: string;
    title?: string;
    incognito?: boolean;
  }): Promise<BrowsingEvent | null> {
    const url = tab.url ?? "";
    const guard = evaluateGuardBees({
      url,
      incognito: Boolean(tab.incognito),
      settings: this.settings,
    });

    this.updateActionBadge(guard.allowed, guard.reason);

    const flushed = this.partitioner.visitPage({
      url,
      title: tab.title || guard.domain,
      incognito: Boolean(tab.incognito),
      timestampMs: Date.now(),
    });

    if (flushed) {
      await this.persistFlushedEvent(flushed);
      void this.syncPendingEventsToBackend();
    }

    return flushed;
  }

  handleOutboundClick(payload: {
    fromUrl: string;
    toUrl: string;
    timestampMs?: number;
  }): void {
    const fromCheck = evaluateGuardBees({ url: payload.fromUrl, settings: this.settings });
    if (!fromCheck.allowed) return;

    this.partitioner.recordOutboundClick({
      fromUrl: payload.fromUrl,
      toUrl: payload.toUrl,
      timestampMs: payload.timestampMs ?? Date.now(),
    });
  }

  handleHighlight(payload: { url: string; text: string; timestampMs?: number }): void {
    const check = evaluateGuardBees({ url: payload.url, settings: this.settings });
    if (!check.allowed) return;

    this.partitioner.enrichActivePartition({
      url: payload.url,
      highlights: [payload.text],
      timestampMs: payload.timestampMs ?? Date.now(),
    });
  }

  async handleSectionAttention(payload: {
    url: string;
    sections: RawDomSection[];
    timestampMs?: number;
  }): Promise<void> {
    const check = evaluateGuardBees({ url: payload.url, settings: this.settings });
    if (!check.allowed) return;

    const pruned = await pruneAttentionSections(payload.sections);
    this.partitioner.enrichActivePartition({
      url: payload.url,
      highlights: pruned.highlights,
      prunedExcerpt: pruned.prunedExcerpt,
      readingDepth: pruned.readingDepth,
      sectionSummary: pruned.sectionSummary,
      timestampMs: payload.timestampMs ?? Date.now(),
    });
  }

  async flushAndSync(): Promise<{ syncedCount: number; pendingCount: number }> {
    const flushed = this.partitioner.flushActive(Date.now());
    if (flushed) {
      await this.persistFlushedEvent(flushed);
    }
    return this.syncPendingEventsToBackend();
  }

  private async persistFlushedEvent(event: BrowsingEvent): Promise<void> {
    const pending = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.PENDING_EVENTS, []);
    const recent = await readStorage<BrowsingEvent[]>(STORAGE_KEYS.RECENT_EVENTS, []);

    const nextPending = [...pending, event];
    const nextRecent = [...recent, event].slice(-MAX_RECENT_EVENTS);

    await writeStorage({
      [STORAGE_KEYS.PENDING_EVENTS]: nextPending,
      [STORAGE_KEYS.RECENT_EVENTS]: nextRecent,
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
      // Backend offline — keep events safely queued in chrome.storage.local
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
      } else if (reason === "paused") {
        chrome.action.setBadgeText({ text: "OFF" });
        chrome.action.setBadgeBackgroundColor?.({ color: "#91887B" });
      } else {
        chrome.action.setBadgeText({ text: "EXCL" });
        chrome.action.setBadgeBackgroundColor?.({ color: "#9E5A00" });
      }
    } catch {
      // Safe no-op in non-extension environments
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
      void coordinator
        .handleSectionAttention(
          message as { url: string; sections: RawDomSection[]; timestampMs?: number }
        )
        .then(() => sendResponse({ ok: true }));
      return true;
    }

    if (type === "QUEINB_SET_PRIVACY") {
      const payload = message as {
        captureEnabled?: boolean;
        aiEnabled?: boolean;
        customExcludedDomains?: string[];
      };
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
      const guard = evaluateGuardBees({ url, incognito, settings });
      sendResponse({ ok: true, settings, guard });
      return false;
    }

    return false;
  });

  return coordinator;
}

registerServiceWorkerListeners();
