import { z } from "zod";
import { AiStreamEvent } from "./ai-contracts.js";
import {
  BookmarkCardView,
  BookmarkVisibilitySchema,
  BrowsingEvent,
  BrowsingEventSchema,
  ContextWindow,
  CorrectionAction,
  CorrectionActionSchema,
  KnowledgeCard,
  LatentWisdomTheme,
  PinnableCardField,
  PinnableCardFieldSchema,
  PrivacySettings,
  Project,
  ProjectCatchUpBrief,
  ProjectMember,
  ProjectRole,
  ProjectRoleSchema,
  ProjectVisibility,
  ProjectVisibilitySchema,
  ReadingDepth,
  ReadingDepthSchema,
  Task,
  Theme,
  UnderstandingTab,
  WisdomRibbonSuggestion,
  WisdomTraceSnapshot,
  WorkspaceSnapshot,
} from "./domain.js";

export const CreateThemeInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
});
export type CreateThemeInput = z.infer<typeof CreateThemeInputSchema>;

export const CreateProjectInputSchema = z.object({
  themeId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  goal: z.string().trim().max(300).default(""),
  visibility: ProjectVisibilitySchema.default("personal"),
});
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;

export const CreateTaskInputSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
});
export type CreateTaskInput = z.infer<typeof CreateTaskInputSchema>;

export const CreateBookmarkInputSchema = z.object({
  url: z.string().url(),
  title: z.string().trim().min(1).max(200),
  userInsight: z.string().max(2000).default(""),
  visibility: BookmarkVisibilitySchema.optional(),
  themeId: z.string().min(1),
  projectId: z.string().min(1),
  taskId: z.string().nullable().optional(),
  highlights: z.array(z.string()).default([]),
  prunedExcerpt: z.string().max(5000).default(""),
  readingDepth: ReadingDepthSchema.default("moderate"),
});
export type CreateBookmarkInput = z.infer<typeof CreateBookmarkInputSchema>;

export const UpdateBookmarkInputSchema = z.object({
  userInsight: z.string().max(2000).optional(),
  visibility: BookmarkVisibilitySchema.optional(),
  themeId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  taskId: z.string().nullable().optional(),
});
export type UpdateBookmarkInput = z.infer<typeof UpdateBookmarkInputSchema>;

export const UpdateCardFieldInputSchema = z.object({
  field: PinnableCardFieldSchema,
  value: z.union([z.string(), z.array(z.string()), ReadingDepthSchema]),
});
export type UpdateCardFieldInput = z.infer<typeof UpdateCardFieldInputSchema>;

export const SaveCorrectionInputSchema = z.object({
  statementId: z.string().min(1),
  action: CorrectionActionSchema,
  userText: z.string().max(600).optional(),
});
export type SaveCorrectionInput = z.infer<typeof SaveCorrectionInputSchema>;

export const PinGuidingQuestionInputSchema = z.object({
  title: z.string().trim().min(4).max(140),
  whyItMatters: z.string().trim().min(4).max(500).default("Personal guiding question pinned by researcher."),
});
export type PinGuidingQuestionInput = z.infer<typeof PinGuidingQuestionInputSchema>;

export const MutateWisdomThemeInputSchema = z.object({
  themeId: z.string().min(1),
  action: z.enum(["confirm", "rename", "merge", "dismiss", "promote"]),
  newTitle: z.string().trim().min(3).max(140).optional(),
  mergeTargetId: z.string().optional(),
});
export type MutateWisdomThemeInput = z.infer<typeof MutateWisdomThemeInputSchema>;

export const CombSuggestInputSchema = z.object({
  url: z.string().min(1),
  title: z.string().min(1),
  excerpt: z.string().default(""),
});
export type CombSuggestInput = z.infer<typeof CombSuggestInputSchema>;

export const UpdateSharingInputSchema = z.object({
  visibility: ProjectVisibilitySchema,
});
export type UpdateSharingInput = z.infer<typeof UpdateSharingInputSchema>;

export const InviteMemberInputSchema = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(1).max(80).optional(),
  role: ProjectRoleSchema.default("member"),
});
export type InviteMemberInput = z.infer<typeof InviteMemberInputSchema>;

export const UpdatePrivacyInputSchema = z.object({
  captureEnabled: z.boolean().optional(),
  aiEnabled: z.boolean().optional(),
  intentGuardBeesEnabled: z.boolean().optional(),
  localWisdomRetentionDays: z.number().int().min(7).max(90).optional(),
  customExcludedDomains: z.array(z.string().trim().min(1)).optional(),
  undoAdaptationId: z.string().optional(),
});
export type UpdatePrivacyInput = z.infer<typeof UpdatePrivacyInputSchema>;

export const BatchEventsInputSchema = z.object({
  events: z.array(BrowsingEventSchema),
});
export type BatchEventsInput = z.infer<typeof BatchEventsInputSchema>;

export type StreamCallback<T> = (event: AiStreamEvent<T>) => void;

