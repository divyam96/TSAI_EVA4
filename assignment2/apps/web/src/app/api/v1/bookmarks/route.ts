import { prepareCreateBookmarkProducer } from "@/server/ai-runner";
import { corsOptions, jsonError, parseJsonBody, streamNdjson } from "@/server/http";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const producer = prepareCreateBookmarkProducer(request, body);
    return streamNdjson(producer);
  } catch (err) {
    return jsonError(err);
  }
}
