"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BridgePongMessageSchema,
  EXTENSION_BRIDGE_SOURCE,
  QueinbApiClient,
  WorkspaceSnapshot,
} from "@queinb/contracts";
import { HttpQueinbApiClient } from "./hive-client";

export interface SyncedHoneyDigestPayload {
  projectId: string;
  projectName: string;
  projectGoal: string;
  knownConcepts: string[];
  openGaps: string[];
}

export interface HiveToast {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => Promise<void> | void;
}

export interface HiveContextValue {
  client: QueinbApiClient;
  workspace: WorkspaceSnapshot | null;
  loadingWorkspace: boolean;
  workspaceError: string | null;
  refreshWorkspace: () => Promise<void>;
  switchPersona: (userId: string) => Promise<void>;
  syncHoneyDigestToExtension: (digest: SyncedHoneyDigestPayload | null) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  extensionDetected: boolean;
  installBannerDismissed: boolean;
  dismissInstallBanner: () => void;
  toast: HiveToast | null;
  showToast: (toast: Omit<HiveToast, "id">, timeoutMs?: number) => void;
  dismissToast: () => void;
}

const HiveContext = createContext<HiveContextValue | null>(null);

export function HiveProvider({
  children,
  client: injectedClient,
}: {
  children: React.ReactNode;
  client?: QueinbApiClient;
}) {
  const client = useMemo(
    () => injectedClient ?? new HttpQueinbApiClient(),
    [injectedClient]
  );

  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [extensionDetected, setExtensionDetected] = useState<boolean>(false);
  const [installBannerDismissed, setInstallBannerDismissed] = useState<boolean>(false);
  const [toast, setToast] = useState<HiveToast | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const postSessionSync = useCallback(
    (snap: WorkspaceSnapshot | null, honeyDigest?: SyncedHoneyDigestPayload | null) => {
      if (typeof window === "undefined" || !snap) return;
      window.postMessage(
        {
          source: EXTENSION_BRIDGE_SOURCE,
          type: "QUEINB_SYNC_SESSION",
          userId: snap.currentUser.id,
          privacy: snap.privacy,
          ...(honeyDigest !== undefined ? { honeyDigest } : {}),
        },
        "*"
      );
    },
    []
  );

  const syncHoneyDigestToExtension = useCallback(
    (digest: SyncedHoneyDigestPayload | null) => {
      postSessionSync(workspace, digest);
    },
    [postSessionSync, workspace]
  );

  const refreshWorkspace = useCallback(async () => {
    try {
      setWorkspaceError(null);
      const snap = await client.getWorkspace();
      setWorkspace(snap);
      postSessionSync(snap);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : "Failed to load hive workspace.");
    } finally {
      setLoadingWorkspace(false);
    }
  }, [client, postSessionSync]);

  const switchPersona = useCallback(
    async (userId: string) => {
      setLoadingWorkspace(true);
      try {
        setWorkspaceError(null);
        const snap = await client.switchPersona(userId);
        setWorkspace(snap);
        setInstallBannerDismissed(false);
        postSessionSync(snap);
      } catch (err) {
        setWorkspaceError(err instanceof Error ? err.message : "Failed to switch worker persona.");
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [client, postSessionSync]
  );

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  // Dark mode sync ("Butter-Lamp Obsidian")
  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("queinb.v3.darkMode") === "true";
    setDarkMode(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem("queinb.v3.darkMode", String(next));
        document.documentElement.classList.toggle("dark", next);
      }
      return next;
    });
  }, []);

  // Contract C3: Ping Chrome Extension to detect presence
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onMessage = (ev: MessageEvent) => {
      const parsed = BridgePongMessageSchema.safeParse(ev.data);
      if (parsed.success) setExtensionDetected(true);
    };
    window.addEventListener("message", onMessage);
    window.postMessage({ source: EXTENSION_BRIDGE_SOURCE, type: "QUEINB_EXT_PING" }, "*");
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback((input: Omit<HiveToast, "id">, timeoutMs = 8000) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const id = `toast-${Date.now()}`;
    setToast({ id, ...input });
    toastTimerRef.current = setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
    }, timeoutMs);
  }, []);

  const value = useMemo<HiveContextValue>(
    () => ({
      client,
      workspace,
      loadingWorkspace,
      workspaceError,
      refreshWorkspace,
      switchPersona,
      syncHoneyDigestToExtension,
      darkMode,
      toggleDarkMode,
      extensionDetected,
      installBannerDismissed,
      dismissInstallBanner: () => setInstallBannerDismissed(true),
      toast,
      showToast,
      dismissToast,
    }),
    [
      client,
      workspace,
      loadingWorkspace,
      workspaceError,
      refreshWorkspace,
      switchPersona,
      syncHoneyDigestToExtension,
      darkMode,
      toggleDarkMode,
      extensionDetected,
      installBannerDismissed,
      toast,
      showToast,
      dismissToast,
    ]
  );

  return <HiveContext.Provider value={value}>{children}</HiveContext.Provider>;
}

export function useHive(): HiveContextValue {
  const ctx = useContext(HiveContext);
  if (!ctx) throw new Error("useHive() must be used inside <HiveProvider>.");
  return ctx;
}
