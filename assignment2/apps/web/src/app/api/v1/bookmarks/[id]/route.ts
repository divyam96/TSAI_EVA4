import { UpdateBookmarkInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export interface BookmarkRouteContext {
  params: Promise<{ id: string }>;
}

export function OPTIONS(): Response {
  return corsOptions();
}

export async function PATCH(
  request: Request,
  context: BookmarkRouteContext
): Promise<Response> {
  try {
    const { id } = await context.params;
    const input = UpdateBookmarkInputSchema.parse(await parseJsonBody(request));
    const updated = await getScopedClient(request).updateBookmark(id, input);
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  request: Request,
  context: BookmarkRouteContext
): Promise<Response> {
  try {
    const { id } = await context.params;
    const result = await getScopedClient(request).deleteBookmark(id);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
