import {
  QUEINB_EXT_PING,
  QUEINB_EXT_PONG,
  checkUrlExclusion,
  type ExtensionPingMessage,
  type ExtensionPongMessage,
} from '@queinb/contracts';
import { sanitizePageExcerpt } from '../capture/partitioner';
import type { ExtensionRuntimeMessage } from '../shared/messages';
import { loadSettings } from '../shared/storage';

const EXTENSION_VERSION = '1.0.0';
const MIN_HIGHLIGHT_LENGTH = 6;
const MAX_EXCERPT_EXTRACT = 2500;

let cachedCaptureEnabled = true;
let cachedCustomExcludedDomains: string[] = [];

async function refreshSettings(): Promise<void> {
  try {
    const settings = await loadSettings();
    cachedCaptureEnabled = settings.captureEnabled;
    cachedCustomExcludedDomains = settings.customExcludedDomains;
  } catch {
    // Fallback to defaults if storage is unavailable
  }
}

function isCurrentPageExcluded(): boolean {
  const check = checkUrlExclusion(window.location.href, {
    isIncognito: false,
    customExcludedDomains: cachedCustomExcludedDomains,
  });
  return check.excluded;
}

export function extractSanitizedPageExcerpt(doc: Document = document): string | undefined {
  const mainEl =
    doc.querySelector('main') ?? doc.querySelector('article') ?? doc.body;
  if (!mainEl) return undefined;
  const rawText = (mainEl.textContent ?? '').slice(0, MAX_EXCERPT_EXTRACT * 2);
  const sanitized = sanitizePageExcerpt(rawText);
  return sanitized ? sanitized.slice(0, MAX_EXCERPT_EXTRACT) : undefined;
}

function sendSignalsToBackground(highlights?: string[], includeExcerpt = false): void {
  if (!cachedCaptureEnabled || isCurrentPageExcluded()) return;
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;

  const message: ExtensionRuntimeMessage = {
    type: 'CAPTURE_PAGE_SIGNALS',
    payload: {
      url: window.location.href,
      title: document.title || window.location.hostname,
      ...(highlights && highlights.length > 0 ? { highlights } : {}),
      ...(includeExcerpt ? { pageExcerpt: extractSanitizedPageExcerpt() } : {}),
    },
  };

  try {
    void chrome.runtime.sendMessage(message).catch(() => {
      // Service worker may be waking up or unavailable
    });
  } catch {
    // Ignore extension context invalidation errors
  }
}

/**
 * Contract C3: Answer QUEINB_EXT_PING with QUEINB_EXT_PONG so the web dashboard (S2)
 * detects that the Queinb Chrome extension is installed.
 */
export function registerExtensionPingListener(
  getCaptureEnabled: () => boolean = () => cachedCaptureEnabled
): () => void {
  const onMessage = (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as Partial<ExtensionPingMessage> | null;
    if (!data || data.type !== QUEINB_EXT_PING || typeof data.requestId !== 'string') {
      return;
    }

    const pong: ExtensionPongMessage = {
      type: QUEINB_EXT_PONG,
      requestId: data.requestId,
      version: EXTENSION_VERSION,
      captureEnabled: getCaptureEnabled(),
    };
    window.postMessage(pong, window.location.origin);
  };

  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}

function initContentScript(): void {
  registerExtensionPingListener();

  void refreshSettings().then(() => {
    if (!cachedCaptureEnabled || isCurrentPageExcluded()) return;
    sendSignalsToBackground(undefined, true);
  });

  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.queinb_settings?.newValue) {
        const next = changes.queinb_settings.newValue as {
          captureEnabled?: boolean;
          customExcludedDomains?: string[];
        };
        if (typeof next.captureEnabled === 'boolean') {
          cachedCaptureEnabled = next.captureEnabled;
        }
        if (Array.isArray(next.customExcludedDomains)) {
          cachedCustomExcludedDomains = next.customExcludedDomains;
        }
      }
    });
  }

  // Capture highlighted text on mouseup (non-excluded tabs only)
  document.addEventListener('mouseup', () => {
    if (!cachedCaptureEnabled || isCurrentPageExcluded()) return;
    const selected = window.getSelection()?.toString().trim() ?? '';
    if (selected.length >= MIN_HIGHLIGHT_LENGTH) {
      sendSignalsToBackground([selected], false);
    }
  });

  // Answer GET_PAGE_CONTEXT from background/popup
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(
      (message: ExtensionRuntimeMessage, _sender, sendResponse) => {
        if (message.type === 'GET_PAGE_CONTEXT') {
          if (isCurrentPageExcluded()) {
            sendResponse({ selectedText: '', pageExcerpt: undefined });
            return false;
          }
          const selectedText = window.getSelection()?.toString().trim() ?? '';
          sendResponse({
            selectedText,
            pageExcerpt: extractSanitizedPageExcerpt(),
          });
        }
        return false;
      }
    );
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  initContentScript();
}
