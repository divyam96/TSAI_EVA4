import { describe, expect, it } from "vitest";
import {
  MockQueinbApiClient,
  QueinbContractError,
  getDefaultBookmarkVisibility,
} from "../index.js";

describe("@queinb/contracts & MockQueinbApiClient", () => {
  it("enforces smart default bookmark visibility (Private on Personal, Project-level on Shared)", () => {
    expect(getDefaultBookmarkVisibility("personal")).toBe("private");
    expect(getDefaultBookmarkVisibility("private_group")).toBe("project_level");
    expect(getDefaultBookmarkVisibility("public")).toBe("project_level");
  });

  it("isolates Private bookmarks from teammates and from the Project Catch-Up Brief", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const tenzinView = await client.getProjectCards("proj-hive-synthesis");
    // Tenzin sees 4 shared + 1 own private = 5 cards
    expect(tenzinView.cards.length).toBe(5);
    expect(tenzinView.cards.some((c) => c.id === "bm-tenzin-private-diary")).toBe(true);

    // Switch to Arjun (late joiner teammate)
    await client.switchPersona("user-arjun");
    const arjunView = await client.getProjectCards("proj-hive-synthesis");
    // Arjun sees ONLY the 4 Project-level cards, never Tenzin's Private diary
    expect(arjunView.cards.length).toBe(4);
    expect(arjunView.cards.some((c) => c.id === "bm-tenzin-private-diary")).toBe(false);

    const brief = await client.streamCatchUpBrief("proj-hive-synthesis");
    expect(brief.sourceCardCount).toBe(4);
    expect(brief.collectiveUnderstanding).not.toContain("monastic courtyard");
    expect(brief.readingPath.some((step) => step.bookmarkId === "bm-tenzin-private-diary")).toBe(false);
    expect(brief.readingPath.length).toBeGreaterThanOrEqual(2);
  });

  it("includes ±5 trail events AND click-linked pages outside the ±5 window", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const ctx = await client.getContextWindow("bm-pruning");
    expect(ctx.beforeEvents.length).toBe(4);
    expect(ctx.afterEvents.length).toBe(5);
    expect(ctx.hasMoreAfter).toBe(true);
    expect(ctx.clickLinkedEvents.some((e) => e.id === "evt-t-click-deep")).toBe(true);
  });

  it("pins user-edited AI fields and protects them during batched Project-Wide Card Refresh", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const customSummary = "My scholar-edited summary that no AI refresh may ever overwrite.";
    const edited = await client.updateKnowledgeCardField("bm-streaming-json", "aiSummary", customSummary);
    expect(edited.knowledgeCard?.pinnedFields).toContain("aiSummary");

    const refreshedCards = await client.streamProjectRefresh("proj-hive-synthesis");
    const target = refreshedCards.find((c) => c.id === "bm-streaming-json");
    expect(target?.knowledgeCard?.pagePart.aiSummary).toBe(customSummary);
    // Unpinned connections field still refreshed in project synergy
    expect(target?.knowledgeCard?.personalPart.connections[0]).toContain("Refreshed in project synergy");
  });

  it("enforces member ownership boundaries and Public read-only access", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-maya", streamDelayMs: 0 });
    await expect(
      client.updateBookmark("bm-pruning", { userInsight: "Trying to edit Tenzin's card" })
    ).rejects.toThrow(QueinbContractError);

    // Switch to non-member visitor opening Public hive
    await client.switchPersona("user-visitor");
    const pubView = await client.getProjectCards("proj-public-pollinators");
    expect(pubView.cards.length).toBe(1);

    // Public non-member can read Collective Understanding & Member Standings read-only
    const pubBrief = await client.getCatchUpBrief("proj-public-pollinators");
    expect(pubBrief.isPublicReadOnlyViewer).toBe(true);
    expect(pubBrief.viewerPosition).toBeNull();
    expect(pubBrief.viewerGaps).toEqual([]);

    // Public non-member CANNOT view S6 Understanding Tab or add bookmarks
    await expect(client.getUnderstandingTab("proj-public-pollinators")).rejects.toThrow(
      QueinbContractError
    );
    await expect(
      client.createBookmark({
        url: "https://example.org/flower",
        title: "Unauthorized contribution",
        userInsight: "",
        themeId: "theme-ecology",
        projectId: "proj-public-pollinators",
        highlights: [],
        prunedExcerpt: "",
        readingDepth: "skimmed",
      })
    ).rejects.toThrow(QueinbContractError);
  });

  it("saves bookmarks non-blockingly even when AI Processing is toggled Off", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    await client.updatePrivacySettings({ aiEnabled: false });

    const saved = await client.createBookmark({
      url: "https://example.org/offline-nectar",
      title: "Saved While AI Paused",
      userInsight: "Human insight always saves immediately.",
      themeId: "theme-collective-ai",
      projectId: "proj-personal-pecha",
      highlights: [],
      prunedExcerpt: "",
      readingDepth: "skimmed",
    });
    expect(saved.userInsight).toBe("Human insight always saves immediately.");
    expect(saved.knowledgeCard).toBeNull();
  });

  it("persists Understanding Corrections across refreshes and supports 8s delete Undo", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const updatedTab = await client.saveUnderstandingCorrection(
      "proj-hive-synthesis",
      "st-t4",
      "rewritten",
      "I have now reviewed Maya's 768-dim Matryoshka paper and understand the slicing math."
    );
    const stmt = updatedTab.statements.find((s) => s.id === "st-t4");
    expect(stmt?.correction?.action).toBe("rewritten");
    expect(stmt?.text).toContain("768-dim Matryoshka");

    const refreshedTab = await client.streamRefreshUnderstandingTab("proj-hive-synthesis");
    expect(refreshedTab.overview).toContain("Adapted to");

    // Delete & Restore (Undo)
    await client.deleteBookmark("bm-personal-mandala");
    const restored = await client.restoreBookmark("bm-personal-mandala");
    expect(restored.id).toBe("bm-personal-mandala");
    expect(restored.knowledgeCard).not.toBeNull();
  });
});
