import { beforeEach, describe, expect, it } from "vitest";
import { resetServerStore } from "@/server/store";
import { GET as getWorkspace } from "@/app/api/v1/workspace/route";
import { POST as createBookmark } from "@/app/api/v1/bookmarks/route";
import { DELETE as deleteBookmark, PATCH as updateBookmark } from "@/app/api/v1/bookmarks/[id]/route";
import { POST as restoreBookmark } from "@/app/api/v1/bookmarks/[id]/restore/route";
import { PATCH as updateCardField } from "@/app/api/v1/bookmarks/[id]/card-field/route";
import { POST as refreshProject } from "@/app/api/v1/projects/[id]/refresh/route";
import { GET as getUnderstanding } from "@/app/api/v1/projects/[id]/understanding/route";
import { POST as streamCatchUp } from "@/app/api/v1/projects/[id]/catch-up/stream/route";

async function readNdjsonLines(res: Response) {
  const raw = await res.text();
  return raw
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

describe("Module M2 — Next.js REST & NDJSON Streaming Route Handlers", () => {
  beforeEach(() => {
    resetServerStore();
  });

  it("switches worker persona via x-queinb-user-id header", async () => {
    const req = new Request("http://localhost:3002/api/v1/workspace", {
      headers: { "x-queinb-user-id": "user-arjun" },
    });
    const res = await getWorkspace(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.currentUser.id).toBe("user-arjun");
  });

  it("streams NDJSON events on bookmark creation and returns validated KnowledgeCard", async () => {
    const req = new Request("http://localhost:3002/api/v1/bookmarks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-queinb-user-id": "user-tenzin",
      },
      body: JSON.stringify({
        url: "https://arxiv.org/abs/2512.00999",
        title: "Hive Collective Memory via Pruned DOM Streams",
        userInsight: "Great reference for batched synergy refreshes.",
        themeId: "theme-collective-ai",
        projectId: "proj-hive-synthesis",
        highlights: ["Pruned sections reduce latency by 65%."],
        prunedExcerpt: "Attention-weighted DOM pruning cuts cloud token overhead.",
        readingDepth: "deep",
      }),
    });

    const res = await createBookmark(req);
    expect(res.status).toBe(200);
    const lines = await readNdjsonLines(res);
    expect(lines.some((l) => l.type === "event")).toBe(true);
    const finalLine = lines.find((l) => l.type === "result");
    expect(finalLine?.data.knowledgeCard.status).toBe("ready");
    expect(finalLine?.data.visibility).toBe("project_level");
  });

  it("preserves pinned AI fields across NDJSON project-wide refresh and supports cross-request Delete + Undo", async () => {
    const pinReq = new Request("http://localhost:3002/api/v1/bookmarks/bm-streaming-json/card-field", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-queinb-user-id": "user-tenzin",
      },
      body: JSON.stringify({
        field: "aiSummary",
        value: "Pinned custom summary protected from project refresh.",
      }),
    });
    const pinRes = await updateCardField(pinReq, { params: Promise.resolve({ id: "bm-streaming-json" }) });
    expect(pinRes.status).toBe(200);

    const refReq = new Request("http://localhost:3002/api/v1/projects/proj-hive-synthesis/refresh", {
      method: "POST",
      headers: { "x-queinb-user-id": "user-tenzin" },
    });
    const refRes = await refreshProject(refReq, { params: Promise.resolve({ id: "proj-hive-synthesis" }) });
    const lines = await readNdjsonLines(refRes);
    const result = lines.find((l) => l.type === "result");
    const updatedCard = result.data.cards.find((c: { id: string }) => c.id === "bm-streaming-json");
    expect(updatedCard.knowledgeCard.pagePart.aiSummary).toBe(
      "Pinned custom summary protected from project refresh."
    );

    // Delete in Request 1, Restore (Undo) in Request 2
    const delReq = new Request("http://localhost:3002/api/v1/bookmarks/bm-personal-mandala", {
      method: "DELETE",
      headers: { "x-queinb-user-id": "user-tenzin" },
    });
    const delRes = await deleteBookmark(delReq, { params: Promise.resolve({ id: "bm-personal-mandala" }) });
    expect(delRes.status).toBe(200);

    const undoReq = new Request("http://localhost:3002/api/v1/bookmarks/bm-personal-mandala/restore", {
      method: "POST",
      headers: { "x-queinb-user-id": "user-tenzin" },
    });
    const undoRes = await restoreBookmark(undoReq, { params: Promise.resolve({ id: "bm-personal-mandala" }) });
    expect(undoRes.status).toBe(200);
    const restored = await undoRes.json();
    expect(restored.id).toBe("bm-personal-mandala");
  });

  it("enforces RBAC 403 boundaries and excludes Private cards from streamed Catch-Up Briefs", async () => {
    // Maya cannot edit Tenzin's bookmark
    const editReq = new Request("http://localhost:3002/api/v1/bookmarks/bm-pruning", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-queinb-user-id": "user-maya",
      },
      body: JSON.stringify({ userInsight: "Not allowed" }),
    });
    const editRes = await updateBookmark(editReq, { params: Promise.resolve({ id: "bm-pruning" }) });
    expect(editRes.status).toBe(403);

    // Public non-member visitor blocked from private Understanding Tab
    const uReq = new Request("http://localhost:3002/api/v1/projects/proj-public-pollinators/understanding", {
      headers: { "x-queinb-user-id": "user-visitor" },
    });
    const uRes = await getUnderstanding(uReq, { params: Promise.resolve({ id: "proj-public-pollinators" }) });
    expect(uRes.status).toBe(403);

    // Streamed Catch-Up Brief never includes Tenzin's Private diary card
    const briefReq = new Request("http://localhost:3002/api/v1/projects/proj-hive-synthesis/catch-up/stream", {
      method: "POST",
      headers: { "x-queinb-user-id": "user-arjun" },
    });
    const briefRes = await streamCatchUp(briefReq, { params: Promise.resolve({ id: "proj-hive-synthesis" }) });
    const lines = await readNdjsonLines(briefRes);
    const finalBrief = lines.find((l) => l.type === "result")?.data;
    expect(finalBrief.sourceCardCount).toBe(4);
    expect(
      finalBrief.readingPath.some((s: { bookmarkId: string }) => s.bookmarkId === "bm-tenzin-private-diary")
    ).toBe(false);
  });
});
