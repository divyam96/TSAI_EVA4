"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Hexagon, ShieldCheck, Sparkles } from "lucide-react";
import { useHive } from "@/lib/hive-context";

export default function LoginPersonaPage() {
  const router = useRouter();
  const { workspace, switchPersona } = useHive();

  const handleSelectPersona = async (userId: string) => {
    await switchPersona(userId);
    router.push("/projects/proj-hive-synthesis");
  };

  return (
    <main className="min-h-screen bg-surface-low text-surface-on flex items-center justify-center p-6">
      <div className="max-w-2xl w-full rounded-lg bg-surface border border-outline-variant shadow-m3-2 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-primary-container text-primary-on-container">
            <Hexagon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold">Enter the QueinB Research Hive</h1>
            <p className="text-sm text-surface-variant">
              Choose a seeded Worker Bee persona to explore living Knowledge Cards, Private
              Understanding Tabs, and the Project Catch-Up Brief.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {(workspace?.availablePersonas ?? []).map((persona) => {
            const isCurrent = workspace?.currentUser.id === persona.id;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => {
                  if (persona.id === "user-visitor") {
                    void switchPersona(persona.id).then(() =>
                      router.push("/p/open-himalayan-apis-cerana-atlas")
                    );
                  } else {
                    void handleSelectPersona(persona.id);
                  }
                }}
                className={`text-left rounded-md border p-4 transition flex flex-col justify-between gap-3 ${
                  isCurrent
                    ? "border-primary bg-primary-container/40"
                    : "border-outline-variant bg-surface-lowest hover:border-honey-hover hover:shadow-m3-1"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-pill bg-primary-container text-primary-on-container text-xs font-bold">
                    {persona.avatarInitials}
                  </span>
                  <ArrowRight className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-surface-on">{persona.displayName}</div>
                  <div className="text-xs font-mono text-surface-variant">{persona.email}</div>
                  <p className="mt-1.5 text-xs text-surface-variant">{persona.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-sm bg-surface-low border border-outline-variant p-3.5 text-xs text-surface-variant flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
          <span>
            <strong className="text-surface-on">Guard-Bee Privacy &amp; ₹0 Prototype Mode:</strong>{" "}
            Runs out-of-the-box with seeded Hive mock data and progressive JSON streaming
            (<code className="font-mono">QUEINB_AI_MODE=mock</code>), or connects directly to our
            Python Gemini Flash &amp; Gemini 4 Hydrogen engine when{" "}
            <code className="font-mono">QUEINB_AI_MODE=python</code>.
          </span>
        </div>
      </div>
    </main>
  );
}
