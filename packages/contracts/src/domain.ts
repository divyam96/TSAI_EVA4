import { z } from 'zod';

// --- Enums & Primitives ---

export const ProjectVisibilitySchema = z.enum([
  'personal',
  'private_group',
  'public',
]);
export type ProjectVisibility = z.infer<typeof ProjectVisibilitySchema>;

export const BookmarkVisibilitySchema = z.enum(['private', 'project_level']);
export type BookmarkVisibility = z.infer<typeof BookmarkVisibilitySchema>;

export const ProjectRoleSchema = z.enum(['admin', 'member']);
export type ProjectRole = z.infer<typeof ProjectRoleSchema>;

export const ApiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.record(z.unknown()).optional(),
  retryable: z.boolean(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// --- Identity ---

export const UserProfileSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  displayName: z.string().min(1),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

// --- Core Domain Models (PDP V1 — Strictly No AI Summaries or Notion Export) ---

export const BrowsingEventSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  domain: z.string().min(1),
  url: z.string().url(),
  title: z.string(),
  startedAt: z.string().datetime({ offset: true }),
  endedAt: z.string().datetime({ offset: true }),
  dwellMs: z.number().int().nonnegative(),
  highlights: z.array(z.string()).default([]),
  pageExcerpt: z.string().max(4000).optional(),
});
export type BrowsingEvent = z.infer<typeof BrowsingEventSchema>;

export const BookmarkEntrySchema = z.object({
  id: z.string().min(1),
  creatorId: z.string().min(1),
  creatorEmail: z.string().email().optional(),
  creatorName: z.string().optional(),
  url: z.string().url(),
  title: z.string().min(1),
  userInsight: z.string().default(''),
  visibility: BookmarkVisibilitySchema,
  themeId: z.string().min(1),
  projectId: z.string().min(1),
  taskId: z.string().min(1).nullable().optional(),
  anchorEventId: z.string().min(1).nullable().optional(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});
export type BookmarkEntry = z.infer<typeof BookmarkEntrySchema>;

export const ContextWindowSchema = z.object({
  bookmarkId: z.string().min(1),
  shortTrailSummary: z.string(),
  beforeEvents: z.array(BrowsingEventSchema),
  afterEvents: z.array(BrowsingEventSchema),
  hasMoreBefore: z.boolean(),
  hasMoreAfter: z.boolean(),
  beforeCursor: z.string().nullable().optional(),
  afterCursor: z.string().nullable().optional(),
});
export type ContextWindow = z.infer<typeof ContextWindowSchema>;

export const BookmarkCardSchema = BookmarkEntrySchema.extend({
  shortTrailSummary: z.string(),
  beforeCount: z.number().int().nonnegative(),
  afterCount: z.number().int().nonnegative(),
  canEdit: z.boolean(),
});
export type BookmarkCard = z.infer<typeof BookmarkCardSchema>;

export const ThemeSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  name: z.string().min(1).max(80),
  createdAt: z.string().datetime({ offset: true }).optional(),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const ProjectMemberSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  userId: z.string().nullable().optional(),
  email: z.string().email(),
  displayName: z.string().optional(),
  role: ProjectRoleSchema,
  invitedAt: z.string().datetime({ offset: true }).optional(),
});
export type ProjectMember = z.infer<typeof ProjectMemberSchema>;

export const ProjectSchema = z.object({
  id: z.string().min(1),
  themeId: z.string().min(1),
  name: z.string().min(1).max(100),
  slug: z.string().min(1),
  visibility: ProjectVisibilitySchema,
  createdBy: z.string().min(1),
  myRole: ProjectRoleSchema.nullable().optional(),
  memberCount: z.number().int().nonnegative().optional(),
  createdAt: z.string().datetime({ offset: true }).optional(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const TaskSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  name: z.string().min(1).max(100),
  createdAt: z.string().datetime({ offset: true }).optional(),
});
export type Task = z.infer<typeof TaskSchema>;

export const ExclusionSettingsSchema = z.object({
  captureEnabled: z.boolean(),
  builtInCategories: z.array(z.enum(['incognito', 'banking', 'personal_email'])),
  customExcludedDomains: z.array(z.string().min(1)),
});
export type ExclusionSettings = z.infer<typeof ExclusionSettingsSchema>;

// --- Helper: Build deterministic short 1-line trail summary (non-AI, V1) ---

export function formatShortTrailSummary(
  beforeEvents: Pick<BrowsingEvent, 'domain'>[],
  afterEvents: Pick<BrowsingEvent, 'domain'>[]
): string {
  const b = beforeEvents.length;
  const a = afterEvents.length;
  if (b === 0 && a === 0) {
    return 'No surrounding browsing events captured';
  }
  const uniqueDomains = Array.from(
    new Set([...beforeEvents, ...afterEvents].map((e) => e.domain))
  ).slice(0, 3);
  const parts: string[] = [];
  if (b > 0) parts.push(`${b} before`);
  if (a > 0) parts.push(`${a} after`);
  const domainHint = uniqueDomains.length > 0 ? ` · ${uniqueDomains.join(', ')}` : '';
  return `${parts.join(' · ')}${domainHint}`;
}
