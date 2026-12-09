import { NextResponse } from 'next/server';
import { QueinbApiError, type ApiError } from '@queinb/contracts';
import { ZodError, type z } from 'zod';

export function jsonOk<T>(
  data: T,
  status = 200,
  headers?: HeadersInit
): NextResponse<T> {
  return NextResponse.json(data, { status, headers });
}

export function jsonError(err: unknown): NextResponse<ApiError> {
  if (err instanceof QueinbApiError) {
    const body: ApiError = {
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
      retryable: err.retryable,
    };
    return NextResponse.json(body, { status: err.status });
  }

  if (err instanceof ZodError) {
    const flattened = err.flatten();
    const firstIssue = err.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.length > 0 ? `${firstIssue.path.join('.')}: ` : ''}${firstIssue.message}`
      : 'Validation failed';
    const body: ApiError = {
      code: 'VALIDATION_ERROR',
      message,
      details: {
        fieldErrors: flattened.fieldErrors,
        formErrors: flattened.formErrors,
      },
      retryable: false,
    };
    return NextResponse.json(body, { status: 400 });
  }

  if (err instanceof SyntaxError) {
    const body: ApiError = {
      code: 'INVALID_JSON',
      message: 'Request body must be valid JSON',
      retryable: false,
    };
    return NextResponse.json(body, { status: 400 });
  }

  const body: ApiError = {
    code: 'INTERNAL_ERROR',
    message: err instanceof Error ? err.message : 'Unexpected server error',
    retryable: true,
  };
  return NextResponse.json(body, { status: 500 });
}

export async function parseJsonBody<T>(
  req: Request,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  const raw = await req.json();
  return schema.parse(raw);
}

export function parseQuery<T>(
  req: Request,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): T {
  const url = new URL(req.url);
  const obj: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    obj[key] = value;
  });
  return schema.parse(obj);
}

export async function withApiHandler(
  handler: () => Promise<Response>
): Promise<Response> {
  try {
    return await handler();
  } catch (err) {
    return jsonError(err);
  }
}
