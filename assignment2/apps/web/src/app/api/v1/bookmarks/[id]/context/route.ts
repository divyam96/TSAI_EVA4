import {
  corsOptions,
  jsonError,
  jsonOk,
  parseOptionalIntParam,
} from "@/server/http";
import { getScopedClient } from "@/server/store";

export interface BookmarkRouteContext {
  params: Promise<{ id: string }>;
}

export function OPTIONS(): Response {
  return corsOptions();
}

export async function GET(
  request: Request,
  context: BookmarkRouteContext
): Promise<Response> {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const beforeOffset = parseOptionalIntParam(
      url.searchParams.get("beforeOffset"),
      "beforeOffset",
      0
    );
    const afterOffset = parseOptionalIntParam(
      url.searchParams.get("afterOffset"),
      "afterOffset",
      0
    );
    const limit = parseOptionalIntParam(
      url.searchParams.get("limit"),
      "limit",
      1
    );

    const windowData = await getScopedClient(request).getContextWindow(id, {
      beforeOffset,
      afterOffset,
      limit,
    });
    return jsonOk(windowData);
  } catch (err) {
    return jsonError(err);
  }
}
