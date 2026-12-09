import { HttpQueinbApiClient, checkUrlExclusion } from '@queinb/contracts';
import { PartitionedCaptureEngine } from '../capture/partitioner';
import type {
  ActiveTabSnapshot,
  CaptureStateSnapshot,
  ExtensionRuntimeMessage,
  SaveBookmarkBackgroundResult,
} from '../shared/messages';
import {
  loadPendingHighlight,
  loadPendingSyncEvents,
  loadRecentEvents,
  loadSettings,
  savePendingHighlight,
  savePendingSyncEvents,
  saveRecentEvents,
  saveSettings,
  type ExtensionSettings,
} from '../shared/storage';

const MENU_BOOKMARK_PAGE = 'queinb-bookmark-page';
const MENU_SAVE_HIGHLIGHT = 'queinb-save-highlight';

let settings: ExtensionSettings = {
  captureEnabled: true,
  customExcludedDomains: [],
  apiBaseUrl: 'http://localhost:3000',
  authToken: null,
  ftueDismissed: false,
};

let hydrated = false;

const engine = new PartitionedCaptureEngine({
  onPartitionFinalized: () => {
    void persistEngineState();
    void flushPendingEvents();
  },
  onTrailingEventLinked: () => {
    void flushPendingEvents();
  },
});

function createApiClient(): HttpQueinbApiClient {
  return new HttpQueinbApiClient({
    baseUrl: settings.apiBaseUrl,
    getAuthToken: () => settings.authToken,
  });
}

async function ensureHydrated(): Promise<void> {
  if (hydrated) return;
  const [loadedSettings, recentEvents, pendingSync] = await Promise.all([
    loadSettings(),
    loadRecentEvents(),
    loadPendingSyncEvents(),
  ]);
  settings = loadedSettings;
  engine.hydrate({
    captureEnabled: settings.captureEnabled,
    customExcludedDomains: settings.customExcludedDomains,
    rollingBuffer: recentEvents,
    pendingSyncQueue: pendingSync,
  });
  hydrated = true;
}

async function persistEngineState(): Promise<void> {
  await Promise.all([
    saveRecentEvents(engine.getRollingBuffer()),
    savePendingSyncEvents(engine.getPendingSyncQueue()),
  ]);
}

async function flushPendingEvents(): Promise<void> {
  if (!settings.captureEnabled) return;
  const batch = engine.drainPendingSyncQueue();
  if (batch.length === 0) return;

  try {
    const client = createApiClient();
    await client.persistEventsBatch(batch);
    await persistEngineState();
  } catch {
    // Requeue events on transient/offline error so they sync later
    engine.requeuePendingSyncEvents(batch);
    await persistEngineState();
  }
}

async function updateBadgeForTab(tab?: chrome.tabs.Tab): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.action) return;

  if (!settings.captureEnabled) {
    await chrome.action.setBadgeText({ text: 'OFF' });
    await chrome.action.setBadgeBackgroundColor({ color: '#5B616E' });
    return;
  }

  const url = tab?.url ?? '';
  const isIncognito = Boolean(tab?.incognito);
  const check = checkUrlExclusion(url, {
    isIncognito,
    customExcludedDomains: settings.customExcludedDomains,
  });

  if (check.excluded) {
    await chrome.action.setBadgeText({ text: 'EXC' });
    await chrome.action.setBadgeBackgroundColor({ color: '#1B6EF3' });
  } else {
    await chrome.action.setBadgeText({ text: '●' });
    await chrome.action.setBadgeBackgroundColor({ color: '#16A36E' });
  }
}

