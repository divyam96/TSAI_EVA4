import { corsOptions, jsonError, jsonOk } from "@/server/http";
import { getScopedClient } from "@/server/store";

export interface BookmarkRouteContext {
  params: Promise<{ id: string }>;
}

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(
  request: Request,
  context: BookmarkRouteContext
): Promise<Response> {
  try {
    const { id } = await context.params;
    const restored = await getScopedClient(request).restoreBookmark(id);
    return jsonOk(restored);
  } catch (err) {
    return jsonError(err);
  }
}
