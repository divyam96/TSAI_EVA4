import { z } from "zod";

// ---------------------------------------------------------------------------
// Enums & Core Primitives
// ---------------------------------------------------------------------------

export const ProjectVisibilitySchema = z.enum(["personal", "private_group", "public"]);
export type ProjectVisibility = z.infer<typeof ProjectVisibilitySchema>;

export const BookmarkVisibilitySchema = z.enum(["private", "project_level"]);
export type BookmarkVisibility = z.infer<typeof BookmarkVisibilitySchema>;

export const ProjectRoleSchema = z.enum(["admin", "member"]);
export type ProjectRole = z.infer<typeof ProjectRoleSchema>;

export const SectionEngagementSchema = z.enum(["deep_read", "skimmed", "skipped"]);
export type SectionEngagement = z.infer<typeof SectionEngagementSchema>;

export const ReadingDepthSchema = z.enum(["skimmed", "moderate", "deep"]);
export type ReadingDepth = z.infer<typeof ReadingDepthSchema>;

export const PinnableCardFieldSchema = z.enum([
  "aiSummary",
  "keyClaims",
  "personalTakeaways",
  "readingDepth",
  "connections",
]);
export type PinnableCardField = z.infer<typeof PinnableCardFieldSchema>;

export const BuiltInExclusionSchema = z.enum(["incognito", "banking", "personal_email"]);
export type BuiltInExclusion = z.infer<typeof BuiltInExclusionSchema>;

export const ApiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  retryable: z.boolean(),
  details: z.record(z.unknown()).optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// ---------------------------------------------------------------------------
// Identity (Worker Bees)
// ---------------------------------------------------------------------------

export const UserProfileSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().min(1),
  avatarInitials: z.string().min(1).max(3),
  tagline: z.string().default(""),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

// ---------------------------------------------------------------------------
// Pillar 1: Continuous Capture, Section Attention, Click-Links & Guard Bees
// ---------------------------------------------------------------------------

export const SectionAttentionSummarySchema = z.object({
  deepReadSections: z.number().int().nonnegative(),
  skimmedSections: z.number().int().nonnegative(),
  skippedSections: z.number().int().nonnegative(),
  prunedRatio: z.number().min(0).max(1),
});
export type SectionAttentionSummary = z.infer<typeof SectionAttentionSummarySchema>;

export const BrowsingEventSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  domain: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(1),
  startedAt: z.string(),
  endedAt: z.string(),
  dwellMs: z.number().int().nonnegative(),
  highlights: z.array(z.string()).default([]),
  prunedExcerpt: z.string().max(5000).default(""),
  readingDepth: ReadingDepthSchema.default("moderate"),
  sectionSummary: SectionAttentionSummarySchema.optional(),
  clickSourceEventId: z.string().nullable().optional(),
  aiTrailSummary: z.string().default(""),
});
export type BrowsingEvent = z.infer<typeof BrowsingEventSchema>;

export const PrivacySettingsSchema = z.object({
  captureEnabled: z.boolean(),
  aiEnabled: z.boolean(),
  builtInExclusions: z.array(BuiltInExclusionSchema),
  customExcludedDomains: z.array(z.string().min(1)),
  dailyAiUsed: z.number().int().nonnegative(),
  dailyAiLimit: z.number().int().positive(),
});
export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;

// ---------------------------------------------------------------------------
// Pillar 4: Living AI Knowledge Cards (Page Part + Personal Part + Pinned)
// ---------------------------------------------------------------------------

export const ConceptWeightSchema = z.object({
  name: z.string().min(1).max(80),
  weight: z.number().min(0).max(1),
});
export type ConceptWeight = z.infer<typeof ConceptWeightSchema>;

export const KnowledgeCardPagePartSchema = z.object({
  aiSummary: z.string().min(10),
  keyClaims: z.array(z.string().min(1)).min(1).max(6),
  contentHash: z.string().min(1),
});
export type KnowledgeCardPagePart = z.infer<typeof KnowledgeCardPagePartSchema>;

export const KnowledgeCardPersonalPartSchema = z.object({
  personalTakeaways: z.array(z.string().min(1)).min(1).max(5),
  concepts: z.array(ConceptWeightSchema).min(1).max(8),
  readingDepth: ReadingDepthSchema,
  connections: z.array(z.string().min(1)).max(5).default([]),
});
export type KnowledgeCardPersonalPart = z.infer<typeof KnowledgeCardPersonalPartSchema>;

