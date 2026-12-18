import { UpdateCardFieldInputSchema } from "@queinb/contracts";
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
    const { field, value } = UpdateCardFieldInputSchema.parse(
      await parseJsonBody(request)
    );
    const updated = await getScopedClient(request).updateKnowledgeCardField(
      id,
      field,
      value
    );
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}
