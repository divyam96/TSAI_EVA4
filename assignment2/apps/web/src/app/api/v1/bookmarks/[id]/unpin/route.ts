import { PinnableCardFieldSchema } from "@queinb/contracts";
import { z } from "zod";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

const UnpinFieldInputSchema = z.object({
  field: PinnableCardFieldSchema,
});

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
    const { field } = UnpinFieldInputSchema.parse(await parseJsonBody(request));
    const updated = await getScopedClient(request).unpinKnowledgeCardField(
      id,
      field
    );
    return jsonOk(updated);
  } catch (err) {
    return jsonError(err);
  }
}