export const KnowledgeCardStatusSchema = z.enum(["idle", "streaming", "ready", "error"]);
export type KnowledgeCardStatus = z.infer<typeof KnowledgeCardStatusSchema>;

export const KnowledgeCardSchema = z.object({
  bookmarkId: z.string().min(1),
  pagePart: KnowledgeCardPagePartSchema,
  personalPart: KnowledgeCardPersonalPartSchema,
  pinnedFields: z.array(PinnableCardFieldSchema).default([]),
  status: KnowledgeCardStatusSchema.default("ready"),
  errorMessage: z.string().optional(),
  lastUpdatedAt: z.string(),
});
export type KnowledgeCard = z.infer<typeof KnowledgeCardSchema>;

// ---------------------------------------------------------------------------
// Pillar 2 & 6: Bookmarks, Context Window (±5 + Click-Links) & Tiles
// ---------------------------------------------------------------------------

export const BookmarkEntrySchema = z.object({
  id: z.string().min(1),
  creatorId: z.string().min(1),
  creatorName: z.string().min(1),
  creatorInitials: z.string().min(1).max(3),
  url: z.string().url(),
  domain: z.string().min(1),
  title: z.string().min(1),
  userInsight: z.string().default(""),
  visibility: BookmarkVisibilitySchema,
  themeId: z.string().min(1),
  projectId: z.string().min(1),
  taskId: z.string().nullable().optional(),
  anchorEventId: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type BookmarkEntry = z.infer<typeof BookmarkEntrySchema>;

export const BookmarkCardViewSchema = BookmarkEntrySchema.extend({
  knowledgeCard: KnowledgeCardSchema.nullable(),
  shortTrailSummary: z.string(),
  beforeCount: z.number().int().nonnegative(),
  afterCount: z.number().int().nonnegative(),
  clickLinkedCount: z.number().int().nonnegative(),
  canEdit: z.boolean(),
});
export type BookmarkCardView = z.infer<typeof BookmarkCardViewSchema>;

export const ContextWindowSchema = z.object({
  bookmarkId: z.string().min(1),
  shortTrailSummary: z.string(),
  beforeEvents: z.array(BrowsingEventSchema),
  afterEvents: z.array(BrowsingEventSchema),
  clickLinkedEvents: z.array(BrowsingEventSchema),
  hasMoreBefore: z.boolean(),
  hasMoreAfter: z.boolean(),
  beforeOffset: z.number().int().nonnegative().default(0),
  afterOffset: z.number().int().nonnegative().default(0),
});
export type ContextWindow = z.infer<typeof ContextWindowSchema>;

// ---------------------------------------------------------------------------
// Pillar 3: Themes (Apiaries), Projects (Hives), Tasks & Roles
// ---------------------------------------------------------------------------

export const ThemeSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  name: z.string().min(1).max(80),
  createdAt: z.string(),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const ProjectMemberSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  userId: z.string().nullable().optional(),
  email: z.string().email(),
  displayName: z.string().min(1),
  avatarInitials: z.string().min(1).max(3),
  role: ProjectRoleSchema,
  invitedAt: z.string(),
});
export type ProjectMember = z.infer<typeof ProjectMemberSchema>;

