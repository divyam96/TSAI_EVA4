import React from "react";
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MockQueinbApiClient } from "@queinb/contracts";
import { HiveProvider } from "@/lib/hive-context";
import { PrivacySettingsView } from "@/features/governance/PrivacySettingsView";
import { HiveSnackbar } from "@/features/shell/HiveSnackbar";
import { ProjectWorkspaceView } from "@/features/shell/ProjectWorkspaceView";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  usePathname: () => "/projects/proj-family-solar",
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  pushMock.mockReset();
});

function renderWithHive(ui: React.ReactNode, initialUserId = "user-aarav") {
  const mockClient = new MockQueinbApiClient({
    initialUserId,
    streamDelayMs: 0,
  });
  return {
    mockClient,
    ...render(
      <HiveProvider client={mockClient}>
        {ui}
        <HiveSnackbar />
      </HiveProvider>
    ),
  };
}

describe("Module M4: Web Dashboard Surfaces S2–S8", () => {
  it("orders the 4 Project tabs strictly (Catch-Up Brief | Cards | Understanding | Wisdom Trace) and shows Catch Up button on Cards", async () => {
    renderWithHive(<ProjectWorkspaceView projectId="proj-family-solar" initialTab="cards" />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Family Rooftop Solar & Battery Plan/i })
      ).toBeInTheDocument();
    });

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      "Catch-Up Brief",
      "Cards",
      "Understanding",
      "Wisdom Trace",
    ]);

    // Prominent Catch Up button next to project title when viewing Cards
    expect(screen.getByRole("button", { name: /^Catch Up$/i })).toBeInTheDocument();
  });

  it("hides private Understanding & Wisdom Trace tabs and Your Position & Gaps for read-only Public visitors", async () => {
    renderWithHive(
      <ProjectWorkspaceView slug="beginner-urban-balcony-gardening-guide" />,
      "user-meera"
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Beginner Urban Balcony Gardening Guide/i })
      ).toBeInTheDocument();
    });

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(["Catch-Up Brief", "Cards"]);
    expect(screen.queryByText(/Your Position & Open Gaps/i)).not.toBeInTheDocument();
  });

  it("renders S7 Queen Bee Catch-Up Brief with claim contradictions and unranked member standings", async () => {
    renderWithHive(<ProjectWorkspaceView projectId="proj-family-solar" initialTab="catch-up" />);

    await waitFor(() => {
      expect(screen.getByText(/Where Each Member Stands/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId("claim-comparison-contradiction")).toBeInTheDocument();
    expect(screen.getByText(/Equal weight, never ranked/i)).toBeInTheDocument();
  });

  it("renders S3 Card Detail Drawer with distilled Three-Winds Local Wisdom on trail events", async () => {
    renderWithHive(<ProjectWorkspaceView projectId="proj-family-solar" initialTab="cards" />);

    await waitFor(() => {
      expect(screen.getAllByText(/Complete 5 kW Rooftop Solar Cost/i).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getAllByText(/Complete 5 kW Rooftop Solar Cost/i)[0]);

    await waitFor(() => {
      expect(
        screen.getByText(/Foraging Trail & Local Wisdom/i)
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Local Wisdom \(In the Moment\)/i).length).toBeGreaterThan(0);
  });

  it("supports S6 Understanding Calibration and S8 Wisdom Trace theme Dismiss + Undo & Promote to New Hive", async () => {
    renderWithHive(
      <ProjectWorkspaceView projectId="proj-family-solar" initialTab="understanding" />
    );

    await waitFor(() => {
      expect(screen.getByText(/Personal Understanding Overview/i)).toBeInTheDocument();
    });

    const confirmButtons = screen.getAllByRole("button", { name: /^Confirm$/i });
    fireEvent.click(confirmButtons[0]);

    await waitFor(() => {
      expect(screen.getAllByText(/confirmed by you/i).length).toBeGreaterThan(0);
    });

    // Switch to Wisdom Trace tab (S8)
    fireEvent.click(screen.getByRole("tab", { name: /Wisdom Trace/i }));

    await waitFor(() => {
      expect(screen.getByText(/Latent Wisdom Theme Constellation/i)).toBeInTheDocument();
    });

    expect(
      screen.getAllByText(/Building a self-reliant, low-waste home/i).length
    ).toBeGreaterThan(0);

    // Dismiss and Undo via snackbar
    const dismissButtons = screen.getAllByRole("button", { name: /Dismiss/i });
    fireEvent.click(dismissButtons[0]);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Undo/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Undo/i }));

    await waitFor(() => {
      expect(
        screen.getAllByText(/Building a self-reliant, low-waste home/i).length
      ).toBeGreaterThan(0);
    });

    // Promote to New Hive
    const promoteButtons = screen.getAllByRole("button", { name: /Promote to New Hive/i });
    fireEvent.click(promoteButtons[0]);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalled();
    });
  });

  it("renders S5 Guard-Bee Settings & Capture Coach with reversible Undo on learned adaptations", async () => {
    renderWithHive(<PrivacySettingsView />);

    await waitFor(() => {
      expect(screen.getByTestId("capture-coach-card")).toBeInTheDocument();
    });

    const undoButtons = screen.getAllByRole("button", { name: /^Undo$/i });
    expect(undoButtons.length).toBeGreaterThan(0);
    fireEvent.click(undoButtons[0]);

    await waitFor(() => {
      expect(screen.getAllByText(/Undone/i).length).toBeGreaterThan(0);
    });
  });
});
