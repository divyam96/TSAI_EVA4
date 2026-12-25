"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useHive } from "@/lib/hive-context";

export default function LoginPage() {
  const router = useRouter();
  const { workspace, switchPersona } = useHive();

  const handleChoosePersona = async (userId: string) => {
    await switchPersona(userId);
    router.push("/");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-low p-6 text-surface-on">
      <div className="w-full max-w-md rounded-lg border border-outline-variant bg-surface p-6 shadow-m3-3 space-y-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-primary-container text-xl font-bold text-primary-on-container">
            ⬡
          </span>
          <div>
            <h1 className="font-serif text-xl font-semibold text-surface-on">
              Enter QueinB Research Hive
            </h1>
            <p className="text-xs text-surface-variant">
              Choose a Worker-Bee persona (Mock-First Google OAuth Demo)
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {(workspace?.availablePersonas ?? []).map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => void handleChoosePersona(u.id)}
              className="w-full text-left flex items-center gap-3 rounded-sm border border-outline-variant bg-surface-low p-3 hover:border-honey-hover hover:bg-primary-container/35 transition-colors"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-container text-xs font-bold text-primary-on-container">
                {u.avatarInitials}
              </span>
              <div>
                <div className="font-semibold text-sm text-surface-on">{u.displayName}</div>
                <div className="text-[11px] text-surface-variant">{u.tagline}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
