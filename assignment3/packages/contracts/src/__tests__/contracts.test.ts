import { describe, expect, it } from "vitest";
import {
  MockQueinbApiClient,
  QueinbContractError,
  getDefaultBookmarkVisibility,
} from "../index.js";

describe("@queinb/contracts (Agentic Hive v3) & MockQueinbApiClient", () => {
  it("enforces smart default visibility and Comb Organizer hive suggestions", async () => {
    expect(getDefaultBookmarkVisibility("personal")).toBe("private");
    expect(getDefaultBookmarkVisibility("private_group")).toBe("project_level");

    const logs: string[] = [];
    const client = new MockQueinbApiClient({
      initialUserId: "user-aarav",
      streamDelayMs: 0,
      consoleLogger: (l) => logs.push(l),
    });

    const ribbon = await client.suggestCombAndRibbon({
      url: "https://example.org/5kw-solar-battery-inverter",
      title: "5 kW Solar Battery Inverter Comparison",
      excerpt: "Comparing LFP backup batteries for monsoon outages",
    });
    expect(ribbon.suggestedProjectId).toBe("proj-family-solar");
    expect(ribbon.objectiveAlignment).toBe("strong");
    expect(logs.some((l) => l.includes("Calling tool: list_user_hives_and_tasks"))).toBe(true);
  });

  it("isolates Private notes from Queen Bee Catch-Up Briefs while surfacing claim contradictions & console logs", async () => {
    const logs: string[] = [];
    const client = new MockQueinbApiClient({
      initialUserId: "user-rohan",
      streamDelayMs: 0,
      consoleLogger: (l) => logs.push(l),
    });

    const view = await client.getProjectCards("proj-family-solar");
    expect(view.cards.length).toBe(4);
    expect(view.cards.some((c) => c.id === "bm-aarav-private-budget")).toBe(false);

    const brief = await client.streamCatchUpBrief("proj-family-solar");
    expect(brief.sourceCardCount).toBe(4);
    expect(brief.claimComparisons.some((c) => c.type === "contradiction")).toBe(true);
    expect(brief.collectiveUnderstanding).not.toContain("Fixed-Deposit");
    expect(logs.some((l) => l.includes("--- Iteration 1/4 ---"))).toBe(true);
    expect(logs.some((l) => l.includes("Calling tool: detect_claim_conflicts"))).toBe(true);
  });

  it("preserves Local Wisdom packets on ±5 + Click-Linked trail events (including unbookmarked detours)", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-aarav", streamDelayMs: 0 });
    const ctx = await client.getContextWindow("bm-solar-sizing");
    expect(ctx.beforeEvents.every((e) => Boolean(e.localWisdom?.takeaway))).toBe(true);
    expect(ctx.afterEvents.some((e) => e.id === "evt-a6-rainwater-detour")).toBe(true);
    expect(ctx.clickLinkedEvents.some((e) => e.id === "evt-a-click-calculator")).toBe(true);
  });

  it("runs Selective Synergy while protecting Pinned edits and calibrates concept weights on S6 Dispute", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-aarav", streamDelayMs: 0 });
    const customSummary = "Pinned solar summary that Selective Synergy must never overwrite.";
    await client.updateKnowledgeCardField("bm-lfp-battery", "aiSummary", customSummary);

    const cards = await client.streamProjectRefresh("proj-family-solar");
    const target = cards.find((c) => c.id === "bm-lfp-battery");
    expect(target?.knowledgeCard?.pagePart.aiSummary).toBe(customSummary);

    const tab = await client.saveUnderstandingCorrection("proj-family-solar", "st-a2", "disputed");
    const stmt = tab.statements.find((s) => s.id === "st-a2");
    expect(stmt?.correction?.action).toBe("disputed");
    expect((stmt?.correction?.calibratedConcepts ?? []).length).toBeGreaterThan(0);
  });

  it("manages private S8 Wisdom Trace (decoded Latent Themes, Pin guiding question, Promote to New Hive, Dismiss + Undo) and blocks Public visitors", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-aarav", streamDelayMs: 0 });
    const trace = await client.getWisdomTrace("proj-family-solar");
    expect(trace.themes.some((t) => t.season === "bridging")).toBe(true);

    const withPin = await client.pinGuidingQuestion("proj-family-solar", {
      title: "How much roof water can we harvest each monsoon?",
      whyItMatters: "Connects panel rinsing to garden irrigation.",
    });
    const pinned = withPin.themes[0];
    expect(pinned.isGuidingQuestion).toBe(true);

    const promoted = await client.mutateWisdomTheme("proj-family-solar", {
      themeId: pinned.id,
      action: "promote",
    });
    expect(promoted.promotedProject?.visibility).toBe("personal");

    // Dismiss & Undo restore
    await client.mutateWisdomTheme("proj-family-solar", {
      themeId: pinned.id,
      action: "dismiss",
    });
    const restored = await client.restoreDismissedWisdomTheme("proj-family-solar", pinned.id);
    expect(restored.themes.some((t) => t.id === pinned.id)).toBe(true);

    // Non-member Public visitor blocked from private S8 Wisdom Trace
    await client.switchPersona("user-meera");
    await expect(client.getWisdomTrace("proj-public-gardening")).rejects.toThrow(
      QueinbContractError
    );
  });
});
