import { AiStreamEvent, ApiError, QueinbContractError } from "@queinb/contracts";
import { ZodError } from "zod";
import type { NdjsonEnvelope } from "@/lib/hive-client";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, x-queinb-user-id",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
};

const CODE_STATUS: Record<string, number> = {
  VALIDATION_ERROR: 400,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE_MEMBER: 409,
  AI_DISABLED: 429,
  DAILY_QUOTA_REACHED: 429,
};

export function mapErrorToHttp(err: unknown): { status: number; error: ApiError } {
  if (
    err instanceof QueinbContractError ||
    (typeof err === "object" && err !== null && "apiError" in err)
  ) {
    const apiErr = (err as { apiError: ApiError }).apiError;
    return {
      status: CODE_STATUS[apiErr.code] ?? 500,
      error: apiErr,
    };
  }
  if (err instanceof ZodError) {
    const msg = err.issues
      .map((i) => `${i.path.join(".") || "payload"}: ${i.message}`)
      .join("; ");
    return {
      status: 400,
      error: { code: "VALIDATION_ERROR", message: msg, retryable: false },
    };
  }
  return {
    status: 500,
    error: {
      code: "INTERNAL_ERROR",
      message: err instanceof Error ? err.message : "Unexpected server error",
      retryable: true,
    },
  };
}

export function corsOptions(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function jsonOk<T>(data: T, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

export function jsonError(err: unknown): Response {
  const { status, error } = mapErrorToHttp(err);
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function parseJsonBody<T = unknown>(request: Request): Promise<T> {
  const raw = await request.text();
  if (!raw.trim()) return {} as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new QueinbContractError("VALIDATION_ERROR", "Malformed JSON body.");
  }
}

export function streamNdjson<TResult, TStream = unknown>(
  producer: (emit: (event: AiStreamEvent<TStream>) => void) => Promise<TResult>
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (env: NdjsonEnvelope<TResult, TStream>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(env)}\n`));
      };
      try {
        const data = await producer((event) => write({ type: "event", event }));
        write({ type: "result", data });
      } catch (err) {
        const { error } = mapErrorToHttp(err);
        write({ type: "error", error });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