async function getActiveTabSnapshot(): Promise<ActiveTabSnapshot> {
  const fallback: ActiveTabSnapshot = {
    url: '',
    title: '',
    isIncognito: false,
    excluded: true,
    exclusionReason: 'non_http',
    domain: '',
  };

  if (typeof chrome === 'undefined' || !chrome.tabs) return fallback;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url) return fallback;

  const isIncognito = Boolean(tab.incognito);
  const check = checkUrlExclusion(tab.url, {
    isIncognito,
    customExcludedDomains: settings.customExcludedDomains,
  });

  let selectedText: string | undefined;
  if (!check.excluded && tab.id !== undefined) {
    try {
      const response = (await chrome.tabs.sendMessage(tab.id, {
        type: 'GET_PAGE_CONTEXT',
      })) as { selectedText?: string } | undefined;
      if (response?.selectedText?.trim()) {
        selectedText = response.selectedText.trim();
      }
    } catch {
      // Content script may not be injected on this tab
    }
  }

  return {
    tabId: tab.id,
    url: tab.url,
    title: tab.title ?? check.domain ?? 'Untitled Page',
    isIncognito,
    excluded: check.excluded,
    exclusionReason: check.reason,
    domain: check.domain,
    selectedText,
  };
}

function registerContextMenus(): void {
  if (typeof chrome === 'undefined' || !chrome.contextMenus) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_BOOKMARK_PAGE,
      title: 'Bookmark with Queinb',
      contexts: ['page', 'link'],
    });
    chrome.contextMenus.create({
      id: MENU_SAVE_HIGHLIGHT,
      title: 'Save Highlight to Queinb',
      contexts: ['selection'],
    });
  });
}

