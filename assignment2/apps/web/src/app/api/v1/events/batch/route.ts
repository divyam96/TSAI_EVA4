import { BatchEventsInputSchema } from "@queinb/contracts";
import { corsOptions, jsonError, jsonOk, parseJsonBody } from "@/server/http";
import { getScopedClient } from "@/server/store";

export function OPTIONS(): Response {
  return corsOptions();
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { events } = BatchEventsInputSchema.parse(
      await parseJsonBody(request)
    );
    const result = await getScopedClient(request).ingestEvents(events);
    return jsonOk(result);
  } catch (err) {
    return jsonError(err);
  }
}
