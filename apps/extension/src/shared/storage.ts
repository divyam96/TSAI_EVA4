import type { BrowsingEvent } from '@queinb/contracts';

export type LocalBrowsingEvent = Omit<BrowsingEvent, 'userId'>;

export interface ExtensionSettings {
  captureEnabled: boolean;
  customExcludedDomains: string[];
  apiBaseUrl: string;
  authToken: string | null;
  ftueDismissed: boolean;
  lastThemeId?: string;
  lastProjectId?: string;
}

export interface PendingHighlight {
  text: string;
  url: string;
  title: string;
  timestamp: number;
}

export const DEFAULT_API_BASE_URL = 'http://localhost:3000';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  captureEnabled: true,
  customExcludedDomains: [],
  apiBaseUrl: DEFAULT_API_BASE_URL,
  authToken: null,
  ftueDismissed: false,
};

const KEYS = {
  SETTINGS: 'queinb_settings',
  RECENT_EVENTS: 'queinb_recent_events',
  PENDING_SYNC_EVENTS: 'queinb_pending_sync_events',
  PENDING_HIGHLIGHT: 'queinb_pending_highlight',
} as const;

function hasChromeStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage) &&
    Boolean(chrome.storage.local)
  );
}

export async function loadSettings(): Promise<ExtensionSettings> {
  if (!hasChromeStorage()) return { ...DEFAULT_SETTINGS };
  const result = await chrome.storage.local.get(KEYS.SETTINGS);
  const stored = result[KEYS.SETTINGS] as Partial<ExtensionSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...(stored ?? {}),
    customExcludedDomains: Array.isArray(stored?.customExcludedDomains)
      ? stored.customExcludedDomains
      : [],
  };
}

export async function saveSettings(
  patch: Partial<ExtensionSettings>
): Promise<ExtensionSettings> {
  const current = await loadSettings();
  const next: ExtensionSettings = { ...current, ...patch };
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [KEYS.SETTINGS]: next });
  }
  return next;
}

export async function loadRecentEvents(): Promise<LocalBrowsingEvent[]> {
  if (!hasChromeStorage()) return [];
  const result = await chrome.storage.local.get(KEYS.RECENT_EVENTS);
  const events = result[KEYS.RECENT_EVENTS];
  return Array.isArray(events) ? (events as LocalBrowsingEvent[]) : [];
}

export async function saveRecentEvents(events: LocalBrowsingEvent[]): Promise<void> {
  if (!hasChromeStorage()) return;
  await chrome.storage.local.set({ [KEYS.RECENT_EVENTS]: events });
}

export async function loadPendingSyncEvents(): Promise<LocalBrowsingEvent[]> {
  if (!hasChromeStorage()) return [];
  const result = await chrome.storage.local.get(KEYS.PENDING_SYNC_EVENTS);
  const events = result[KEYS.PENDING_SYNC_EVENTS];
  return Array.isArray(events) ? (events as LocalBrowsingEvent[]) : [];
}

export async function savePendingSyncEvents(events: LocalBrowsingEvent[]): Promise<void> {
  if (!hasChromeStorage()) return;
  await chrome.storage.local.set({ [KEYS.PENDING_SYNC_EVENTS]: events });
}

export async function loadPendingHighlight(): Promise<PendingHighlight | null> {
  if (!hasChromeStorage()) return null;
  const result = await chrome.storage.local.get(KEYS.PENDING_HIGHLIGHT);
  return (result[KEYS.PENDING_HIGHLIGHT] as PendingHighlight | undefined) ?? null;
}

export async function savePendingHighlight(
  highlight: PendingHighlight | null
): Promise<void> {
  if (!hasChromeStorage()) return;
  if (highlight === null) {
    await chrome.storage.local.remove(KEYS.PENDING_HIGHLIGHT);
  } else {
    await chrome.storage.local.set({ [KEYS.PENDING_HIGHLIGHT]: highlight });
  }
}
