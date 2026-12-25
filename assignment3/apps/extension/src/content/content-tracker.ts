import type { BridgePongMessage } from "@queinb/contracts";

// Inline literal matching Contract C3 (`@queinb/contracts`) so content.js builds standalone
export const CONTENT_BRIDGE_SOURCE = "queinb-hive-bridge" as const;
export const EXTENSION_VERSION = "3.0.0";
const PRIVACY_STORAGE_KEY = "queinb.v3.privacySettings";

export interface ContentTrackerCallbacks {
  onOutboundClick?: (payload: {
    fromUrl: string;
    toUrl: string;
    anchorText: string;
    timestampMs: number;
  }) => void;
  onHighlight?: (payload: {
    url: string;
    text: string;
    timestampMs: number;
  }) => void;
}

function sendRuntimeMessageSafe(message: Record<string, unknown>): void {
  try {
    if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
      const maybePromise = chrome.runtime.sendMessage(message);
      if (maybePromise && typeof (maybePromise as Promise<unknown>).catch === "function") {
        (maybePromise as Promise<unknown>).catch(() => undefined);
      }
    }
  } catch {
    // Extension context invalidated or running outside Chrome runtime
  }
}

export function installContentBridgeAndTrackers(
  targetWindow: Window = window,
  callbacks?: ContentTrackerCallbacks
): () => void {
  let captureEnabled = true;
  let aiEnabled = true;
  const recordedHighlights = new Set<string>();
  let lastClickKey = "";

  // Hydrate live capture/AI toggles from chrome.storage.local when available
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.get([PRIVACY_STORAGE_KEY], (items) => {
        const stored = items?.[PRIVACY_STORAGE_KEY] as
          | { captureEnabled?: boolean; aiEnabled?: boolean }
          | undefined;
        if (typeof stored?.captureEnabled === "boolean") {
          captureEnabled = stored.captureEnabled;
        }
        if (typeof stored?.aiEnabled === "boolean") {
          aiEnabled = stored.aiEnabled;
        }
      });

      chrome.storage.onChanged?.addListener((changes, areaName) => {
        if (areaName === "local" && changes[PRIVACY_STORAGE_KEY]?.newValue) {
          const next = changes[PRIVACY_STORAGE_KEY].newValue as {
            captureEnabled?: boolean;
            aiEnabled?: boolean;
          };
          if (typeof next.captureEnabled === "boolean") captureEnabled = next.captureEnabled;
          if (typeof next.aiEnabled === "boolean") aiEnabled = next.aiEnabled;
        }
      });
    }
  } catch {
    // Safe fallback when storage API is absent
  }

  // Contract C3: QUEINB_EXT_PING -> QUEINB_EXT_PONG + Dashboard -> Extension Session/Honey Sync
  const handleWindowMessage = (event: MessageEvent) => {
    const data = event.data as
      | {
          source?: unknown;
          type?: unknown;
          userId?: string;
          privacy?: Record<string, unknown>;
          honeyDigest?: Record<string, unknown> | null;
        }
      | null;
    if (!data || data.source !== CONTENT_BRIDGE_SOURCE) return;

    if (data.type === "QUEINB_EXT_PING") {
      const pong: BridgePongMessage = {
        source: CONTENT_BRIDGE_SOURCE,
        type: "QUEINB_EXT_PONG",
        version: EXTENSION_VERSION,
        captureEnabled,
        aiEnabled,
      };
      targetWindow.postMessage(pong, "*");
      return;
    }

    if (data.type === "QUEINB_SYNC_SESSION") {
      sendRuntimeMessageSafe({
        type: "QUEINB_SYNC_SESSION",
        userId: data.userId,
        privacy: data.privacy,
        honeyDigest: data.honeyDigest ?? null,
      });
    }
  };

  // Outbound Click-Link tracker (`mousedown` & `click` on `<a href>`)
  const handleLinkInteraction = (event: MouseEvent) => {
    if (!captureEnabled) return;
    const target = event.target as Element | null;
    const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!anchor) return;

    const rawHref = anchor.getAttribute("href")?.trim();
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:")) {
      return;
    }

    let resolvedUrl: URL;
    try {
      resolvedUrl = new URL(anchor.href || rawHref, targetWindow.location.href);
    } catch {
      return;
    }

    if (resolvedUrl.protocol !== "http:" && resolvedUrl.protocol !== "https:") {
      return;
    }

    const fromUrl = targetWindow.location.href;
    const toUrl = resolvedUrl.toString();
    if (toUrl === fromUrl) return;

    // Deduplicate consecutive mousedown + click on the exact same link within 800ms
    const now = Date.now();
    const clickKey = `${toUrl}::${Math.floor(now / 800)}`;
    if (clickKey === lastClickKey) return;
    lastClickKey = clickKey;

    const payload = {
      fromUrl,
      toUrl,
      anchorText: (anchor.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 160),
      timestampMs: now,
    };

    callbacks?.onOutboundClick?.(payload);
    sendRuntimeMessageSafe({
      type: "QUEINB_OUTBOUND_CLICK",
      ...payload,
    });
  };

  // Text selection highlight tracker
  const handleSelectionChange = () => {
    if (!captureEnabled) return;
    const selected = targetWindow.getSelection?.()?.toString().replace(/\s+/g, " ").trim() ?? "";
    if (selected.length < 6 || selected.length > 1500) return;
    if (recordedHighlights.has(selected)) return;

    recordedHighlights.add(selected);
    const payload = {
      url: targetWindow.location.href,
      text: selected,
      timestampMs: Date.now(),
    };

    callbacks?.onHighlight?.(payload);
    sendRuntimeMessageSafe({
      type: "QUEINB_HIGHLIGHT",
      ...payload,
    });
  };

  // Allow S1 popover to request live highlights + Intent-Aware Guard Bee DOM signals
  const runtimeMessageListener = (
    message: { type?: string },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    if (
      message?.type === "QUEINB_GET_TAB_SNAPSHOT" ||
      message?.type === "QUEINB_COLLECT_PAGE_SIGNALS"
    ) {
      const liveSelection =
        targetWindow.getSelection?.()?.toString().replace(/\s+/g, " ").trim() ?? "";
      const highlights = Array.from(
        new Set([...recordedHighlights, ...(liveSelection.length >= 6 ? [liveSelection] : [])])
      );
      const headings = Array.from(targetWindow.document.querySelectorAll("h1, h2, h3"))
        .slice(0, 8)
        .map((el) => el.textContent?.trim() ?? "")
        .filter(Boolean);
      const hasPasswordField =
        targetWindow.document.querySelector('input[type="password"]') !== null;
      const bodySample = (targetWindow.document.body?.innerText ?? "").slice(0, 1400);

      sendResponse({
        url: targetWindow.location.href,
        title: targetWindow.document?.title || "",
        highlights,
        domSignals: {
          title: targetWindow.document?.title || "",
          headings,
          hasPasswordField,
          bodySample,
        },
      });
      return false;
    }
    return false;
  };

  targetWindow.addEventListener("message", handleWindowMessage);
  targetWindow.document.addEventListener("mousedown", handleLinkInteraction, true);
  targetWindow.document.addEventListener("click", handleLinkInteraction, true);
  targetWindow.document.addEventListener("mouseup", handleSelectionChange, true);
  targetWindow.document.addEventListener("keyup", handleSelectionChange, true);

  try {
    if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(runtimeMessageListener);
    }
  } catch {
    // Ignore outside extension context
  }

  return () => {
    targetWindow.removeEventListener("message", handleWindowMessage);
    targetWindow.document.removeEventListener("mousedown", handleLinkInteraction, true);
    targetWindow.document.removeEventListener("click", handleLinkInteraction, true);
    targetWindow.document.removeEventListener("mouseup", handleSelectionChange, true);
    targetWindow.document.removeEventListener("keyup", handleSelectionChange, true);
    try {
      if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(runtimeMessageListener);
      }
    } catch {
      // Ignore cleanup error
    }
  };
}
