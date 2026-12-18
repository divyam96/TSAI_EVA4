import { AiStreamEvent, ApiError, QueinbContractError } from "@queinb/contracts";
import { ZodError } from "zod";
import type { NdjsonEnvelope } from "@/lib/hive-client";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, x-queinb-user-id",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
};

const CONTRACT_CODE_STATUS: Record<string, number> = {
  VALIDATION_ERROR: 400,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  DUPLICATE_MEMBER: 409,
  AI_DISABLED: 429,
  DAILY_QUOTA_REACHED: 429,
};

function isContractErrorLike(
  err: unknown
): err is { apiError: ApiError } {
  return (
    typeof err === "object" &&
    err !== null &&
    "apiError" in err &&
    typeof (err as { apiError?: unknown }).apiError === "object" &&
    (err as { apiError?: unknown }).apiError !== null
  );
}

function isZodErrorLike(err: unknown): err is ZodError {
  return (
    err instanceof ZodError ||
    (typeof err === "object" &&
      err !== null &&
      "name" in err &&
      (err as { name?: unknown }).name === "ZodError" &&
      "issues" in err &&
      Array.isArray((err as { issues?: unknown }).issues))
  );
}

export function mapErrorToHttp(err: unknown): {
  status: number;
  error: ApiError;
} {
  if (err instanceof QueinbContractError || isContractErrorLike(err)) {
    const apiError = err.apiError;
    const status = CONTRACT_CODE_STATUS[apiError.code] ?? 500;
    return {
      status,
      error: {
        code: apiError.code || "INTERNAL_ERROR",
        message: apiError.message || "Contract error occurred.",
        retryable: Boolean(apiError.retryable),
        ...(apiError.details ? { details: apiError.details } : {}),
      },
    };
  }

  if (isZodErrorLike(err)) {
    const summary = err.issues
      .map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join(".") : "payload";
        return `${path}: ${issue.message}`;
      })
      .join("; ");
    return {
      status: 400,
      error: {
        code: "VALIDATION_ERROR",
        message: summary || "Invalid request payload.",
        retryable: false,
        details: { issues: err.issues },
      },
    };
  }

  const message =
    err instanceof Error && err.message.trim().length > 0
      ? err.message
      : "Unexpected internal server error.";

  return {
    status: 500,
    error: {
      code: "INTERNAL_ERROR",
      message,
      retryable: true,
    },
  };
}

export function corsOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export function jsonOk<T>(data: T, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export function jsonError(err: unknown): Response {
  const { status, error } = mapErrorToHttp(err);
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export async function parseJsonBody<T = unknown>(request: Request): Promise<T> {
  const raw = await request.text();
  if (!raw.trim()) {
    return {} as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new QueinbContractError(
      "VALIDATION_ERROR",
      "Malformed JSON request body.",
      false
    );
  }
}

export function parseOptionalIntParam(
  raw: string | null,
  paramName: string,
  min = 0
): number | undefined {
  if (raw === null || raw.trim() === "") {
    return undefined;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min) {
    throw new QueinbContractError(
      "VALIDATION_ERROR",
      `Query parameter '${paramName}' must be an integer >= ${min}.`,
      false
    );
  }
  return parsed;
}

export function streamNdjson<TResult, TStream = unknown>(
  producer: (emit: (event: AiStreamEvent<TStream>) => void) => Promise<TResult>
): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const writeEnvelope = (envelope: NdjsonEnvelope<TResult, TStream>) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(envelope)}\n`));
      };

      const emit = (event: AiStreamEvent<TStream>) => {
        writeEnvelope({ type: "event", event });
      };

      try {
        const data = await producer(emit);
        writeEnvelope({ type: "result", data });
      } catch (err) {
        const { error } = mapErrorToHttp(err);
        writeEnvelope({ type: "error", error });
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
      "X-Accel-Buffering": "no",
    },
  });
}
