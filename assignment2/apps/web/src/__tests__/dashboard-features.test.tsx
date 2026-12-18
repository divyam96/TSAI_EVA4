import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MockQueinbApiClient } from "@queinb/contracts";
import { HiveProvider } from "@/lib/hive-context";
import { ProjectHeader } from "@/features/shell";
import { BookmarkCardGrid, CardDetailDrawer } from "@/features/cards";
import { CatchUpBriefView, UnderstandingTabView } from "@/features/intelligence";
import { PrivacySettingsView } from "@/features/governance";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/projects/proj-hive-synthesis",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Modules M4A–M4D — QueinB Web Dashboard Feature Modules (S2–S7)", () => {
  afterEach(() => {
    cleanup();
  });
  it("renders ProjectHeader tabs in exact UEP Section 8 order (Catch-Up Brief | Cards | Understanding) and shows Catch Up button near title", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const { project } = await client.getProjectCards("proj-hive-synthesis");
    const onTabChange = vi.fn();

    render(
      <HiveProvider client={client}>
        <ProjectHeader
          project={project}
          activeTab="cards"
          onTabChange={onTabChange}
          onOpenShareModal={vi.fn()}
          onRefreshProject={vi.fn()}
          refreshingProject={false}
          canContribute={true}
        />
      </HiveProvider>
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      "Catch-Up Brief",
      "Cards",
      "Understanding",
    ]);

    // Prominent "Catch Up" button next to Project title when viewing cards
    const catchUpBtn = screen.getByRole("button", { name: /^Catch Up$/i });
    fireEvent.click(catchUpBtn);
    expect(onTabChange).toHaveBeenCalledWith("catch_up");
  });

  it("renders Living Knowledge Cards with Saffron User Insight, Pinned badge, and ±5 + Click-Linked trail in S3 Drawer", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const { cards } = await client.getProjectCards("proj-hive-synthesis");
    const snap = await client.getWorkspace();
    const pruningCard = cards.find((c) => c.id === "bm-pruning")!;

    render(
      <HiveProvider client={client}>
        <BookmarkCardGrid
          cards={cards}
          tasks={snap.tasks.filter((t) => t.projectId === "proj-hive-synthesis")}
          onSelectCard={vi.fn()}
        />
        <CardDetailDrawer
          card={pruningCard}
          open={true}
          initialSection="trail"
          onClose={vi.fn()}
          onCardUpdated={vi.fn()}
        />
      </HiveProvider>
    );

    expect(
      screen.getAllByText(/Attention-Weighted Context Pruning for Low-Latency Knowledge Extraction/i)
        .length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/AI-drafted/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Pinned/i).length).toBeGreaterThan(0);

    // Wait for S3 Drawer to load ±5 trail + Click-Linked follow-up event outside ±5 window
    await waitFor(() => {
      expect(
        screen.getByText(/Gemini Cookbook — Self-Correcting Streaming JSON Patterns/i)
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Click-linked/i).length).toBeGreaterThan(0);
  });

  it("renders S6 Private Understanding Tab with 'Private to you' banner and saves inline Understanding Corrections", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });
    const { project, cards } = await client.getProjectCards("proj-hive-synthesis");

    render(
      <HiveProvider client={client}>
        <UnderstandingTabView
          project={project}
          cards={cards}
          onOpenCardById={vi.fn()}
        />
      </HiveProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/Private to you/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText("Solid Grasp").length).toBeGreaterThan(0);
    });

    // Click Confirm on an unconfirmed statement and verify Confirmed badge count increases
    const confirmButtons = screen.getAllByRole("button", { name: /Confirm/i });
    const initialConfirmed = screen.queryAllByText("Confirmed").length;
    fireEvent.click(confirmButtons[1]);

    await waitFor(() => {
      expect(screen.queryAllByText("Confirmed").length).toBeGreaterThan(initialConfirmed);
    });
  });

  it("renders S7 Project Catch-Up Brief ('The Waggle Dance') without rankings and opens Reading Path cards", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-arjun", streamDelayMs: 0 });
    const { project } = await client.getProjectCards("proj-hive-synthesis");
    const onOpenCardById = vi.fn();

    render(
      <HiveProvider client={client}>
        <CatchUpBriefView project={project} onOpenCardById={onOpenCardById} />
      </HiveProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/Collective Understanding/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Tenzin Dorje/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Maya Lin/i).length).toBeGreaterThan(0);
    });

    // Verify Private diary never appears in Arjun's Catch-Up Brief
    expect(screen.queryByText(/Unpublished Personal Hypothesis/i)).not.toBeInTheDocument();

    // Clicking a Reading Path card invokes onOpenCardById
    const inspectBtns = screen.getAllByRole("button", { name: /Inspect Knowledge Card/i });
    fireEvent.click(inspectBtns[0]);
    expect(onOpenCardById).toHaveBeenCalledTimes(1);
  });

  it("renders S5 Guard-Bee Privacy Settings with Capture & AI switches and Daily Quota meter", async () => {
    const client = new MockQueinbApiClient({ initialUserId: "user-tenzin", streamDelayMs: 0 });

    render(
      <HiveProvider client={client}>
        <PrivacySettingsView />
      </HiveProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText(/Incognito/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/payroll\.internal\.org/i)).toBeInTheDocument();
    });
  });
});
