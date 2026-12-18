"use client";

import React, { useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { useHive } from "@/lib/hive-context";

export function HiveSnackbar() {
  const { toast, dismissToast } = useHive();
  const [undoBusy, setUndoBusy] = useState(false);

  if (!toast) {
    return null;
  }

  const handleUndo = async () => {
    if (!toast.onUndo || undoBusy) return;
    setUndoBusy(true);
    try {
      await toast.onUndo();
    } finally {
      setUndoBusy(false);
      dismissToast();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex max-w-md items-center gap-3 rounded-sm border border-outline/30 bg-surface-on px-4 py-3 text-sm text-surface shadow-m3-3"
    >
      <span className="flex-1 leading-snug">{toast.message}</span>

      {toast.onUndo && (
        <button
          type="button"
          onClick={() => void handleUndo()}
          disabled={undoBusy}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xs px-2.5 py-1 text-xs font-semibold text-saffron transition-colors hover:bg-surface/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{toast.undoLabel || "Undo"}</span>
        </button>
      )}

      <button
        type="button"
        onClick={dismissToast}
        aria-label="Dismiss notification"
        className="inline-flex h-7 w-7 items-center justify-center rounded-xs text-surface/75 transition-colors hover:bg-surface/10 hover:text-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
