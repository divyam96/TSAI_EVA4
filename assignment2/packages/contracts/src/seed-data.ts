import {
  BookmarkEntry,
  BrowsingEvent,
  KnowledgeCard,
  PrivacySettings,
  Project,
  ProjectCatchUpBrief,
  ProjectMember,
  Task,
  Theme,
  UnderstandingTab,
  UserProfile,
} from "./domain.js";

export interface SeedDatabase {
  users: UserProfile[];
  themes: Theme[];
  projects: Project[];
  members: ProjectMember[];
  tasks: Task[];
  events: BrowsingEvent[];
  bookmarks: BookmarkEntry[];
  knowledgeCards: Record<string, KnowledgeCard>;
  understandingTabs: Record<string, UnderstandingTab>; // key: `${userId}::${projectId}`
  catchUpBriefs: Record<string, ProjectCatchUpBrief>;
  privacyByUser: Record<string, PrivacySettings>;
}

export function createInitialSeedDatabase(): SeedDatabase {
  const users: UserProfile[] = [
    {
      id: "user-tenzin",
      email: "tenzin@hive.research",
      displayName: "Tenzin Dorje",
      avatarInitials: "TD",
      tagline: "Lead Researcher · Attention Pruning & Hive Systems",
    },
    {
      id: "user-maya",
      email: "maya@hive.research",
      displayName: "Maya Lin",
      avatarInitials: "ML",
      tagline: "Systems Collaborator · Embeddings & Concept Drift",
    },
    {
      id: "user-arjun",
      email: "arjun@hive.research",
      displayName: "Arjun Rao",
      avatarInitials: "AR",
      tagline: "New Hive Member · Catching Up on Field Architecture",
    },
    {
      id: "user-visitor",
      email: "kiran@open-atlas.org",
      displayName: "Kiran Sharma",
      avatarInitials: "KS",
      tagline: "External Reader · Exploring Public Hives",
    },
  ];

  const themes: Theme[] = [
    {
      id: "theme-collective-ai",
      ownerId: "user-tenzin",
      name: "Collective Intelligence & Hive AI",
      createdAt: "2026-12-10T09:00:00.000Z",
    },
    {
      id: "theme-ecology",
      ownerId: "user-tenzin",
      name: "Himalayan Pollinator Field Studies",
      createdAt: "2026-12-11T10:30:00.000Z",
    },
  ];

  const projects: Project[] = [
    {
      id: "proj-hive-synthesis",
      themeId: "theme-collective-ai",
      name: "Attention-Weighted Hive Synthesis",
      slug: "attention-weighted-hive-synthesis",
      goal: "Design an on-device attention pruning and living Knowledge Card pipeline at ₹0 prototype cost.",
      visibility: "private_group",
      createdBy: "user-tenzin",
      memberCount: 3,
      lastRefreshedAt: "2026-12-18T10:15:00.000Z",
      createdAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: "proj-personal-pecha",
      themeId: "theme-collective-ai",
      name: "Personal Contemplative Reading Notes",
      slug: "personal-contemplative-reading-notes",
      goal: "Private study notes on Tibetan memory systems, mandala spatial recall, and calm interfaces.",
      visibility: "personal",
      createdBy: "user-tenzin",
      memberCount: 1,
      lastRefreshedAt: "2026-12-17T18:40:00.000Z",
      createdAt: "2026-12-12T08:00:00.000Z",
    },
    {
      id: "proj-public-pollinators",
      themeId: "theme-ecology",
      name: "Open Himalayan Apis Cerana Atlas",
      slug: "open-himalayan-apis-cerana-atlas",
      goal: "Public research archive on high-altitude Apis cerana foraging dances and nectar sharing.",
      visibility: "public",
      createdBy: "user-tenzin",
      memberCount: 2,
      lastRefreshedAt: "2026-12-18T08:20:00.000Z",
      createdAt: "2026-12-11T11:00:00.000Z",
    },
  ];

  const members: ProjectMember[] = [
    {
      id: "mem-1",
      projectId: "proj-hive-synthesis",
      userId: "user-tenzin",
      email: "tenzin@hive.research",
      displayName: "Tenzin Dorje",
      avatarInitials: "TD",
      role: "admin",
      invitedAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: "mem-2",
      projectId: "proj-hive-synthesis",
      userId: "user-maya",
      email: "maya@hive.research",
      displayName: "Maya Lin",
      avatarInitials: "ML",
      role: "member",
      invitedAt: "2026-12-10T11:00:00.000Z",
    },
    {
      id: "mem-3",
      projectId: "proj-hive-synthesis",
      userId: "user-arjun",
      email: "arjun@hive.research",
      displayName: "Arjun Rao",
      avatarInitials: "AR",
      role: "member",
      invitedAt: "2026-12-16T14:00:00.000Z",
    },
    {
      id: "mem-4",
      projectId: "proj-personal-pecha",
      userId: "user-tenzin",
      email: "tenzin@hive.research",
      displayName: "Tenzin Dorje",
      avatarInitials: "TD",
      role: "admin",
      invitedAt: "2026-12-12T08:00:00.000Z",
    },
    {
      id: "mem-5",
      projectId: "proj-public-pollinators",
      userId: "user-tenzin",
      email: "tenzin@hive.research",
      displayName: "Tenzin Dorje",
      avatarInitials: "TD",
      role: "admin",
      invitedAt: "2026-12-11T11:00:00.000Z",
    },
    {
      id: "mem-6",
      projectId: "proj-public-pollinators",
      userId: "user-maya",
      email: "maya@hive.research",
      displayName: "Maya Lin",
      avatarInitials: "ML",
      role: "member",
      invitedAt: "2026-12-12T09:00:00.000Z",
    },
  ];

  const tasks: Task[] = [
    {
      id: "task-pruning",
      projectId: "proj-hive-synthesis",
      name: "On-Device Attention Pruning",
      createdAt: "2026-12-10T09:30:00.000Z",
    },
    {
      id: "task-streaming-json",
      projectId: "proj-hive-synthesis",
      name: "Streaming JSON Validation",
      createdAt: "2026-12-11T09:30:00.000Z",
    },
    {
      id: "task-embeddings",
      projectId: "proj-hive-synthesis",
      name: "Matryoshka 768d Concept Map",
      createdAt: "2026-12-12T09:30:00.000Z",
    },
    {
      id: "task-waggle-field",
      projectId: "proj-public-pollinators",
      name: "Waggle Dance Acoustics",
      createdAt: "2026-12-12T10:00:00.000Z",
    },
  ];

  // Rich foraging trail around Tenzin's bookmarks (includes ±5 events + click-linked event outside ±5)
  const events: BrowsingEvent[] = [
    {
      id: "evt-t1",
      userId: "user-tenzin",
      domain: "developer.chrome.com",
      url: "https://developer.chrome.com/docs/ai/built-in",
      title: "Chrome Built-in AI & Gemini Nano Prompt API",
      startedAt: "2026-12-15T09:00:00.000Z",
      endedAt: "2026-12-15T09:03:20.000Z",
      dwellMs: 200000,
      highlights: ["On-device summarization keeps raw DOM telemetry local to the browser."],
      prunedExcerpt: "Chrome Built-in AI executes local summarization without cloud round-trips.",
      readingDepth: "deep",
      sectionSummary: { deepReadSections: 3, skimmedSections: 2, skippedSections: 1, prunedRatio: 0.64 },
      aiTrailSummary: "Deep-read Chrome's local Gemini Nano API docs for zero-cost on-device DOM filtering (3m 20s).",
    },
    {
      id: "evt-t2",
      userId: "user-tenzin",
      domain: "w3c.github.io",
      url: "https://w3c.github.io/intersection-observer/",
      title: "Intersection Observer Viewport Dwell Tracking",
      startedAt: "2026-12-15T09:03:30.000Z",
      endedAt: "2026-12-15T09:05:10.000Z",
      dwellMs: 100000,
      highlights: [],
      prunedExcerpt: "Viewport intersection thresholds allow low-overhead section visibility measurement.",
      readingDepth: "moderate",
      aiTrailSummary: "Checked IntersectionObserver thresholds for tracking paragraph dwell time (1m 40s).",
    },
    {
      id: "evt-t3",
      userId: "user-tenzin",
      domain: "dl.acm.org",
      url: "https://dl.acm.org/doi/10.1145/attention-reading-2025",
      title: "Implicit Reading Attention Signals in Collaborative Web Sensemaking",
      startedAt: "2026-12-15T09:05:20.000Z",
      endedAt: "2026-12-15T09:07:50.000Z",
      dwellMs: 150000,
      highlights: ["Cursor hover + viewport dwell predicts passage recall 2.4x better than raw tab open time."],
      prunedExcerpt: "Combining active tab focus with passage dwell distinguishes deep reading from tab hoarding.",
      readingDepth: "deep",
      aiTrailSummary: "Highlighted empirical findings showing passage dwell predicts recall 2.4x over tab time (2m 30s).",
    },
    {
      id: "evt-t4",
      userId: "user-tenzin",
      domain: "arxiv.org",
      url: "https://arxiv.org/abs/2504.11820",
      title: "Attention-Weighted Context Pruning for Low-Latency Knowledge Extraction",
      startedAt: "2026-12-15T09:08:00.000Z",
      endedAt: "2026-12-15T09:13:40.000Z",
      dwellMs: 340000,
      highlights: [
        "Sending highlighted passages + deep-read sections in full and headings for skimmed sections reduces input tokens by 68%.",
        "Two-layer URL + content-hash caching decouples immutable page claims from personalized takeaways.",
      ],
      prunedExcerpt:
        "Attention-weighted pruning retains user-attended paragraphs verbatim while collapsing skimmed boilerplate into section headers.",
      readingDepth: "deep",
      sectionSummary: { deepReadSections: 5, skimmedSections: 3, skippedSections: 2, prunedRatio: 0.68 },
      clickSourceEventId: "evt-t3",
      aiTrailSummary: "Anchor deep read (5m 40s): bookmarked core 68% token-saving attention pruning paper.",
    },
    {
      id: "evt-t5",
      userId: "user-tenzin",
      domain: "ai.google.dev",
      url: "https://ai.google.dev/gemini-api/docs/structured-output",
      title: "Gemini API Structured Outputs & Streaming JSON Schemas",
      startedAt: "2026-12-15T09:14:00.000Z",
      endedAt: "2026-12-15T09:16:30.000Z",
      dwellMs: 150000,
      highlights: ["response_mime_type='application/json' paired with Pydantic schemas enforces strict output structure."],
      prunedExcerpt: "Streaming structured output emits incremental chunks that must be accumulated and validated.",
      readingDepth: "deep",
      clickSourceEventId: "evt-t4",
      aiTrailSummary: "Verified Gemini structured JSON streaming rules and Pydantic schema enforcement (2m 30s).",
    },
    {
      id: "evt-t6",
      userId: "user-tenzin",
      domain: "docs.pydantic.dev",
      url: "https://docs.pydantic.dev/latest/concepts/json/",
      title: "Pydantic v2 JSON Validation & Field Error Locations",
      startedAt: "2026-12-15T09:16:40.000Z",
      endedAt: "2026-12-15T09:18:00.000Z",
      dwellMs: 80000,
      highlights: [],
      prunedExcerpt: "ValidationError.errors() reports exact loc tuples for automated self-correction prompts.",
      readingDepth: "skimmed",
      aiTrailSummary: "Skimmed Pydantic v2 error loc formatting for JSON repair prompts (1m 20s).",
    },
    {
      id: "evt-t7",
      userId: "user-tenzin",
      domain: "python.org",
      url: "https://docs.python.org/3/library/json.html",
      title: "Python json.JSONDecodeError Line & Column Diagnostics",
      startedAt: "2026-12-15T09:19:00.000Z",
      endedAt: "2026-12-15T09:20:10.000Z",
      dwellMs: 70000,
      highlights: [],
      prunedExcerpt: "JSONDecodeError exposes lineno, colno, and pos attributes.",
      readingDepth: "skimmed",
      aiTrailSummary: "Checked Python JSONDecodeError lineno/colno attributes (1m 10s).",
    },
    {
      id: "evt-t8",
      userId: "user-tenzin",
      domain: "m3.material.io",
      url: "https://m3.material.io/styles/color/system/overview",
      title: "Material Design 3 Tonal Palettes & Contrast Roles",
      startedAt: "2026-12-15T09:22:00.000Z",
      endedAt: "2026-12-15T09:24:00.000Z",
      dwellMs: 120000,
      highlights: [],
      prunedExcerpt: "Container and onContainer pairs guarantee readable status chips.",
      readingDepth: "moderate",
      aiTrailSummary: "Reviewed M3 tonal container contrast pairings for Saffron Hive badges (2m 00s).",
    },
    {
      id: "evt-t9",
      userId: "user-tenzin",
      domain: "developer.mozilla.org",
      url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-live",
      title: "ARIA Live Regions for Progressive Streaming Content",
      startedAt: "2026-12-15T09:25:00.000Z",
      endedAt: "2026-12-15T09:26:30.000Z",
      dwellMs: 90000,
      highlights: [],
      prunedExcerpt: "aria-live='polite' announces settled AI sections without interrupting screen readers.",
      readingDepth: "moderate",
      aiTrailSummary: "Checked aria-live='polite' guidance for streaming Knowledge Cards (1m 30s).",
    },
    {
      id: "evt-t10",
      userId: "user-tenzin",
      domain: "nextjs.org",
      url: "https://nextjs.org/docs/app/building-your-application/routing/route-handlers#streaming",
      title: "Next.js App Router ReadableStream NDJSON Responses",
      startedAt: "2026-12-15T09:27:00.000Z",
      endedAt: "2026-12-15T09:29:00.000Z",
      dwellMs: 120000,
      highlights: [],
      prunedExcerpt: "Route Handlers stream progressive chunks over HTTP ReadableStream.",
      readingDepth: "moderate",
      aiTrailSummary: "Reviewed Next.js ReadableStream route handlers for progressive JSON delivery (2m 00s).",
    },
    // Click-linked follow-up 7 steps after anchor (outside +5 window, demonstrating Click-Link capture & Browse Later!)
    {
      id: "evt-t-click-deep",
      userId: "user-tenzin",
      domain: "github.com",
      url: "https://github.com/google-gemini/cookbook/blob/main/quickstarts/JSON_mode.ipynb",
      title: "Gemini Cookbook — Self-Correcting Streaming JSON Patterns",
      startedAt: "2026-12-15T11:45:00.000Z",
      endedAt: "2026-12-15T11:49:10.000Z",
      dwellMs: 250000,
      highlights: ["Feed line/column caret diagnostics back on retry to recover from truncated JSON streams."],
      prunedExcerpt: "Code-frame diagnostics guide deterministic schema repair within 1 retry.",
      readingDepth: "deep",
      clickSourceEventId: "evt-t4",
      aiTrailSummary: "Click-linked follow-up (4m 10s): tested caret-based JSON repair loop from the arXiv paper's appendix.",
    },
    // Maya's events
    {
      id: "evt-m1",
      userId: "user-maya",
      domain: "arxiv.org",
      url: "https://arxiv.org/abs/2405.14002",
      title: "Matryoshka Representation Learning for Compact 768-Dim Concept Maps",
      startedAt: "2026-12-16T10:10:00.000Z",
      endedAt: "2026-12-16T10:16:00.000Z",
      dwellMs: 360000,
      highlights: ["Truncating gemini-embedding-001 to 768 dimensions preserves 99.1% retrieval recall at half the storage."],
      prunedExcerpt: "Matryoshka embeddings allow lightweight incremental concept weighting per project.",
      readingDepth: "deep",
      aiTrailSummary: "Deep-read Matryoshka 768d embedding trade-offs for per-project concept memory (6m 00s).",
    },
    // Arjun's event
    {
      id: "evt-a1",
      userId: "user-arjun",
      domain: "developer.chrome.com",
      url: "https://developer.chrome.com/docs/extensions/develop/concepts/service-workers",
      title: "Manifest V3 Service Worker Lifecycle & Event Partitioning",
      startedAt: "2026-12-17T15:00:00.000Z",
      endedAt: "2026-12-17T15:02:30.000Z",
      dwellMs: 150000,
      highlights: ["Persist active tab partition timestamps in chrome.storage.local across worker sleep."],
      prunedExcerpt: "MV3 service workers terminate when idle and resume on tab/alarm events.",
      readingDepth: "moderate",
      aiTrailSummary: "Reviewed MV3 service worker persistence for continuous website time partitioning (2m 30s).",
    },
    // Public pollinator project event
    {
      id: "evt-pub-1",
      userId: "user-tenzin",
      domain: "nature.com",
      url: "https://www.nature.com/articles/apiculture-himalaya-waggle",
      title: "Dialect Calibration in High-Altitude Apis Cerana Waggle Dances",
      startedAt: "2026-12-14T07:30:00.000Z",
      endedAt: "2026-12-14T07:36:00.000Z",
      dwellMs: 360000,
      highlights: ["Foragers encode both nectar richness and wind-adjusted flight effort for waiting hive mates."],
      prunedExcerpt: "Collective hive foraging succeeds because waggle dances communicate actionable path priorities, not individual bee rankings.",
      readingDepth: "deep",
      aiTrailSummary: "Deep-read Himalayan Apis cerana waggle-dance foraging coordination study (6m 00s).",
    },
  ];

  const bookmarks: BookmarkEntry[] = [
    {
      id: "bm-pruning",
      creatorId: "user-tenzin",
      creatorName: "Tenzin Dorje",
      creatorInitials: "TD",
      url: "https://arxiv.org/abs/2504.11820",
      domain: "arxiv.org",
      title: "Attention-Weighted Context Pruning for Low-Latency Knowledge Extraction",
      userInsight:
        "Core blueprint for our guard-bee + pruner pipeline: keep highlighted & deep-read sections verbatim, collapse skimmed DOM to headings, and split Page Part from Personal Part.",
      visibility: "project_level",
      themeId: "theme-collective-ai",
      projectId: "proj-hive-synthesis",
      taskId: "task-pruning",
      anchorEventId: "evt-t4",
      createdAt: "2026-12-15T09:13:45.000Z",
      updatedAt: "2026-12-18T10:15:00.000Z",
    },
    {
      id: "bm-streaming-json",
      creatorId: "user-tenzin",
      creatorName: "Tenzin Dorje",
      creatorInitials: "TD",
      url: "https://ai.google.dev/gemini-api/docs/structured-output",
      domain: "ai.google.dev",
      title: "Gemini API Structured Outputs & Self-Correcting Streaming JSON",
      userInsight:
        "Pair Gemini Flash for high-frequency card refreshes with Gemini 4 Hydrogen for project-level synthesis; validate every streamed JSON payload with Pydantic before rendering.",
      visibility: "project_level",
      themeId: "theme-collective-ai",
      projectId: "proj-hive-synthesis",
      taskId: "task-streaming-json",
      anchorEventId: "evt-t5",
      createdAt: "2026-12-15T09:16:35.000Z",
      updatedAt: "2026-12-18T10:15:00.000Z",
    },
    {
      id: "bm-tenzin-private-diary",
      creatorId: "user-tenzin",
      creatorName: "Tenzin Dorje",
      creatorInitials: "TD",
      url: "https://journal.contemplative-hci.org/secret-draft-notes",
      domain: "journal.contemplative-hci.org",
      title: "Unpublished Personal Hypothesis on Mindful Browsing Cadence",
      userInsight:
        "PRIVATE NOTE: My early rough reflections on monastic debate loops — keep private until I validate the experiment next month.",
      visibility: "private",
      themeId: "theme-collective-ai",
      projectId: "proj-hive-synthesis",
      taskId: null,
      anchorEventId: null,
      createdAt: "2026-12-16T21:10:00.000Z",
      updatedAt: "2026-12-16T21:10:00.000Z",
    },
    {
      id: "bm-maya-embeddings",
      creatorId: "user-maya",
      creatorName: "Maya Lin",
      creatorInitials: "ML",
      url: "https://arxiv.org/abs/2405.14002",
      domain: "arxiv.org",
      title: "Matryoshka Representation Learning for Compact 768-Dim Concept Maps",
      userInsight:
        "Using gemini-embedding-001 sliced to 768 dims lets us update each member's understanding incrementally per card refresh without re-embedding full browsing history.",
      visibility: "project_level",
      themeId: "theme-collective-ai",
      projectId: "proj-hive-synthesis",
      taskId: "task-embeddings",
      anchorEventId: "evt-m1",
      createdAt: "2026-12-16T10:16:15.000Z",
      updatedAt: "2026-12-18T10:15:00.000Z",
    },
    {
      id: "bm-arjun-mv3",
      creatorId: "user-arjun",
      creatorName: "Arjun Rao",
      creatorInitials: "AR",
      url: "https://developer.chrome.com/docs/extensions/develop/concepts/service-workers",
      domain: "developer.chrome.com",
      title: "Manifest V3 Service Worker Lifecycle & Event Partitioning",
      userInsight:
        "Mapped out how MV3 service workers wake on tab transitions so continuous time-interval partitioning never drops events.",
      visibility: "project_level",
      themeId: "theme-collective-ai",
      projectId: "proj-hive-synthesis",
      taskId: "task-pruning",
      anchorEventId: "evt-a1",
      createdAt: "2026-12-17T15:03:00.000Z",
      updatedAt: "2026-12-17T15:05:00.000Z",
    },
    {
      id: "bm-personal-mandala",
      creatorId: "user-tenzin",
      creatorName: "Tenzin Dorje",
      creatorInitials: "TD",
      url: "https://rubinmuseum.org/mandala-spatial-memory-architecture",
      domain: "rubinmuseum.org",
      title: "Mandala Spatial Architecture & Concentric Knowledge Synthesis",
      userInsight:
        "Inspired placing Collective Understanding at the centre of the Catch-Up Brief surrounded by equal-weight worker contributions.",
      visibility: "private",
      themeId: "theme-collective-ai",
      projectId: "proj-personal-pecha",
      taskId: null,
      anchorEventId: null,
      createdAt: "2026-12-13T19:00:00.000Z",
      updatedAt: "2026-12-17T18:40:00.000Z",
    },
    {
      id: "bm-public-waggle",
      creatorId: "user-tenzin",
      creatorName: "Tenzin Dorje",
      creatorInitials: "TD",
      url: "https://www.nature.com/articles/apiculture-himalaya-waggle",
      domain: "nature.com",
      title: "Dialect Calibration in High-Altitude Apis Cerana Waggle Dances",
      userInsight:
        "Beautiful naturalist proof that the waggle dance directs teammates to high-value flowers without supervising or ranking individual foragers.",
      visibility: "project_level",
      themeId: "theme-ecology",
      projectId: "proj-public-pollinators",
      taskId: "task-waggle-field",
      anchorEventId: "evt-pub-1",
      createdAt: "2026-12-14T07:37:00.000Z",
      updatedAt: "2026-12-18T08:20:00.000Z",
    },
  ];

  const knowledgeCards: Record<string, KnowledgeCard> = {
    "bm-pruning": {
      bookmarkId: "bm-pruning",
      pagePart: {
        aiSummary:
          "Demonstrates that pruning webpage DOM using section-level dwell and user highlights cuts LLM input tokens by 68% while improving factual precision. Introduces a two-layer cache separating immutable page claims from personalized reader overlays.",
        keyClaims: [
          "Full text for highlighted/deep-read sections plus headings for skimmed sections cuts token usage by 68%.",
          "URL + content-hash deduplication computes base page extractions once across an entire research team.",
          "Raw cursor and scroll telemetry can stay 100% local in the browser without degrading cloud synthesis.",
        ],
        contentHash: "sha256:2504-11820-v1",
      },
      personalPart: {
        personalTakeaways: [
          "Run Attention-Weighted Context Pruning inside the Chrome extension before calling our Python Gemini Flash pipeline.",
          "Pinned takeaway: Never transmit raw scroll/cursor coordinates off-device — send only pruned section text.",
        ],
        concepts: [
          { name: "Attention-Weighted Pruning", weight: 0.96 },
          { name: "URL Content-Hash Caching", weight: 0.88 },
          { name: "On-Device Privacy Boundary", weight: 0.92 },
        ],
        readingDepth: "deep",
        connections: [
          "Feeds clean, low-token context directly into Gemini Structured Streaming JSON validation.",
          "Pairs with Arjun's MV3 service-worker partitioner for capturing dwell intervals reliably.",
        ],
      },
      pinnedFields: ["personalTakeaways"],
      status: "ready",
      lastUpdatedAt: "2026-12-18T10:15:00.000Z",
    },
    "bm-streaming-json": {
      bookmarkId: "bm-streaming-json",
      pagePart: {
        aiSummary:
          "Documents how Gemini's response_mime_type='application/json' and Pydantic response_schema enforce deterministic JSON generation during token streaming, and how post-stream validation catches truncated or malformed payloads.",
        keyClaims: [
          "Streaming chunks arrive as partial text fragments and must be validated before rendering UI state.",
          "Feeding exact line/column syntax frames or Pydantic field paths back to the model repairs broken JSON within 1–2 retries.",
          "Exponential backoff on HTTP 503/429 keeps free-tier prototype workloads resilient.",
        ],
        contentHash: "sha256:gemini-structured-json-v2",
      },
      personalPart: {
        personalTakeaways: [
          "Use Gemini Flash for Knowledge Cards and batched project refreshes; reserve Gemini 4 Hydrogen for Understanding Tab and Catch-Up Briefs.",
          "Hide raw JSON chunks behind a calm warm-parchment shimmer and reveal sections as validated fields complete.",
        ],
        concepts: [
          { name: "Streaming JSON Validation", weight: 0.94 },
          { name: "Self-Correcting Repair Loop", weight: 0.89 },
          { name: "Flash vs Hydrogen Split", weight: 0.85 },
        ],
        readingDepth: "deep",
        connections: [
          "Validates pruned payloads produced by Attention-Weighted Context Pruning.",
          "Ensures Maya's 768-dim concept weights never ingest malformed concept tags.",
        ],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-18T10:15:00.000Z",
    },
    "bm-tenzin-private-diary": {
      bookmarkId: "bm-tenzin-private-diary",
      pagePart: {
        aiSummary:
          "Exploratory draft comparing Tibetan monastic courtyard debate cadences with asynchronous research annotation loops.",
        keyClaims: [
          "Structured claim-challenge-refinement cycles sharpen personal mental models before group sharing.",
        ],
        contentHash: "sha256:private-monastic-draft",
      },
      personalPart: {
        personalTakeaways: [
          "Keep strictly Private while testing whether Understanding Tab dispute/rewrite buttons mimic debate refinement.",
        ],
        concepts: [{ name: "Contemplative Debate Loops", weight: 0.79 }],
        readingDepth: "moderate",
        connections: ["Private exploration — excluded from Project Catch-Up Brief."],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-16T21:11:00.000Z",
    },
    "bm-maya-embeddings": {
      bookmarkId: "bm-maya-embeddings",
      pagePart: {
        aiSummary:
          "Shows that Matryoshka Representation Learning packs coarse-to-fine semantics into early vector dimensions, enabling 768-dimensional slices of gemini-embedding-001 to match full-vector retrieval accuracy.",
        keyClaims: [
          "768-dim Matryoshka slices retain >99% semantic clustering quality at 50–75% lower vector storage.",
          "Incremental concept-delta updates avoid re-embedding a user's entire reading history on every bookmark.",
        ],
        contentHash: "sha256:matryoshka-2405-14002",
      },
      personalPart: {
        personalTakeaways: [
          "Weight each 768d concept vector by the card's Reading Depth (Deep=1.0, Moderate=0.65, Skimmed=0.3).",
          "Compute project-wide understanding deltas in a single batched pass when a browsing session settles.",
        ],
        concepts: [
          { name: "Matryoshka 768d Embeddings", weight: 0.95 },
          { name: "Incremental Concept Deltas", weight: 0.9 },
        ],
        readingDepth: "deep",
        connections: [
          "Powers the Plain-Words Understanding Tab and Collective Understanding synthesis.",
        ],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-18T10:15:00.000Z",
    },
    "bm-arjun-mv3": {
      bookmarkId: "bm-arjun-mv3",
      pagePart: {
        aiSummary:
          "Explains Chrome Manifest V3 ephemeral service worker lifecycles, event-driven wakeups, and local state persistence strategies for continuous browsing extensions.",
        keyClaims: [
          "MV3 background service workers unload after ~30s of inactivity and must persist partition timers in chrome.storage.local.",
          "Tab activation and navigation listeners reliably demarcate continuous per-domain time intervals.",
        ],
        contentHash: "sha256:chrome-mv3-sw",
      },
      personalPart: {
        personalTakeaways: [
          "Flush active dwell partitions on tab blur/navigation and filter banking/email/incognito before storage.",
        ],
        concepts: [
          { name: "MV3 Event Partitioning", weight: 0.84 },
          { name: "Guard-Bee Domain Filtering", weight: 0.78 },
        ],
        readingDepth: "moderate",
        connections: ["Provides the raw browser event stream that Tenzin's pruner filters."],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-17T15:05:00.000Z",
    },
    "bm-personal-mandala": {
      bookmarkId: "bm-personal-mandala",
      pagePart: {
        aiSummary:
          "Examines how Tibetan mandalas organize complex philosophical systems around a unified centre surrounded by harmonious directional gates rather than linear hierarchies.",
        keyClaims: [
          "Concentric spatial grouping helps learners grasp collective synthesis and individual facets simultaneously.",
        ],
        contentHash: "sha256:rubin-mandala",
      },
      personalPart: {
        personalTakeaways: [
          "Place Collective Understanding at the heart of S7 surrounded by unranked member cards.",
        ],
        concepts: [{ name: "Mandala Concentric Hierarchy", weight: 0.91 }],
        readingDepth: "deep",
        connections: [],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-17T18:40:00.000Z",
    },
    "bm-public-waggle": {
      bookmarkId: "bm-public-waggle",
      pagePart: {
        aiSummary:
          "Field study of high-altitude Himalayan Apis cerana colonies showing how waggle dances communicate directional nectar quality and terrain effort so returning foragers self-coordinate without central supervision.",
        keyClaims: [
          "Waggle run duration and angle convey distance and solar azimuth to rich floral patches.",
          "Hives thrive through voluntary shared signals rather than top-down worker surveillance.",
        ],
        contentHash: "sha256:nature-apis-cerana",
      },
      personalPart: {
        personalTakeaways: [
          "Direct model for QueinB's Suggested Reading Path: point teammates to high-signal flowers while keeping workers free.",
        ],
        concepts: [
          { name: "Apis Cerana Waggle Dance", weight: 0.96 },
          { name: "Non-Surveillant Coordination", weight: 0.9 },
        ],
        readingDepth: "deep",
        connections: [],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-18T08:20:00.000Z",
    },
  };

  const understandingTabs: Record<string, UnderstandingTab> = {
    "user-tenzin::proj-hive-synthesis": {
      userId: "user-tenzin",
      projectId: "proj-hive-synthesis",
      overview:
        "Relative to our ₹0 attention-weighted hive prototype goal, you have established strong mastery of on-device DOM pruning and self-correcting Gemini JSON streams, while relying on Maya's research for 768-dimensional Matryoshka concept indexing.",
      statements: [
        {
          id: "st-t1",
          category: "solid_grasp",
          text: "You have a solid grasp of Attention-Weighted Context Pruning — keeping highlighted and deep-read passages verbatim while collapsing skimmed DOM to headings for ~68% token savings, keeping raw scroll/cursor signals strictly on-device.",
          supportingBookmarkIds: ["bm-pruning"],
          correction: {
            action: "confirmed",
            updatedAt: "2026-12-17T19:00:00.000Z",
          },
        },
        {
          id: "st-t2",
          category: "solid_grasp",
          text: "You clearly understand the two-tier Gemini Flash + Gemini 4 Hydrogen streaming JSON architecture, including code-frame syntax diagnostics, Pydantic schema repair retries, and 503 exponential backoff.",
          supportingBookmarkIds: ["bm-streaming-json"],
          correction: null,
        },
        {
          id: "st-t3",
          category: "partial_view",
          text: "You have a high-level view of Chrome MV3 service-worker sleep recovery during long multi-tab foraging sessions, though Arjun has mapped the exact storage flush triggers.",
          supportingBookmarkIds: ["bm-pruning"],
          correction: {
            action: "rewritten",
            userText:
              "I already implemented chrome.storage.local partition flushing in v1, so treat MV3 lifecycle basics as understood — focus future updates on Chrome Built-in AI (Gemini Nano) quota edge cases instead.",
            updatedAt: "2026-12-18T09:10:00.000Z",
          },
        },
        {
          id: "st-t4",
          category: "unexplored",
          text: "You have not yet deeply explored Matryoshka 768-dimension truncation thresholds and incremental concept-delta weighting in gemini-embedding-001 (currently covered by Maya's cards).",
          supportingBookmarkIds: ["bm-maya-embeddings"],
          correction: null,
        },
      ],
      lastUpdatedAt: "2026-12-18T10:15:00.000Z",
    },
    "user-arjun::proj-hive-synthesis": {
      userId: "user-arjun",
      projectId: "proj-hive-synthesis",
      overview:
        "You have anchored the Chrome MV3 extension event-partitioning foundation, and are ready to catch up on the team's on-device attention pruning, streaming Gemini JSON repair loop, and 768-dim Matryoshka concept embeddings.",
      statements: [
        {
          id: "st-a1",
          category: "solid_grasp",
          text: "You have a clear grasp of Manifest V3 service-worker wakeups and continuous website time-interval partitioning.",
          supportingBookmarkIds: ["bm-arjun-mv3"],
          correction: null,
        },
        {
          id: "st-a2",
          category: "unexplored",
          text: "You have not yet reviewed how Attention-Weighted Context Pruning splits immutable Page Parts from living Personal Parts or how Gemini 4 Hydrogen validates streamed JSON.",
          supportingBookmarkIds: ["bm-pruning", "bm-streaming-json", "bm-maya-embeddings"],
          correction: null,
        },
      ],
      lastUpdatedAt: "2026-12-17T15:10:00.000Z",
    },
  };

  const catchUpBriefs: Record<string, ProjectCatchUpBrief> = {
    "proj-hive-synthesis": {
      projectId: "proj-hive-synthesis",
      collectiveUnderstanding:
        "As a hive, the team has converged on a complete ₹0 prototype architecture: Manifest V3 captures continuous domain time partitions and click-links while keeping raw scroll/cursor telemetry local (Arjun & Tenzin); on-device Attention-Weighted Context Pruning trims DOM tokens by ~68% and separates immutable Page Parts from living Personal Parts (Tenzin); direct Python functions stream and self-correct validated JSON from Gemini Flash and Gemini 4 Hydrogen without OpenRouter (Tenzin); and 768-dimensional Matryoshka slices of gemini-embedding-001 maintain incremental per-project understanding weights (Maya).",
      memberStandings: [
        {
          userId: "user-tenzin",
          displayName: "Tenzin Dorje",
          avatarInitials: "TD",
          focusSummary:
            "Focused on Attention-Weighted Context Pruning (68% token reduction, Page vs Personal card split) and resilient Gemini Flash / Hydrogen streaming JSON validation with code-frame self-correction.",
          recentActivity: "Shared 2 Project-level deep-read Knowledge Cards and linked follow-up cookbook validation notes.",
          sharedCardCount: 2,
        },
        {
          userId: "user-maya",
          displayName: "Maya Lin",
          avatarInitials: "ML",
          focusSummary:
            "Focused on compact 768-dim Matryoshka slices of gemini-embedding-001 and attention-weighted incremental concept deltas so project understanding updates without re-embedding full history.",
          recentActivity: "Shared 1 Project-level deep-read Knowledge Card on Matryoshka representation learning.",
          sharedCardCount: 1,
        },
        {
          userId: "user-arjun",
          displayName: "Arjun Rao",
          avatarInitials: "AR",
          focusSummary:
            "Focused on Chrome Manifest V3 service-worker lifecycle resilience, continuous per-domain dwell partitioning, and pre-storage guard-bee domain exclusions.",
          recentActivity: "Joined the hive recently and shared 1 Project-level card on MV3 event partitioning.",
          sharedCardCount: 1,
        },
      ],
      viewerPosition:
        "You lead the pruning and streaming JSON pillars, and align closely with Arjun's MV3 capture work. Your main remaining frontier in the collective understanding is Maya's 768-dim Matryoshka concept-delta weighting.",
      viewerGaps: [
        "Matryoshka 768-dimension truncation recall guarantees and Reading-Depth concept weighting (covered by Maya Lin).",
        "Exact MV3 service-worker sleep/alarm flush edge cases across rapid tab switches (covered by Arjun Rao).",
      ],
      readingPath: [
        {
          step: 1,
          bookmarkId: "bm-maya-embeddings",
          title: "Matryoshka Representation Learning for Compact 768-Dim Concept Maps",
          domain: "arxiv.org",
          creatorName: "Maya Lin",
          reason:
            "Closes your primary gap on how 768d gemini-embedding-001 slices weight concepts incrementally behind the Understanding Tab.",
        },
        {
          step: 2,
          bookmarkId: "bm-arjun-mv3",
          title: "Manifest V3 Service Worker Lifecycle & Event Partitioning",
          domain: "developer.chrome.com",
          creatorName: "Arjun Rao",
          reason:
            "Connects Arjun's MV3 storage partitioner directly to your on-device attention pruner.",
        },
      ],
      isPublicReadOnlyViewer: false,
      sourceCardCount: 4, // Strictly the 4 Project-level cards (excludes Tenzin's Private diary card!)
      lastUpdatedAt: "2026-12-18T10:15:00.000Z",
    },
    "proj-public-pollinators": {
      projectId: "proj-public-pollinators",
      collectiveUnderstanding:
        "This public hive documents high-altitude Himalayan Apis cerana foraging intelligence, highlighting how waggle dances coordinate collective nectar gathering through shared directional signals rather than worker surveillance.",
      memberStandings: [
        {
          userId: "user-tenzin",
          displayName: "Tenzin Dorje",
          avatarInitials: "TD",
          focusSummary:
            "Synthesizing field studies on Apis cerana waggle-dance dialect calibration and terrain-adjusted nectar signaling.",
          recentActivity: "Published foundational Nature apiculture Knowledge Card.",
          sharedCardCount: 1,
        },
        {
          userId: "user-maya",
          displayName: "Maya Lin",
          avatarInitials: "ML",
          focusSummary: "Curating acoustic and flight-path telemetry references for mountain colonies.",
          recentActivity: "Co-maintaining public field taxonomy.",
          sharedCardCount: 0,
        },
      ],
      viewerPosition: null,
      viewerGaps: [],
      readingPath: [
        {
          step: 1,
          bookmarkId: "bm-public-waggle",
          title: "Dialect Calibration in High-Altitude Apis Cerana Waggle Dances",
          domain: "nature.com",
          creatorName: "Tenzin Dorje",
          reason: "Foundational field study explaining non-surveillant collective foraging.",
        },
      ],
      isPublicReadOnlyViewer: false,
      sourceCardCount: 1,
      lastUpdatedAt: "2026-12-18T08:20:00.000Z",
    },
  };

  const defaultPrivacy = (): PrivacySettings => ({
    captureEnabled: true,
    aiEnabled: true,
    builtInExclusions: ["incognito", "banking", "personal_email"],
    customExcludedDomains: ["payroll.internal.org", "health-portal.example"],
    dailyAiUsed: 14,
    dailyAiLimit: 100,
  });

  const privacyByUser: Record<string, PrivacySettings> = {
    "user-tenzin": defaultPrivacy(),
    "user-maya": defaultPrivacy(),
    "user-arjun": { ...defaultPrivacy(), dailyAiUsed: 3 },
    "user-visitor": { ...defaultPrivacy(), dailyAiUsed: 0 },
  };

  return {
    users,
    themes,
    projects,
    members,
    tasks,
    events,
    bookmarks,
    knowledgeCards,
    understandingTabs,
    catchUpBriefs,
    privacyByUser,
  };
}
