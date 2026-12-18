import { prepareRegenerateCardProducer } from "@/server/ai-runner";
import { corsOptions, jsonError, streamNdjson } from "@/server/http";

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
    const producer = prepareRegenerateCardProducer(request, id);
    return streamNdjson(producer);
  } catch (err) {
    return jsonError(err);
  }
}
