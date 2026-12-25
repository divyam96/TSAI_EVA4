import React from "react";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BrowsingEvent } from "@queinb/contracts";
import {
  curateForagingNoise,
  prunePageAttentionAdaptive,
} from "../capture/attention-pruner";
import { evaluateGuardBees } from "../capture/guard-bees";
import {
  distillLocalWisdom,
  pruneExpiredUnbookmarkedEvents,
} from "../capture/local-wisdom";
import {
  segmentEventsByIntentCluster,
  traceDiscoveryJourney,
} from "../capture/partitioner";
import { PopupApp } from "../popup/PopupApp";

afterEach(() => {
  cleanup();
});

describe("Module M3: Worker-Bee Capture Agents & MV3 Popover (S1)", () => {
  it("enforces deterministic exclusions and fails closed on Intent-Aware Guard Bee sensitive signals", () => {
    const basePrivacy = {
      captureEnabled: true,
      intentGuardBeesEnabled: true,
      customExcludedDomains: ["secret-notes.local"],
    };

    expect(
      evaluateGuardBees({
        url: "https://netbanking.hdfcbank.com/account",
        isIncognito: false,
        privacy: basePrivacy,
      }).reason
    ).toBe("banking_domain");

    // Unfamiliar domain with medical lab results fails closed with ask-once override
    const sensitiveDecision = evaluateGuardBees({
      url: "https://cityclinic-example.org/portal/view",
      isIncognito: false,
      privacy: basePrivacy,
      domSignals: {
        title: "Patient Portal — Blood Lab Results",
        headings: ["Pathology Report"],
      },
    });
    expect(sensitiveDecision.allowed).toBe(false);
    expect(sensitiveDecision.canOverrideOnce).toBe(true);
    expect(sensitiveDecision.reason).toBe("intent_sensitive_ask_once");

    // Explicit researcher allow-once override permits capture
    const overridden = evaluateGuardBees({
      url: "https://cityclinic-example.org/portal/view",
      isIncognito: false,
      privacy: basePrivacy,
      domSignals: { title: "Patient Portal — Blood Lab Results" },
      allowOnceOverride: true,
    });
    expect(overridden.allowed).toBe(true);
  });

  it("distills Local Wisdom from the Three Winds and prunes >30-day unbookmarked events", () => {
    const wisdom = distillLocalWisdom({
      honey: {
        projectId: "proj-family-solar",
        projectName: "Family Rooftop Solar & Battery Plan",
        projectGoal: "Choose a 5 kW solar + LFP battery setup for monsoon power cuts",
        knownConcepts: ["LFP battery sizing"],
        openGaps: ["municipal bi-directional net-metering timeline"],
      },
      recentTrailTitles: ["State Rooftop Subsidy Checklist"],
      recentTrailThemes: ["Building a self-reliant, low-waste home"],
      currentPage: {
        title: "Municipal Bi-Directional Net-Metering Inspection Timeline",
        domain: "discom.example.in",
        prunedExcerpt: "Typical bi-directional meter approval takes 18 working days.",
        highlights: ["Bi-directional meter approval takes 18 working days."],
        readingDepth: "deep",
      },
    });

    expect(wisdom.objectiveAlignment).toBe("strong");
    expect(wisdom.honeyRelation).toContain("municipal bi-directional net-metering timeline");
    expect(wisdom.takeaway).toContain("18 working days");

    const nowMs = Date.parse("2026-12-24T12:00:00.000Z");
    const oldUnbookmarked: BrowsingEvent = {
      id: "evt-old-1",
      userId: "user-aarav",
      domain: "example.com",
      url: "https://example.com/old",
      title: "45 Days Ago Visit",
      startedAt: "2026-11-01T10:00:00.000Z",
      endedAt: "2026-11-01T10:05:00.000Z",
      dwellMs: 12000,
      highlights: [],
      prunedExcerpt: "",
      readingDepth: "moderate",
      aiTrailSummary: "Old visit",
    };
    const oldBookmarkedAnchor: BrowsingEvent = {
      ...oldUnbookmarked,
      id: "evt-anchor-kept",
    };

    const pruned = pruneExpiredUnbookmarkedEvents({
      events: [oldUnbookmarked, oldBookmarkedAnchor],
      bookmarkedAnchorEventIds: ["evt-anchor-kept"],
      retentionDays: 30,
      nowMs,
    });
    expect(pruned.prunedCount).toBe(1);
    expect(pruned.retained.map((e) => e.id)).toEqual(["evt-anchor-kept"]);
  });

  it("adapts deep-read attention to reading pace, filters <2s bounces, and segments interleaved sessions", () => {
    const attn = prunePageAttentionAdaptive(
      [
        {
          heading: "LFP Cycle Life",
          text: "Lithium iron phosphate cells retain 80 percent capacity after 4000 deep cycles in warm climates.",
          dwellMs: 9000,
          rawScrollVelocityPxPerSec: 120,
        },
        {
          heading: "Footer Boilerplate",
          text: "Terms privacy cookies newsletter legal links.",
          dwellMs: 300,
        },
      ],
      { userWpm: 220 }
    );
    expect(attn.readingDepth).toBe("deep");
    expect(attn.sectionSummary.deepReadSections).toBe(1);
    expect(attn.sectionSummary.skippedSections).toBe(1);

    const journey = traceDiscoveryJourney({
      url: "https://example.com/lfp",
      title: "LFP Guide",
      referrerUrl: "https://www.google.com/search?q=lfp+monsoon+backup",
      openerEventId: "evt-search",
    });
    expect(journey.discoveryOrigin).toBe("search_query");
    expect(journey.searchQuery).toBe("lfp monsoon backup");

    const curated = curateForagingNoise([
      {
        id: "e-bounce",
        userId: "user-aarav",
        domain: "ads.example",
        url: "https://ads.example/pop",
        title: "Accidental Bounce",
        startedAt: "2026-12-24T09:00:00Z",
        endedAt: "2026-12-24T09:00:01Z",
        dwellMs: 800,
        highlights: [],
        prunedExcerpt: "",
        readingDepth: "skimmed",
        aiTrailSummary: "",
      },
      {
        id: "e-solar-1",
        userId: "user-aarav",
        domain: "solar.example",
        url: "https://solar.example/inverter?utm_source=newsletter",
        title: "Rooftop Solar Hybrid Inverter Guide",
        startedAt: "2026-12-24T09:01:00Z",
        endedAt: "2026-12-24T09:03:00Z",
        dwellMs: 15000,
        highlights: [],
        prunedExcerpt: "",
        readingDepth: "moderate",
        aiTrailSummary: "",
      },
      {
        id: "e-sourdough-1",
        userId: "user-aarav",
        domain: "baking.example",
        url: "https://baking.example/starter",
        title: "Country Sourdough Bulk Fermentation",
        startedAt: "2026-12-24T09:04:00Z",
        endedAt: "2026-12-24T09:06:00Z",
        dwellMs: 18000,
        highlights: [],
        prunedExcerpt: "",
        readingDepth: "deep",
        aiTrailSummary: "",
      },
    ]);

    expect(curated.droppedBounces).toBe(1);
    const segmented = segmentEventsByIntentCluster(curated.curated);
    expect(segmented).toHaveLength(2);
    expect(segmented[0].sessionIntentCluster).not.toBe(segmented[1].sessionIntentCluster);
  });

  it("renders S1 PopupApp with Wisdom Ribbon, Comb Organizer pre-fill, and <1s non-blocking save", async () => {
    render(<PopupApp />);

    await waitFor(() => {
      expect(screen.getByTestId("wisdom-ribbon")).toBeInTheDocument();
    });

    expect(screen.getAllByText(/Comb Organizer/i).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText(/Your User Insight/i), {
      target: { value: "8 kWh LFP covers our monsoon overnight loads easily." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Bookmark/i }));

    expect(
      screen.getByText(/Bookmark saved in <1s — extracting Knowledge Card in the background/i)
    ).toBeInTheDocument();
  });
});
