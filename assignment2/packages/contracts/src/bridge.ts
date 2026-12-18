import { z } from "zod";

// ---------------------------------------------------------------------------
// Contract C3: Chrome Extension <-> Web Dashboard Detection & Status Bridge
// ---------------------------------------------------------------------------

export const EXTENSION_BRIDGE_SOURCE = "queinb-hive-bridge" as const;

export const BridgePingMessageSchema = z.object({
  source: z.literal(EXTENSION_BRIDGE_SOURCE),
  type: z.literal("QUEINB_EXT_PING"),
});

export const BridgePongMessageSchema = z.object({
  source: z.literal(EXTENSION_BRIDGE_SOURCE),
  type: z.literal("QUEINB_EXT_PONG"),
  version: z.string(),
  captureEnabled: z.boolean(),
  aiEnabled: z.boolean(),
});

export type BridgePingMessage = z.infer<typeof BridgePingMessageSchema>;
export type BridgePongMessage = z.infer<typeof BridgePongMessageSchema>;
