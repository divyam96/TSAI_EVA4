import { z } from "zod";
import {
  KnowledgeCardPagePartSchema,
  KnowledgeCardPersonalPartSchema,
  MemberStandingSchema,
  ReadingPathStepSchema,
  UnderstandingStatementSchema,
} from "./domain.js";

// ---------------------------------------------------------------------------
// Contract C4: Validated Streaming JSON Protocol (No Raw JSON Shown to Users)
// ---------------------------------------------------------------------------

export const AiStreamStageSchema = z.enum([
  "start",
  "progress",
  "retrying",
  "complete",
  "error",
]);
export type AiStreamStage = z.infer<typeof AiStreamStageSchema>;

export interface AiStreamEvent<TPayload = unknown> {
  stage: AiStreamStage;
  section?: string;
  label: string;
  partialData?: Partial<TPayload>;
  payload?: TPayload;
  retryable?: boolean;
}

export const GeneratedKnowledgeCardPayloadSchema = z.object({
  pagePart: KnowledgeCardPagePartSchema,
  personalPart: KnowledgeCardPersonalPartSchema,
  shortTrailSummary: z.string().min(5),
});
export type GeneratedKnowledgeCardPayload = z.infer<typeof GeneratedKnowledgeCardPayloadSchema>;

export const ProjectWideRefreshItemSchema = z.object({
  bookmarkId: z.string().min(1),
  personalPart: KnowledgeCardPersonalPartSchema,
});
export type ProjectWideRefreshItem = z.infer<typeof ProjectWideRefreshItemSchema>;

export const ProjectWideRefreshPayloadSchema = z.object({
  projectId: z.string().min(1),
  updatedCards: z.array(ProjectWideRefreshItemSchema),
  refreshedAt: z.string(),
});
export type ProjectWideRefreshPayload = z.infer<typeof ProjectWideRefreshPayloadSchema>;

export const GeneratedUnderstandingPayloadSchema = z.object({
  overview: z.string().min(15),
  statements: z.array(UnderstandingStatementSchema).min(1),
});
export type GeneratedUnderstandingPayload = z.infer<typeof GeneratedUnderstandingPayloadSchema>;

export const GeneratedCatchUpPayloadSchema = z.object({
  collectiveUnderstanding: z.string().min(15),
  memberStandings: z.array(MemberStandingSchema),
  viewerPosition: z.string().nullable().optional(),
  viewerGaps: z.array(z.string()),
  readingPath: z.array(ReadingPathStepSchema),
});
export type GeneratedCatchUpPayload = z.infer<typeof GeneratedCatchUpPayloadSchema>;