export interface QueinbApiClient {
  // Session & Workspace
  getCurrentUserId(): string;
  switchPersona(userId: string): Promise<WorkspaceSnapshot>;
  getWorkspace(): Promise<WorkspaceSnapshot>;

  // Themes, Projects & Tasks
  createTheme(input: CreateThemeInput): Promise<Theme>;
  createProject(input: CreateProjectInput): Promise<Project>;
  createTask(input: CreateTaskInput): Promise<Task>;

  // Comb Organizer & Capture
  suggestCombAndRibbon(input: CombSuggestInput): Promise<WisdomRibbonSuggestion>;
  ingestEvents(events: BrowsingEvent[]): Promise<{ acceptedIds: string[] }>;

  // Bookmarks & Living Knowledge Cards
  createBookmark(
    input: CreateBookmarkInput,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<BookmarkCardView>;
  updateBookmark(bookmarkId: string, input: UpdateBookmarkInput): Promise<BookmarkCardView>;
  deleteBookmark(bookmarkId: string): Promise<{ deletedId: string }>;
  restoreBookmark(bookmarkId: string): Promise<BookmarkCardView>;

  getAllMyCards(filter?: { privateOnly?: boolean }): Promise<BookmarkCardView[]>;
  getProjectCards(projectId: string): Promise<{
    project: Project;
    cards: BookmarkCardView[];
    members: ProjectMember[];
  }>;
  getProjectBySlug(slug: string): Promise<{
    project: Project;
    cards: BookmarkCardView[];
    members: ProjectMember[];
  }>;
  getContextWindow(
    bookmarkId: string,
    options?: { beforeOffset?: number; afterOffset?: number; limit?: number }
  ): Promise<ContextWindow>;

  updateKnowledgeCardField(
    bookmarkId: string,
    field: PinnableCardField,
    value: string | string[] | ReadingDepth
  ): Promise<BookmarkCardView>;
  unpinKnowledgeCardField(bookmarkId: string, field: PinnableCardField): Promise<BookmarkCardView>;
  streamRegenerateCard(
    bookmarkId: string,
    onStream?: StreamCallback<KnowledgeCard>
  ): Promise<KnowledgeCard>;
  streamProjectRefresh(
    projectId: string,
    onStream?: StreamCallback<{ updatedCount: number; skippedCount: number }>
  ): Promise<BookmarkCardView[]>;

  // Private Understanding Tab + Calibration Agent (S6)
  getUnderstandingTab(projectId: string): Promise<UnderstandingTab>;
  saveUnderstandingCorrection(
    projectId: string,
    statementId: string,
    action: CorrectionAction,
    userText?: string
  ): Promise<UnderstandingTab>;
  clearUnderstandingCorrection(projectId: string, statementId: string): Promise<UnderstandingTab>;
  streamRefreshUnderstandingTab(
    projectId: string,
    onStream?: StreamCallback<UnderstandingTab>
  ): Promise<UnderstandingTab>;

  // Queen Bee Synthesis Agent — Project Catch-Up Brief (S7)
  getCatchUpBrief(projectId: string): Promise<ProjectCatchUpBrief>;
  streamCatchUpBrief(
    projectId: string,
    onStream?: StreamCallback<ProjectCatchUpBrief>
  ): Promise<ProjectCatchUpBrief>;

  // Private Wisdom Tracer — Objective Trace & Latent Wisdom Themes (S8)
  getWisdomTrace(projectId: string): Promise<WisdomTraceSnapshot>;
  streamDecodeWisdomTrace(
    projectId: string,
    onStream?: StreamCallback<WisdomTraceSnapshot>
  ): Promise<WisdomTraceSnapshot>;
  pinGuidingQuestion(
    projectId: string,
    input: PinGuidingQuestionInput
  ): Promise<WisdomTraceSnapshot>;
  mutateWisdomTheme(
    projectId: string,
    input: MutateWisdomThemeInput
  ): Promise<{ trace: WisdomTraceSnapshot; promotedProject?: Project }>;
  restoreDismissedWisdomTheme(
    projectId: string,
    themeId: string
  ): Promise<WisdomTraceSnapshot>;

  // Governance (S4) & Guard-Bee Settings + Capture Coach (S5)
  getProjectMembers(projectId: string): Promise<ProjectMember[]>;
  updateProjectSharing(projectId: string, visibility: ProjectVisibility): Promise<Project>;
  inviteProjectMember(
    projectId: string,
    email: string,
    role?: ProjectRole,
    displayName?: string
  ): Promise<ProjectMember>;
  updateProjectMemberRole(
    projectId: string,
    memberId: string,
    role: ProjectRole
  ): Promise<ProjectMember>;
  removeProjectMember(projectId: string, memberId: string): Promise<void>;
  getPrivacySettings(): Promise<PrivacySettings>;
  updatePrivacySettings(input: UpdatePrivacyInput): Promise<PrivacySettings>;
}
