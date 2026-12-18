import { prepareProjectRefreshProducer } from "@/server/ai-runner";
import { corsOptions, jsonError, streamNdjson } from "@/server/http";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const { id } = await context.params;
    const producer = prepareProjectRefreshProducer(request, id);
    return streamNdjson(producer);
  } catch (err) {
    return jsonError(err);
  }
}