export const ProjectSchema = z.object({
  id: z.string().min(1),
  themeId: z.string().min(1),
  name: z.string().min(1).max(100),
  slug: z.string().min(1),
  goal: z.string().default(""),
  visibility: ProjectVisibilitySchema,
  createdBy: z.string().min(1),
  myRole: ProjectRoleSchema.nullable().optional(),
  memberCount: z.number().int().nonnegative(),
  lastRefreshedAt: z.string().nullable().optional(),
  createdAt: z.string(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const TaskSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  name: z.string().min(1).max(100),
  createdAt: z.string(),
});
export type Task = z.infer<typeof TaskSchema>;

// ---------------------------------------------------------------------------
// Pillar 5: Private Understanding Tab (S6) & Project Catch-Up Brief (S7)
// ---------------------------------------------------------------------------

export const UnderstandingCategorySchema = z.enum(["solid_grasp", "partial_view", "unexplored"]);
export type UnderstandingCategory = z.infer<typeof UnderstandingCategorySchema>;

export const CorrectionActionSchema = z.enum(["confirmed", "disputed", "rewritten"]);
export type CorrectionAction = z.infer<typeof CorrectionActionSchema>;

export const UnderstandingCorrectionSchema = z.object({
  action: CorrectionActionSchema,
  userText: z.string().optional(),
  updatedAt: z.string(),
});
export type UnderstandingCorrection = z.infer<typeof UnderstandingCorrectionSchema>;

export const UnderstandingStatementSchema = z.object({
  id: z.string().min(1),
  category: UnderstandingCategorySchema,
  text: z.string().min(5),
  supportingBookmarkIds: z.array(z.string()).default([]),
  correction: UnderstandingCorrectionSchema.nullable().optional(),
});
export type UnderstandingStatement = z.infer<typeof UnderstandingStatementSchema>;

export const UnderstandingTabSchema = z.object({
  userId: z.string().min(1),
  projectId: z.string().min(1),
  overview: z.string(),
  statements: z.array(UnderstandingStatementSchema),
  lastUpdatedAt: z.string(),
});
export type UnderstandingTab = z.infer<typeof UnderstandingTabSchema>;

export const MemberStandingSchema = z.object({
  userId: z.string().min(1),
  displayName: z.string().min(1),
  avatarInitials: z.string().min(1).max(3),
  focusSummary: z.string().min(1),
  recentActivity: z.string().min(1),
  sharedCardCount: z.number().int().nonnegative(),
});
export type MemberStanding = z.infer<typeof MemberStandingSchema>;

export const ReadingPathStepSchema = z.object({
  step: z.number().int().positive(),
  bookmarkId: z.string().min(1),
  title: z.string().min(1),
  domain: z.string().min(1),
  creatorName: z.string().min(1),
  reason: z.string().min(1),
});
export type ReadingPathStep = z.infer<typeof ReadingPathStepSchema>;

export const ProjectCatchUpBriefSchema = z.object({
  projectId: z.string().min(1),
  collectiveUnderstanding: z.string(),
  memberStandings: z.array(MemberStandingSchema),
  viewerPosition: z.string().nullable().optional(),
  viewerGaps: z.array(z.string()).default([]),
  readingPath: z.array(ReadingPathStepSchema).default([]),
  isPublicReadOnlyViewer: z.boolean().default(false),
  sourceCardCount: z.number().int().nonnegative(),
  lastUpdatedAt: z.string(),
});
export type ProjectCatchUpBrief = z.infer<typeof ProjectCatchUpBriefSchema>;

export const WorkspaceSnapshotSchema = z.object({
  currentUser: UserProfileSchema,
  availablePersonas: z.array(UserProfileSchema),
  themes: z.array(ThemeSchema),
  projects: z.array(ProjectSchema),
  tasks: z.array(TaskSchema),
  privacy: PrivacySettingsSchema,
});
export type WorkspaceSnapshot = z.infer<typeof WorkspaceSnapshotSchema>;

// ---------------------------------------------------------------------------
// Deterministic Helpers
// ---------------------------------------------------------------------------

export function getDefaultBookmarkVisibility(projectVisibility: ProjectVisibility): BookmarkVisibility {
  return projectVisibility === "personal" ? "private" : "project_level";
}

export function buildTrailHeadline(
  beforeEvents: Pick<BrowsingEvent, "domain">[],
  afterEvents: Pick<BrowsingEvent, "domain">[],
  clickLinkedEvents: Pick<BrowsingEvent, "domain">[]
): string {
  const parts: string[] = [];
  if (beforeEvents.length > 0) parts.push(`${beforeEvents.length} before`);
  if (afterEvents.length > 0) parts.push(`${afterEvents.length} after`);
  if (clickLinkedEvents.length > 0) parts.push(`${clickLinkedEvents.length} click-linked`);
  if (parts.length === 0) return "No surrounding foraging events captured";

  const domains = Array.from(
    new Set([...beforeEvents, ...afterEvents, ...clickLinkedEvents].map((e) => e.domain))
  ).slice(0, 3);
  return `${parts.join(" · ")}${domains.length ? ` — via ${domains.join(", ")}` : ""}`;
}