if (typeof chrome !== 'undefined' && chrome.runtime) {
  chrome.runtime.onInstalled.addListener(() => {
    registerContextMenus();
    void ensureHydrated().then(async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await updateBadgeForTab(tab);
    });
  });

  chrome.runtime.onStartup?.addListener(() => {
    void ensureHydrated();
  });

  chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
    await ensureHydrated();
    const url = info.pageUrl || tab?.url || '';
    const title = tab?.title || url;

    if (info.menuItemId === MENU_SAVE_HIGHLIGHT && info.selectionText) {
      const quote = info.selectionText.trim();
      await savePendingHighlight({
        text: quote,
        url,
        title,
        timestamp: Date.now(),
      });
      if (!tab?.incognito && url) {
        engine.recordEngagement({
          url,
          title,
          isIncognito: Boolean(tab?.incognito),
          highlights: [quote],
        });
        await persistEngineState();
      }
    }

    try {
      await chrome.action.openPopup();
    } catch {
      // openPopup may fail if triggered outside user gesture context in some Chrome builds
    }
  });

  chrome.tabs?.onActivated.addListener(async (activeInfo) => {
    await ensureHydrated();
    try {
      const tab = await chrome.tabs.get(activeInfo.tabId);
      if (tab.url) {
        engine.onTabVisit({
          url: tab.url,
          title: tab.title ?? '',
          isIncognito: Boolean(tab.incognito),
          tabId: tab.id,
        });
        await persistEngineState();
      }
      await updateBadgeForTab(tab);
    } catch {
      // Tab may have closed before get() resolved
    }
  });

  chrome.tabs?.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (!tab.active) return;
    if (changeInfo.status !== 'complete' && !changeInfo.url) return;
    await ensureHydrated();
    if (tab.url) {
      engine.onTabVisit({
        url: tab.url,
        title: tab.title ?? '',
        isIncognito: Boolean(tab.incognito),
        tabId,
      });
      await persistEngineState();
    }
    await updateBadgeForTab(tab);
  });

  chrome.windows?.onFocusChanged.addListener(async (windowId) => {
    await ensureHydrated();
    const focused = windowId !== chrome.windows.WINDOW_ID_NONE;
    engine.onWindowFocusChanged(focused);
    await persistEngineState();
  });

  chrome.runtime.onMessage.addListener(
    (message: ExtensionRuntimeMessage, sender, sendResponse) => {
      void (async () => {
        await ensureHydrated();

        switch (message.type) {
          case 'CAPTURE_PAGE_SIGNALS': {
            const isIncognito = Boolean(sender.tab?.incognito);
            const recorded = engine.recordEngagement({
              url: message.payload.url,
              title: message.payload.title,
              isIncognito,
              highlights: message.payload.highlights,
              pageExcerpt: message.payload.pageExcerpt,
            });
            if (recorded) {
              await persistEngineState();
            }
            sendResponse({ ok: recorded });
            return;
          }

          case 'GET_CAPTURE_STATE': {
            const [activeTab, pendingHighlight] = await Promise.all([
              getActiveTabSnapshot(),
              loadPendingHighlight(),
            ]);
            const snapshot: CaptureStateSnapshot = {
              settings,
              activeTab,
              recentEventsCount: engine.getRollingBuffer().length,
              pendingHighlight,
            };
            sendResponse(snapshot);
            return;
          }

          case 'SET_CAPTURE_ENABLED': {
            engine.setCaptureEnabled(message.payload.enabled);
            settings = await saveSettings({ captureEnabled: message.payload.enabled });
            await persistEngineState();
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            await updateBadgeForTab(tab);

            // Best-effort sync of capture setting to backend
            try {
              const client = createApiClient();
              await client.updateExclusionSettings({
                captureEnabled: message.payload.enabled,
              });
            } catch {
              // Offline-safe
            }
            sendResponse({ ok: true, settings });
            return;
          }

          case 'EXCLUDE_DOMAIN': {
            const added = engine.addExcludedDomain(message.payload.domain);
            const updatedDomains = engine.getCustomExcludedDomains();
            settings = await saveSettings({ customExcludedDomains: updatedDomains });
            await persistEngineState();
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            await updateBadgeForTab(tab);

            try {
              const client = createApiClient();
              await client.updateExclusionSettings({
                customExcludedDomains: updatedDomains,
              });
            } catch {
              // Offline-safe
            }
            sendResponse({ ok: Boolean(added), domain: added, settings });
            return;
          }

          case 'DISMISS_FTUE': {
            settings = await saveSettings({ ftueDismissed: true });
            sendResponse({ ok: true, settings });
            return;
          }

          case 'UPDATE_LAST_SELECTION': {
            settings = await saveSettings({
              lastThemeId: message.payload.themeId,
              lastProjectId: message.payload.projectId,
            });
            sendResponse({ ok: true });
            return;
          }

          case 'CLEAR_PENDING_HIGHLIGHT': {
            await savePendingHighlight(null);
            sendResponse({ ok: true });
            return;
          }

          case 'GET_RECENT_EVENTS': {
            const { anchorEventId, recentEvents } = engine.getBookmarkContextPayload(5);
            sendResponse({ anchorEventId, recentEvents });
            return;
          }

          case 'SAVE_BOOKMARK_BACKGROUND': {
            const { anchorEventId, recentEvents } = engine.getBookmarkContextPayload(5);
            const attachedBeforeCount = Math.max(
              0,
              recentEvents.length - (anchorEventId ? 1 : 0)
            );

            try {
              const client = createApiClient();
              const res = await client.createBookmark({
                ...message.payload,
                anchorEventId,
                recentEvents,
              });

              // Register for +5 trailing browsing events as user continues researching
              engine.registerTrailingBookmark(res.bookmark.id, anchorEventId, 5);
              await savePendingHighlight(null);
              await saveSettings({
                lastThemeId: message.payload.themeId,
                lastProjectId: message.payload.projectId,
              });

              const response: SaveBookmarkBackgroundResult = {
                ok: true,
                queued: false,
                result: res,
                attachedBeforeCount,
                anchorEventId,
                recentEventsSnapshot: recentEvents,
              };
              sendResponse(response);
            } catch (err) {
              const response: SaveBookmarkBackgroundResult = {
                ok: false,
                queued: false,
                error: err instanceof Error ? err.message : 'Failed to save bookmark',
                attachedBeforeCount,
                anchorEventId,
              };
              sendResponse(response);
            }
            return;
          }

          default:
            sendResponse({ ok: false });
        }
      })();
      return true; // keep message channel open for async response
    }
  );
}

export { engine };
