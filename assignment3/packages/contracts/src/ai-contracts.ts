import { z } from "zod";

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
  agentName?: string;
  iteration?: number;
  maxIterations?: number;
  section?: string;
  label: string;
  partialData?: Partial<TPayload>;
  payload?: TPayload;
  retryable?: boolean;
}
