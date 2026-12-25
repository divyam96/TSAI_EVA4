import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleApiV1Request } from "@/server/router";
import { resetServerStore } from "@/server/store";

async function callRoute(
  method: string,
  path: string,
  options?: { userId?: string; body?: unknown }
): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options?.userId) headers["x-queinb-user-id"] = options.userId;
  const req = new Request(`http://localhost:3003/api/v1/${path}`, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const [pathname] = path.split("?");
  const segments = pathname.split("/").filter(Boolean);
  return handleApiV1Request(req, segments);
}

async function readNdjsonLines(res: Response) {
  const text = await res.text();
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

describe("Module M2: Next.js API Router & NDJSON Agent Streaming", () => {
  beforeEach(() => {
    process.env.QUEINB_AI_MODE = "mock";
    resetServerStore();
  });

  it("switches personas via x-queinb-user-id header and enforces Private isolation", async () => {
    const aaravWs = await (await callRoute("GET", "workspace", { userId: "user-aarav" })).json();
    expect(aaravWs.currentUser.id).toBe("user-aarav");

    const priyaWs = await (await callRoute("GET", "workspace", { userId: "user-priya" })).json();
    expect(priyaWs.currentUser.id).toBe("user-priya");

    // Priya cannot see Aarav's Private card in proj-family-solar
    const priyaCards = await (
      await callRoute("GET", "projects/proj-family-solar/cards", { userId: "user-priya" })
    ).json();
    expect(
      priyaCards.cards.some(
        (c: { creatorId: string; visibility: string }) =>
          c.creatorId === "user-aarav" && c.visibility === "private"
      )
    ).toBe(false);
  });

  it("streams Queen Bee Catch-Up Brief as NDJSON and prints code5.py iteration logs to console", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const res = await callRoute("POST", "projects/proj-family-solar/catch-up/stream", {
      userId: "user-aarav",
    });
    expect(res.status).toBe(200);
    const lines = await readNdjsonLines(res);
    expect(lines.some((l) => l.type === "event" && l.event.stage === "progress")).toBe(true);
    const resultLine = lines.find((l) => l.type === "result");
    expect(resultLine).toBeDefined();
    expect(resultLine.data.claimComparisons.length).toBeGreaterThanOrEqual(1);
    expect(
      infoSpy.mock.calls.some((args) => String(args[0]).includes("--- Iteration 1/"))
    ).toBe(true);
    infoSpy.mockRestore();
  });

  it("supports cross-request Bookmark Delete + Restore and Wisdom Theme Dismiss + Undo", async () => {
    const createRes = await callRoute("POST", "bookmarks", {
      userId: "user-aarav",
      body: {
        url: "https://mnre.gov.in/solar/rooftop-net-metering-faq",
        title: "Rooftop Net Metering FAQ",
        userInsight: "Helpful breakdown of bi-directional meter fees.",
        themeId: "theme-home-energy",
        projectId: "proj-family-solar",
      },
    });
    const createdLines = await readNdjsonLines(createRes);
    const created = createdLines.find((l) => l.type === "result")?.data;
    expect(created.id).toBeTruthy();

    const delRes = await callRoute("DELETE", `bookmarks/${created.id}`, { userId: "user-aarav" });
    expect(delRes.status).toBe(200);

    const restoreRes = await callRoute("POST", `bookmarks/${created.id}/restore`, {
      userId: "user-aarav",
    });
    expect(restoreRes.status).toBe(200);

    // Dismiss and restore a Latent Wisdom Theme
    const traceBefore = await (
      await callRoute("GET", "projects/proj-family-solar/wisdom-trace", { userId: "user-aarav" })
    ).json();
    const targetThemeId = traceBefore.themes[0].id;
    const dismissRes = await callRoute("POST", "projects/proj-family-solar/wisdom-trace/mutate", {
      userId: "user-aarav",
      body: { themeId: targetThemeId, action: "dismiss" },
    });
    expect(dismissRes.status).toBe(200);

    const undoThemeRes = await callRoute("POST", "projects/proj-family-solar/wisdom-trace/restore", {
      userId: "user-aarav",
      body: { themeId: targetThemeId },
    });
    expect(undoThemeRes.status).toBe(200);
    const restoredTrace = await undoThemeRes.json();
    expect(restoredTrace.themes.some((t: { id: string }) => t.id === targetThemeId)).toBe(true);
  });

  it("blocks non-admin members from changing Project sharing settings (403 FORBIDDEN)", async () => {
    const res = await callRoute("PATCH", "projects/proj-family-solar/sharing", {
      userId: "user-priya",
      body: { visibility: "public" },
    });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe("FORBIDDEN");
  });

  it("creates a new Theme, Project, and Bookmark and returns the card in the new Project", async () => {
    const themeRes = await callRoute("POST", "themes", {
      userId: "user-aarav",
      body: { name: "Rainwater & Greywater" },
    });
    expect(themeRes.status).toBe(201);
    const theme = await themeRes.json();

    const projRes = await callRoute("POST", "projects", {
      userId: "user-aarav",
      body: {
        themeId: theme.id,
        name: "Monsoon Roof Filter",
        goal: "Filter first-flush roof water",
        visibility: "personal",
      },
    });
    expect(projRes.status).toBe(201);
    const proj = await projRes.json();

    const bmRes = await callRoute("POST", "bookmarks", {
      userId: "user-aarav",
      body: {
        url: "https://rainwaterharvesting.org/first-flush-diverter",
        title: "First-Flush Roof Diverter Sizing",
        userInsight: "Diverts first 2mm of roof dust cleanly.",
        themeId: theme.id,
        projectId: proj.id,
      },
    });
    expect(bmRes.status).toBe(200);
    const bmLines = await readNdjsonLines(bmRes);
    const saved = bmLines.find((l) => l.type === "result")?.data;
    expect(saved?.projectId).toBe(proj.id);

    const ws = await (await callRoute("GET", "workspace", { userId: "user-aarav" })).json();
    expect(ws.themes.some((t: { id: string }) => t.id === theme.id)).toBe(true);
    expect(ws.projects.some((p: { id: string }) => p.id === proj.id)).toBe(true);

    const cardsPayload = await (
      await callRoute("GET", `projects/${proj.id}/cards`, { userId: "user-aarav" })
    ).json();
    expect(cardsPayload.cards.some((c: { id: string }) => c.id === saved.id)).toBe(true);
  });
});
