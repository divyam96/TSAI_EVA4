import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MockQueinbApiClient } from "@queinb/contracts";
import { evaluateGuardBees } from "../capture/guard-bees";
import { pruneAttentionSectionsSync, RawDomSection } from "../capture/attention-pruner";
import { BrowsingPartitioner } from "../capture/partitioner";
import { PopupApp } from "../popup/PopupApp";

describe("Module M3 — Chrome Extension Guard Bees, Attention Pruner, Partitioner & S1 Popover", () => {
  it("blocks incognito, banking, personal email, and custom excluded domains via Guard Bees", () => {
    expect(evaluateGuardBees({ url: "https://arxiv.org/abs/2504.11820" }).allowed).toBe(true);
    expect(
      evaluateGuardBees({ url: "https://arxiv.org/abs/2504.11820", incognito: true }).reason
    ).toBe("incognito");
    expect(evaluateGuardBees({ url: "https://netbanking.hdfcbank.com/login" }).reason).toBe(
      "banking"
    );
    expect(evaluateGuardBees({ url: "https://mail.google.com/mail/u/0" }).reason).toBe(
      "personal_email"
    );
    expect(
      evaluateGuardBees({
        url: "https://intranet.corp.example/docs",
        settings: { captureEnabled: true, customExcludedDomains: ["corp.example"] },
      }).reason
    ).toBe("custom_domain");
    expect(
      evaluateGuardBees({
        url: "https://arxiv.org/abs/1234",
        settings: { captureEnabled: false },
      }).reason
    ).toBe("paused");
  });

  it("prunes skimmed/skipped DOM sections by >60% while keeping deep-read & highlights and stripping raw telemetry", () => {
    const longBoilerplate =
      "Boilerplate navigation and tangential background exposition repeated across many sentences. ".repeat(
        18
      );
    const sections: RawDomSection[] = [
      {
        heading: "1. Core Attention Pruning Mechanism",
        text: "Keeping highlighted passages and deep-read paragraphs verbatim preserves key factual claims.",
        dwellMs: 14000,
        cursorHovers: 6,
        scrollStops: 3,
        highlightedSnippets: ["Keeping highlighted passages and deep-read paragraphs verbatim"],
      },
      {
        heading: "2. Related Historical Work",
        text: longBoilerplate,
        dwellMs: 2400,
        cursorHovers: 0,
        scrollStops: 1,
        highlightedSnippets: [],
      },
      {
        heading: "3. Footer & Cookie Appendix",
        text: longBoilerplate,
        dwellMs: 400,
        cursorHovers: 0,
        scrollStops: 0,
        highlightedSnippets: [],
      },
    ];

    const pruned = pruneAttentionSectionsSync(sections);
    expect(pruned.readingDepth).toBe("deep");
    expect(pruned.sectionSummary.deepReadSections).toBe(1);
    expect(pruned.sectionSummary.skimmedSections).toBe(1);
    expect(pruned.sectionSummary.skippedSections).toBe(1);
    expect(pruned.sectionSummary.prunedRatio).toBeGreaterThan(0.6);
    expect(pruned.prunedExcerpt).toContain("Core Attention Pruning Mechanism");
    expect(pruned.prunedExcerpt).not.toContain("Footer & Cookie Appendix");
    // Ensure raw cursor/scroll counts do not leak onto the pruned payload
    const serialized = JSON.stringify(pruned);
    expect(serialized).not.toContain("cursorHovers");
    expect(serialized).not.toContain("scrollStops");
  });

  it("partitions continuous website intervals and links Click-Linked pages across domains", () => {
    const partitioner = new BrowsingPartitioner({ userId: "user-tenzin" });

    // Visit page A on arxiv.org across two internal navigations -> stays 1 continuous partition
    expect(
      partitioner.visitPage({
        url: "https://arxiv.org/abs/2504.11820",
        title: "Attention Pruning Abstract",
        timestampMs: 1_000_000,
      })
    ).toBeNull();
    expect(
      partitioner.visitPage({
        url: "https://arxiv.org/pdf/2504.11820",
        title: "Attention Pruning PDF",
        timestampMs: 1_060_000,
      })
    ).toBeNull();

    // User clicks outbound link from arxiv.org to github.com
    partitioner.recordOutboundClick({
      fromUrl: "https://arxiv.org/pdf/2504.11820",
      toUrl: "https://github.com/google-gemini/cookbook",
      timestampMs: 1_085_000,
    });

    // Navigating to github.com flushes arxiv.org partition and links clickSourceEventId!
    const flushedArxiv = partitioner.visitPage({
      url: "https://github.com/google-gemini/cookbook",
      title: "Gemini Cookbook",
      timestampMs: 1_090_000,
    });
    expect(flushedArxiv).not.toBeNull();
    expect(flushedArxiv?.domain).toBe("arxiv.org");
    expect(flushedArxiv?.dwellMs).toBe(90_000);

    const flushedGithub = partitioner.flushActive(1_150_000);
    expect(flushedGithub?.domain).toBe("github.com");
    expect(flushedGithub?.clickSourceEventId).toBe(flushedArxiv?.id);
  });

  it("renders S1 PopupApp, switches default visibility between Shared and Personal hives, and saves a bookmark", async () => {
    const mockClient = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    render(
      <PopupApp
        client={mockClient}
        initialTab={{
          url: "https://dl.acm.org/doi/10.1145/hive-sensemaking",
          title: "Collaborative Hive Sensemaking",
          highlight: "Shared honey requires strict private cell boundaries.",
        }}
      />
    );

    // Wait for workspace load — first project is shared ("Attention-Weighted Hive Synthesis"), so default is Project-level
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Toggle Bookmark Visibility/i })).toHaveTextContent(
        "Project-level"
      );
    });

    // Switch to Personal project -> visibility automatically flips to Private!
    const projectSelect = screen.getByLabelText(/Hive \(Theme/i);
    fireEvent.change(projectSelect, { target: { value: "proj-personal-pecha" } });
    expect(screen.getByRole("button", { name: /Toggle Bookmark Visibility/i })).toHaveTextContent(
      "Private"
    );

    // Switch back to shared project and save bookmark
    fireEvent.change(projectSelect, { target: { value: "proj-hive-synthesis" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Bookmark/i }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/Saved to Attention-Weighted Hive Synthesis/i);
    });
  });
});
